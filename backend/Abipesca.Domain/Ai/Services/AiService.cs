using System.Text.Json;
using Abipesca.Domain.Exceptions;
using Abipesca.Domain.News;
using Abipesca.Domain.News.Services;
using Abipesca.DTO.Ai;
using Abipesca.DTO.News;
using Abipesca.DTO.Settings;
using Abipesca.Infra.Interfaces.AppServices;
using Abipesca.Infra.Interfaces.Repositories;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace Abipesca.Domain.Ai.Services;

public interface IAiService
{
    Task<AiStatusInfo> GetStatusAsync(long userId);
    /// <summary>Generates a Draft article (same rules as a manual one). Optional cover: its failure only adds a warning.</summary>
    Task<AiArticleResult> GenerateArticleAsync(AiArticleRequest request, long userId, CancellationToken cancellationToken = default);
    /// <summary>Generates an image and stores it in S3 (usage "cover" or "content").</summary>
    Task<NewsImageResult> GenerateImageAsync(AiImageRequest request, long userId, CancellationToken cancellationToken = default);
    /// <summary>Review proposal for an article (sanitized, never persisted).</summary>
    Task<AiReviewResult> ReviewArticleAsync(long articleId, AiReviewRequest request, long userId, CancellationToken cancellationToken = default);
}

public class AiService : IAiService
{
    public const int PROMPT_MIN = 3;
    public const int PROMPT_MAX = 2000;
    public const string AI_DISABLED = "A IA não está configurada neste ambiente.";
    public const string STORAGE_DISABLED = "A geração de imagens exige o armazenamento de arquivos configurado.";
    public const string TEXT_QUOTA = "Limite diário de gerações de texto atingido. Tente novamente amanhã.";
    public const string IMAGE_QUOTA = "Limite diário de gerações de imagem atingido. Tente novamente amanhã.";
    public const string INVALID_OUTPUT = "A IA devolveu uma resposta inválida. Tente novamente.";
    public const string NO_CATEGORY = "Cadastre ao menos uma editoria antes de gerar notícias.";
    public const string COVER_FAILED = "O rascunho foi criado, mas a imagem de capa não pôde ser gerada.";

    private const int TITLE_MAX = 200;
    private const int TAG_MIN = 2;
    private const int TAG_MAX = 60;

    private static readonly JsonSerializerOptions JSON_OPTIONS = new() { PropertyNameCaseInsensitive = true };
    private static readonly int[] TEXT_KINDS = { (int)AiGenerationKind.Article, (int)AiGenerationKind.Review };
    private static readonly int[] IMAGE_KINDS = { (int)AiGenerationKind.Image };

    private readonly IAiAppService _ai;
    private readonly IAiGenerationRepository<AiGeneration> _generationRepository;
    private readonly INewsCategoryRepository<Category> _categoryRepository;
    private readonly IArticleService _articleService;
    private readonly INewsImageService _imageService;
    private readonly IHtmlSanitizerAppService _sanitizer;
    private readonly bool _storageEnabled;
    private readonly AiSettings _settings;
    private readonly TimeProvider _timeProvider;
    private readonly ILogger<AiService> _logger;

    public AiService(
        IAiAppService ai,
        IAiGenerationRepository<AiGeneration> generationRepository,
        INewsCategoryRepository<Category> categoryRepository,
        IArticleService articleService,
        INewsImageService imageService,
        IHtmlSanitizerAppService sanitizer,
        IEnumerable<IS3AppService> s3,
        IOptions<AiSettings> settings,
        TimeProvider timeProvider,
        ILogger<AiService> logger)
    {
        _ai = ai;
        _generationRepository = generationRepository;
        _categoryRepository = categoryRepository;
        _articleService = articleService;
        _imageService = imageService;
        _sanitizer = sanitizer;
        _storageEnabled = s3.Any();
        _settings = settings.Value;
        _timeProvider = timeProvider;
        _logger = logger;
    }

    private DateTime Now => _timeProvider.GetUtcNow().UtcDateTime;
    private DateTime DayStart => Now.Date;

    public async Task<AiStatusInfo> GetStatusAsync(long userId)
    {
        var textEnabled = _settings.IsEnabled;
        return new AiStatusInfo
        {
            TextEnabled = textEnabled,
            ImageEnabled = textEnabled && _storageEnabled,
            TextRemaining = textEnabled ? await RemainingAsync(userId, TEXT_KINDS, _settings.DailyTextLimit) : 0,
            ImageRemaining = textEnabled && _storageEnabled ? await RemainingAsync(userId, IMAGE_KINDS, _settings.DailyImageLimit) : 0
        };
    }

    public async Task<AiArticleResult> GenerateArticleAsync(AiArticleRequest request, long userId, CancellationToken cancellationToken = default)
    {
        EnsureEnabled();
        var prompt = ValidatePrompt(request?.Prompt);
        await EnsureQuotaAsync(userId, TEXT_KINDS, _settings.DailyTextLimit, TEXT_QUOTA);

        var categories = await _categoryRepository.ListAsync();
        if (categories.Count == 0)
            throw new ValidationException(NO_CATEGORY);

        var system =
            "Você é redator da ABIPESCA (associação brasileira da indústria de pesca). Escreva notícias em português do Brasil, " +
            "tom jornalístico e factual, sem inventar números, datas ou citações. Responda SOMENTE com um objeto JSON: " +
            "{\"title\": string (até 150 caracteres), \"summary\": string (até 300 caracteres), " +
            "\"content\": string (HTML só com <p>, <h2>, <h3>, <ul>, <ol>, <li>, <strong>, <em>, <blockquote>), " +
            "\"categoryId\": number (um dos ids da lista), \"tags\": string[] (até 5)}. Editorias disponíveis: " +
            JsonSerializer.Serialize(categories.Select(c => new { id = c.CategoryId, title = c.Title }));

        var draft = await CallTextAsync<AiArticleDraft>(AiGenerationKind.Article, userId, system, prompt, cancellationToken);
        if (string.IsNullOrWhiteSpace(draft.Title) || string.IsNullOrWhiteSpace(_sanitizer.ToPlainText(draft.Content)))
        {
            await RecordAsync(AiGenerationKind.Article, userId, false, error: INVALID_OUTPUT);
            throw new ExternalServiceException(INVALID_OUTPUT);
        }

        var categoryId = draft.CategoryId is { } id && categories.Any(c => c.CategoryId == id) ? id : categories[0].CategoryId;
        var info = new ArticleInsertInfo
        {
            Title = Truncate(draft.Title.Trim(), TITLE_MAX),
            Summary = string.IsNullOrWhiteSpace(draft.Summary) ? null : Truncate(draft.Summary.Trim(), NewsRules.SUMMARY_MAX_LENGTH),
            Content = draft.Content!,
            ContentType = (int)ContentType.Html,
            CategoryId = categoryId,
            Tags = NewsRules.NormalizeTags((draft.Tags ?? new List<string>()).Where(t => t != null && t.Trim().Length is >= TAG_MIN and <= TAG_MAX))
                .Take(Tag.MAX_PER_ARTICLE).Select(t => t.Title).ToList(),
            Roles = new List<string>()
        };

        ArticleInfo article;
        try
        {
            article = await _articleService.InsertAsync(info, userId);
        }
        catch (Exception ex) when (ex is FluentValidation.ValidationException or ValidationException)
        {
            _logger.LogWarning(ex, "AI article draft rejected by the article rules");
            await RecordAsync(AiGenerationKind.Article, userId, false, error: INVALID_OUTPUT);
            throw new ExternalServiceException(INVALID_OUTPUT);
        }
        await RecordAsync(AiGenerationKind.Article, userId, true, articleId: article.ArticleId);

        var result = new AiArticleResult { Article = article };
        if (request!.WithCover)
            result.Article = await TryAddCoverAsync(article, info, userId, result.Warnings, cancellationToken);
        return result;
    }

    public async Task<NewsImageResult> GenerateImageAsync(AiImageRequest request, long userId, CancellationToken cancellationToken = default)
    {
        EnsureEnabled();
        if (!_storageEnabled)
            throw new ServiceUnavailableException(STORAGE_DISABLED);
        var prompt = ValidatePrompt(request?.Prompt);
        var usage = (request!.Usage ?? string.Empty).Trim().ToLowerInvariant();
        if (usage is not (INewsImageService.USAGE_COVER or INewsImageService.USAGE_CONTENT))
            throw new ValidationException("Parâmetro usage deve ser 'cover' ou 'content'.");
        await EnsureQuotaAsync(userId, IMAGE_KINDS, _settings.DailyImageLimit, IMAGE_QUOTA);

        return await CreateImageAsync(prompt, usage, userId, cancellationToken);
    }

    public async Task<AiReviewResult> ReviewArticleAsync(long articleId, AiReviewRequest request, long userId, CancellationToken cancellationToken = default)
    {
        EnsureEnabled();
        var instructions = request?.Instructions?.Trim();
        if (instructions?.Length > PROMPT_MAX)
            throw new ValidationException($"As instruções devem ter no máximo {PROMPT_MAX} caracteres.");
        var article = await _articleService.GetByIdAsync(articleId);
        await EnsureQuotaAsync(userId, TEXT_KINDS, _settings.DailyTextLimit, TEXT_QUOTA);

        var system =
            "Você é revisor da ABIPESCA. Revise a notícia em português do Brasil: corrija ortografia, gramática, clareza e " +
            "coesão, mantendo os fatos, o sentido e a estrutura HTML (inclusive imagens e links). Não invente informações. " +
            "Responda SOMENTE com um objeto JSON: {\"title\": string, \"summary\": string, \"content\": string (HTML)}.";
        var user = JsonSerializer.Serialize(new
        {
            instrucoes = string.IsNullOrEmpty(instructions) ? null : instructions,
            title = article.Title,
            summary = article.Summary,
            content = article.Content
        });

        var proposal = await CallTextAsync<AiArticleDraft>(AiGenerationKind.Review, userId, system, user, cancellationToken);
        var content = _sanitizer.Sanitize(proposal.Content);
        if (string.IsNullOrWhiteSpace(proposal.Title) || string.IsNullOrWhiteSpace(_sanitizer.ToPlainText(content)))
        {
            await RecordAsync(AiGenerationKind.Review, userId, false, articleId, error: INVALID_OUTPUT);
            throw new ExternalServiceException(INVALID_OUTPUT);
        }
        await RecordAsync(AiGenerationKind.Review, userId, true, articleId);

        return new AiReviewResult
        {
            Title = Truncate(proposal.Title.Trim(), TITLE_MAX),
            Summary = Truncate((proposal.Summary ?? string.Empty).Trim(), NewsRules.SUMMARY_MAX_LENGTH),
            Content = content
        };
    }

    // ---------- helpers ----------

    private async Task<ArticleInfo> TryAddCoverAsync(ArticleInfo article, ArticleInsertInfo info, long userId, List<string> warnings,
        CancellationToken cancellationToken)
    {
        if (!_storageEnabled)
        {
            warnings.Add(COVER_FAILED + " " + STORAGE_DISABLED);
            return article;
        }
        if (await RemainingAsync(userId, IMAGE_KINDS, _settings.DailyImageLimit) <= 0)
        {
            warnings.Add(COVER_FAILED + " " + IMAGE_QUOTA);
            return article;
        }

        try
        {
            var prompt = $"Imagem fotográfica editorial, sem texto, para ilustrar a notícia: {info.Title}. {info.Summary}";
            var image = await CreateImageAsync(Truncate(prompt, PROMPT_MAX), INewsImageService.USAGE_COVER, userId, cancellationToken);
            var update = new ArticleUpdateInfo
            {
                Title = article.Title,
                Slug = article.Slug,
                Summary = article.Summary,
                Content = article.Content,
                ContentType = article.ContentType,
                CategoryId = article.Category.CategoryId,
                CoverImageKey = image.Key,
                Tags = article.Tags.Select(t => t.Title).ToList(),
                Roles = article.Roles
            };
            return await _articleService.UpdateAsync(article.ArticleId, update);
        }
        catch (AppException ex)
        {
            warnings.Add(COVER_FAILED + " " + ex.Message);
            return article;
        }
    }

    private async Task<NewsImageResult> CreateImageAsync(string prompt, string usage, long userId, CancellationToken cancellationToken)
    {
        AiImageData data;
        try
        {
            data = await _ai.GenerateImageAsync(prompt, cancellationToken);
        }
        catch (AiProviderException ex)
        {
            _logger.LogWarning(ex, "AI image generation failed");
            await RecordAsync(AiGenerationKind.Image, userId, false, error: ex.Message);
            throw new ExternalServiceException(ex.Message);
        }

        NewsImageResult stored;
        try
        {
            using var stream = new MemoryStream(data.Bytes);
            stored = await _imageService.UploadAsync(stream, data.ContentType, "ia" + Extension(data.ContentType), usage, cancellationToken);
        }
        catch (AppException ex)
        {
            await RecordAsync(AiGenerationKind.Image, userId, false, error: ex.Message);
            throw;
        }
        await RecordAsync(AiGenerationKind.Image, userId, true, imageKey: stored.Key);
        return stored;
    }

    private async Task<T> CallTextAsync<T>(AiGenerationKind kind, long userId, string system, string user, CancellationToken cancellationToken)
        where T : class
    {
        string raw;
        try
        {
            raw = await _ai.CompleteJsonAsync(system, user, cancellationToken);
        }
        catch (AiProviderException ex)
        {
            _logger.LogWarning(ex, "AI text generation failed ({Kind})", kind);
            await RecordAsync(kind, userId, false, error: ex.Message);
            throw new ExternalServiceException(ex.Message);
        }

        try
        {
            return JsonSerializer.Deserialize<T>(StripFence(raw), JSON_OPTIONS) ?? throw new JsonException("null");
        }
        catch (JsonException)
        {
            await RecordAsync(kind, userId, false, error: INVALID_OUTPUT);
            throw new ExternalServiceException(INVALID_OUTPUT);
        }
    }

    private void EnsureEnabled()
    {
        if (!_settings.IsEnabled)
            throw new ServiceUnavailableException(AI_DISABLED);
    }

    private async Task EnsureQuotaAsync(long userId, IReadOnlyCollection<int> kinds, int limit, string message)
    {
        if (await RemainingAsync(userId, kinds, limit) <= 0)
            throw new TooManyRequestsException(message);
    }

    private async Task<int> RemainingAsync(long userId, IReadOnlyCollection<int> kinds, int limit) =>
        Math.Max(0, limit - await _generationRepository.CountSinceAsync(userId, kinds, DayStart));

    private Task RecordAsync(AiGenerationKind kind, long userId, bool success, long? articleId = null, string? imageKey = null,
        string? error = null) =>
        _generationRepository.InsertAsync(new AiGeneration
        {
            UserId = userId,
            Kind = kind,
            Success = success,
            ArticleId = articleId,
            ImageKey = imageKey,
            Error = error == null ? null : Truncate(error, AiGeneration.ERROR_MAX_LENGTH),
            CreatedAt = Now
        });

    private static string ValidatePrompt(string? prompt)
    {
        var value = prompt?.Trim() ?? string.Empty;
        if (value.Length is < PROMPT_MIN or > PROMPT_MAX)
            throw new ValidationException($"O pedido deve ter entre {PROMPT_MIN} e {PROMPT_MAX} caracteres.");
        return value;
    }

    /// <summary>Some models wrap JSON in ```json fences even in json_object mode.</summary>
    private static string StripFence(string raw)
    {
        var text = raw.Trim();
        if (!text.StartsWith("```")) return text;
        var start = text.IndexOf('\n');
        var end = text.LastIndexOf("```", StringComparison.Ordinal);
        return start >= 0 && end > start ? text[(start + 1)..end].Trim() : text;
    }

    private static string Truncate(string value, int max) => value.Length <= max ? value : value[..max].TrimEnd();

    private static string Extension(string contentType) => contentType switch
    {
        "image/jpeg" => ".jpg",
        "image/webp" => ".webp",
        _ => ".png"
    };
}
