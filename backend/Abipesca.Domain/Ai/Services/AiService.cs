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
    /// <summary>
    /// Generates an article proposal (title, slug, summary, sanitized content, category, tags and optional cover).
    /// Nothing is saved as an article; a cover failure only adds a warning.
    /// </summary>
    Task<AiArticleResult> GenerateArticleAsync(AiArticleRequest request, long userId, CancellationToken cancellationToken = default);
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
    public const string NO_CATEGORY = "Cadastre ao menos uma categoria antes de gerar notícias.";
    public const string COVER_FAILED = "A notícia foi gerada, mas a imagem de capa não pôde ser gerada.";

    private const int TITLE_MAX = 200;
    private const int TAG_MIN = 2;
    private const int TAG_MAX = 60;

    private static readonly JsonSerializerOptions JSON_OPTIONS = new() { PropertyNameCaseInsensitive = true };
    private static readonly int[] TEXT_KINDS = { (int)AiGenerationKind.Article, (int)AiGenerationKind.Review };
    private static readonly int[] IMAGE_KINDS = { (int)AiGenerationKind.Image };

    private readonly IAiAppService _ai;
    private readonly IAiGenerationRepository<AiGeneration> _generationRepository;
    private readonly INewsCategoryRepository<Category> _categoryRepository;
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
            "\"categoryId\": number (um dos ids da lista), \"tags\": string[] (até 5)}. Categorias disponíveis: " +
            JsonSerializer.Serialize(categories.Select(c => new { id = c.CategoryId, title = c.Title }));

        var draft = await CallTextAsync<AiArticleDraft>(AiGenerationKind.Article, userId, system, prompt, cancellationToken);
        if (string.IsNullOrWhiteSpace(draft.Title) || string.IsNullOrWhiteSpace(_sanitizer.ToPlainText(draft.Content)))
        {
            await RecordAsync(AiGenerationKind.Article, userId, false, error: INVALID_OUTPUT);
            throw new ExternalServiceException(INVALID_OUTPUT);
        }

        var content = _sanitizer.Sanitize(draft.Content);
        if (string.IsNullOrWhiteSpace(_sanitizer.ToPlainText(content)))
        {
            await RecordAsync(AiGenerationKind.Article, userId, false, error: INVALID_OUTPUT);
            throw new ExternalServiceException(INVALID_OUTPUT);
        }

        var title = Truncate(draft.Title.Trim(), TITLE_MAX);
        var slug = SlugGenerator.Normalize(title, SlugGenerator.ARTICLE_MAX_LENGTH);
        var proposal = new AiArticleProposal
        {
            Title = title,
            Slug = slug.Length == 0 ? ArticleService.FALLBACK_SLUG : slug,
            Summary = string.IsNullOrWhiteSpace(draft.Summary) ? null : Truncate(draft.Summary.Trim(), NewsRules.SUMMARY_MAX_LENGTH),
            Content = content,
            CategoryId = draft.CategoryId is { } id && categories.Any(c => c.CategoryId == id) ? id : categories[0].CategoryId,
            Tags = NewsRules.NormalizeTags((draft.Tags ?? new List<string>()).Where(t => t != null && t.Trim().Length is >= TAG_MIN and <= TAG_MAX))
                .Take(Tag.MAX_PER_ARTICLE).Select(t => t.Title).ToList()
        };
        await RecordAsync(AiGenerationKind.Article, userId, true);

        var result = new AiArticleResult { Proposal = proposal };
        if (request!.WithCover)
            await TryAddCoverAsync(proposal, userId, result.Warnings, cancellationToken);
        return result;
    }

    // ---------- helpers ----------

    private async Task TryAddCoverAsync(AiArticleProposal proposal, long userId, List<string> warnings, CancellationToken cancellationToken)
    {
        if (!_storageEnabled)
        {
            warnings.Add(COVER_FAILED + " " + STORAGE_DISABLED);
            return;
        }
        if (await RemainingAsync(userId, IMAGE_KINDS, _settings.DailyImageLimit) <= 0)
        {
            warnings.Add(COVER_FAILED + " " + IMAGE_QUOTA);
            return;
        }

        try
        {
            var prompt = $"Imagem fotográfica editorial, sem texto, para ilustrar a notícia: {proposal.Title}. {proposal.Summary}";
            var image = await CreateImageAsync(Truncate(prompt, PROMPT_MAX), INewsImageService.USAGE_COVER, userId, cancellationToken);
            proposal.CoverImageKey = image.Key;
            proposal.CoverImageUrl = image.Url;
        }
        catch (AppException ex)
        {
            warnings.Add(COVER_FAILED + " " + ex.Message);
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
