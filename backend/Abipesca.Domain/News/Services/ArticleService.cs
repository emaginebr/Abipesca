using System.Text.RegularExpressions;
using Abipesca.Domain.Alerts.Services;
using Abipesca.Domain.Exceptions;
using Abipesca.Domain.Models;
using Abipesca.DTO.Common;
using Abipesca.DTO.News;
using Abipesca.Infra.Interfaces.AppServices;
using Abipesca.Infra.Interfaces.Repositories;
using FluentValidation;
using Microsoft.Extensions.Logging;
using ValidationException = Abipesca.Domain.Exceptions.ValidationException;

namespace Abipesca.Domain.News.Services;

public class ArticleService : IArticleService
{
    public const string ARTICLE_NOT_FOUND = "Artigo não encontrado.";
    public const string CATEGORY_NOT_FOUND = "Categoria não encontrada.";
    public const string CONTENT_EMPTY = "O conteúdo ficou vazio depois da limpeza de HTML.";
    public const string CANNOT_DELETE = "Só rascunhos e artigos em revisão podem ser excluídos; arquive o artigo.";
    public const string FALLBACK_SLUG = "artigo";

    private static readonly Regex MARKDOWN_SYMBOLS = new(@"(^|\s)#{1,6}\s|[*_`>~]|!\[[^\]]*\]\([^)]*\)|\[([^\]]*)\]\([^)]*\)", RegexOptions.Compiled);

    private readonly INewsArticleRepository<Article> _articleRepository;
    private readonly INewsCategoryRepository<Category> _categoryRepository;
    private readonly IRoleRepository<Role> _roleRepository;
    private readonly ITagService _tagService;
    private readonly ICategoryService _categoryService;
    private readonly INewsImageService _imageService;
    private readonly IHtmlSanitizerAppService _sanitizer;
    private readonly IAlertService _alertService;
    private readonly IValidator<ArticleInsertInfo> _insertValidator;
    private readonly IValidator<ArticleUpdateInfo> _updateValidator;
    private readonly IValidator<ArticleQuery> _queryValidator;
    private readonly IValidator<PublicArticleQuery> _publicQueryValidator;
    private readonly TimeProvider _timeProvider;
    private readonly ILogger<ArticleService> _logger;

    public ArticleService(
        INewsArticleRepository<Article> articleRepository,
        INewsCategoryRepository<Category> categoryRepository,
        IRoleRepository<Role> roleRepository,
        ITagService tagService,
        ICategoryService categoryService,
        INewsImageService imageService,
        IHtmlSanitizerAppService sanitizer,
        IAlertService alertService,
        IValidator<ArticleInsertInfo> insertValidator,
        IValidator<ArticleUpdateInfo> updateValidator,
        IValidator<ArticleQuery> queryValidator,
        IValidator<PublicArticleQuery> publicQueryValidator,
        TimeProvider timeProvider,
        ILogger<ArticleService> logger)
    {
        _articleRepository = articleRepository;
        _categoryRepository = categoryRepository;
        _roleRepository = roleRepository;
        _tagService = tagService;
        _categoryService = categoryService;
        _imageService = imageService;
        _sanitizer = sanitizer;
        _alertService = alertService;
        _insertValidator = insertValidator;
        _updateValidator = updateValidator;
        _queryValidator = queryValidator;
        _publicQueryValidator = publicQueryValidator;
        _timeProvider = timeProvider;
        _logger = logger;
    }

    private DateTime Now => _timeProvider.GetUtcNow().UtcDateTime;

    // ---------- admin ----------

    public async Task<PagedResult<ArticleSummaryInfo>> SearchAsync(ArticleQuery query)
    {
        await _queryValidator.ValidateAndThrowAsync(query);
        var (page, pageSize) = NewsRules.ClampPaging(query.Page, query.PageSize);
        var filter = new ArticleFilter
        {
            Status = query.Status,
            CategoryIds = query.CategoryId.HasValue ? await _categoryService.ExpandAsync(query.CategoryId.Value) : null,
            TagSlug = NormalizeSlugFilter(query.Tag),
            AuthorId = query.AuthorId,
            Search = query.Q?.Trim(),
            Page = page,
            PageSize = pageSize
        };
        var (items, total) = await _articleRepository.SearchAsync(filter);
        return await ToPagedAsync(items, total, page, pageSize);
    }

    public async Task<ArticleInfo> GetByIdAsync(long articleId) =>
        await ToAdminInfoAsync(await LoadAsync(articleId));

    public async Task<ArticleInfo> InsertAsync(ArticleInsertInfo info, long authorId)
    {
        await _insertValidator.ValidateAndThrowAsync(info);
        var article = Article.CreateDraft(authorId, Now);
        await ApplyAsync(article, info);
        article.Slug = await GenerateSlugAsync(string.IsNullOrWhiteSpace(info.Slug) ? info.Title : info.Slug, null);

        try
        {
            await _articleRepository.InsertAsync(article);
        }
        catch (ConflictException)
        {
            // concurrent insert took the slug: pick the next suffix and try once more
            article.Slug = await GenerateSlugAsync(article.Slug, null);
            await _articleRepository.InsertAsync(article);
        }
        _logger.LogInformation("News article {ArticleId} created by user {UserId}", article.ArticleId, authorId);
        if (info.Alert != null)
            await _alertService.UpsertForArticleAsync(article.ArticleId, info.Alert, authorId);
        return await GetByIdAsync(article.ArticleId);
    }

    public async Task<ArticleInfo> UpdateAsync(long articleId, ArticleUpdateInfo info)
    {
        await _updateValidator.ValidateAndThrowAsync(info);
        var article = await LoadAsync(articleId);
        await ApplyAsync(article, info);

        if (!string.IsNullOrWhiteSpace(info.Slug))
        {
            var desired = NormalizeArticleSlug(info.Slug);
            if (desired != article.Slug)
                article.ChangeSlug(await GenerateSlugAsync(desired, articleId));
        }
        article.UpdatedAt = Now;
        await _articleRepository.UpdateAsync(article);
        // The form always sends the checkbox state: null removes a pending alert; a published one is never touched.
        await _alertService.UpsertForArticleAsync(articleId, info.Alert, article.AuthorId);
        return await ToAdminInfoAsync(article);
    }

    public Task<ArticleInfo> PublishAsync(long articleId, DateTime? publishedAt) =>
        TransitionAsync(articleId, a => a.Publish(publishedAt, Now));

    public Task<ArticleInfo> UnpublishAsync(long articleId) => TransitionAsync(articleId, a => a.Unpublish(Now));
    public Task<ArticleInfo> ArchiveAsync(long articleId) => TransitionAsync(articleId, a => a.Archive(Now));
    public Task<ArticleInfo> RestoreAsync(long articleId) => TransitionAsync(articleId, a => a.Restore(Now));
    public Task<ArticleInfo> SubmitAsync(long articleId) => TransitionAsync(articleId, a => a.SubmitForReview(Now));
    public Task<ArticleInfo> RejectAsync(long articleId) => TransitionAsync(articleId, a => a.Reject(Now));

    public async Task DeleteAsync(long articleId)
    {
        var article = await LoadAsync(articleId);
        if (!article.CanBeDeleted)
            throw new ConflictException(CANNOT_DELETE);
        await _articleRepository.DeleteAsync(article);
    }

    // ---------- public ----------

    public async Task<PagedResult<ArticleSummaryInfo>> SearchPublicAsync(PublicArticleQuery query, IReadOnlyCollection<string>? roles)
    {
        await _publicQueryValidator.ValidateAndThrowAsync(query);
        var (page, pageSize) = NewsRules.ClampPaging(query.Page, query.PageSize);
        var filter = new ArticleFilter
        {
            CategoryIds = string.IsNullOrWhiteSpace(query.Category) ? null : await _categoryService.ExpandBySlugAsync(query.Category),
            TagSlug = NormalizeSlugFilter(query.Tag),
            Search = query.Q?.Trim(),
            Page = page,
            PageSize = pageSize
        };
        var (items, total) = await _articleRepository.SearchVisibleAsync(filter, roles, Now);
        return await ToPagedAsync(items, total, page, pageSize);
    }

    public async Task<ArticleInfo> GetPublicBySlugAsync(string slug, IReadOnlyCollection<string>? roles)
    {
        var normalized = (slug ?? string.Empty).Trim().ToLowerInvariant();
        var article = normalized.Length == 0 ? null : await _articleRepository.GetVisibleBySlugAsync(normalized, roles, Now);
        return await ToInfoAsync(article ?? throw new NotFoundException(ARTICLE_NOT_FOUND));
    }

    // ---------- scheduler ----------

    public async Task<int> PublishDueAsync(CancellationToken cancellationToken = default)
    {
        var count = await _articleRepository.PublishDueAsync(Now, cancellationToken);
        if (count > 0)
            _logger.LogInformation("Scheduled news articles published: {Count}", count);
        return count;
    }

    // ---------- helpers ----------

    private async Task<Article> LoadAsync(long articleId) =>
        await _articleRepository.GetByIdAsync(articleId) ?? throw new NotFoundException(ARTICLE_NOT_FOUND);

    private async Task<ArticleInfo> TransitionAsync(long articleId, Action<Article> transition)
    {
        var article = await LoadAsync(articleId);
        var previous = article.Status;
        transition(article);
        await _articleRepository.UpdateAsync(article);
        _logger.LogInformation("News article {ArticleId}: {From} → {To}", articleId, previous, article.Status);
        // Published now: its pending alert (if any) is released at once (push goes out through the AlertsWorker).
        if (article.Status == ArticleStatus.Published)
            await _alertService.ReleaseForArticleAsync(articleId);
        return await ToAdminInfoAsync(article);
    }

    /// <summary>Admin view: the article plus its automatic alert (pending or published).</summary>
    private async Task<ArticleInfo> ToAdminInfoAsync(Article article)
    {
        var info = await ToInfoAsync(article);
        info.Alert = await _alertService.GetForArticleAsync(article.ArticleId);
        return info;
    }

    /// <summary>Fields shared by create/update: category, roles, tags (created on the fly), sanitized content, summary.</summary>
    private async Task ApplyAsync(Article article, ArticleInsertInfo info)
    {
        if (!await _categoryRepository.ExistsAsync(info.CategoryId))
            throw new ValidationException(CATEGORY_NOT_FOUND);

        var roles = NewsRules.NormalizeRoles(info.Roles);
        if (roles.Count > 0)
        {
            var existing = (await _roleRepository.ListBySlugsAsync(roles)).Select(r => r.Slug).ToHashSet(StringComparer.Ordinal);
            var missing = roles.Where(r => !existing.Contains(r)).ToList();
            if (missing.Count > 0)
                throw new ValidationException("Papel inexistente: " + string.Join(", ", missing), missing.Select(m => $"Papel inexistente: {m}"));
        }

        var contentType = (ContentType)info.ContentType;
        var content = contentType == ContentType.Html ? _sanitizer.Sanitize(info.Content) : info.Content.Trim();
        if (string.IsNullOrWhiteSpace(content))
            throw new ValidationException(CONTENT_EMPTY);

        var tags = await _tagService.ResolveAsync(info.Tags);

        article.Title = info.Title.Trim();
        article.CategoryId = info.CategoryId;
        article.ContentType = contentType;
        article.Content = content;
        article.Summary = BuildSummary(info.Summary, content, contentType);
        article.CoverImageKey = string.IsNullOrWhiteSpace(info.CoverImageKey) ? null : info.CoverImageKey.Trim();
        article.SetTags(tags);
        article.SetRoles(roles);
    }

    /// <summary>Plain-text summary: the given one (tags stripped, ≤ 400) or derived from the content (300 chars).</summary>
    private string? BuildSummary(string? summary, string content, ContentType contentType)
    {
        var given = _sanitizer.ToPlainText(summary);
        if (given.Length > 0)
            return NewsRules.Truncate(given, NewsRules.SUMMARY_MAX_LENGTH);

        var text = contentType == ContentType.Html
            ? _sanitizer.ToPlainText(content)
            : MARKDOWN_SYMBOLS.Replace(content, m => m.Groups[2].Success ? " " + m.Groups[2].Value : " ");
        var derived = NewsRules.Truncate(text, NewsRules.SUMMARY_DERIVED_LENGTH);
        return derived.Length == 0 ? null : derived;
    }

    private static string NormalizeArticleSlug(string value)
    {
        var slug = SlugGenerator.Normalize(value, SlugGenerator.ARTICLE_MAX_LENGTH);
        return slug.Length == 0 ? FALLBACK_SLUG : slug;
    }

    private async Task<string> GenerateSlugAsync(string source, long? exceptArticleId)
    {
        var baseSlug = NormalizeArticleSlug(source);
        var existing = await _articleRepository.ListSlugsWithPrefixAsync(baseSlug, exceptArticleId);
        return SlugGenerator.NextAvailable(baseSlug, existing, SlugGenerator.ARTICLE_MAX_LENGTH, SlugGenerator.RESERVED_ARTICLE_SLUGS);
    }

    private static string? NormalizeSlugFilter(string? slug) =>
        string.IsNullOrWhiteSpace(slug) ? null : slug.Trim().ToLowerInvariant();

    private async Task<ArticleInfo> ToInfoAsync(Article article) =>
        article.ToInfo(await _imageService.GetUrlAsync(article.CoverImageKey));

    private async Task<PagedResult<ArticleSummaryInfo>> ToPagedAsync(List<Article> items, int total, int page, int pageSize)
    {
        var result = new PagedResult<ArticleSummaryInfo> { Page = page, PageSize = pageSize, Total = total };
        foreach (var article in items)
            result.Items.Add(article.ToSummaryInfo(await _imageService.GetUrlAsync(article.CoverImageKey)));
        return result;
    }
}
