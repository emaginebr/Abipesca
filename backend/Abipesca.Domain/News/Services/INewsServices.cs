using Abipesca.DTO.Common;
using Abipesca.DTO.News;

namespace Abipesca.Domain.News.Services;

public interface IArticleService
{
    // admin (any status)
    Task<PagedResult<ArticleSummaryInfo>> SearchAsync(ArticleQuery query);
    Task<ArticleInfo> GetByIdAsync(long articleId);
    /// <summary>Always Draft; the author is the session user.</summary>
    Task<ArticleInfo> InsertAsync(ArticleInsertInfo info, long authorId);
    Task<ArticleInfo> UpdateAsync(long articleId, ArticleUpdateInfo info);
    Task<ArticleInfo> PublishAsync(long articleId, DateTime? publishedAt);
    Task<ArticleInfo> UnpublishAsync(long articleId);
    Task<ArticleInfo> ArchiveAsync(long articleId);
    Task<ArticleInfo> RestoreAsync(long articleId);
    Task<ArticleInfo> SubmitAsync(long articleId);
    Task<ArticleInfo> RejectAsync(long articleId);
    /// <summary>Only Draft/Review are deleted; others → 409 (archive instead).</summary>
    Task DeleteAsync(long articleId);

    // public (VisibleTo)
    Task<PagedResult<ArticleSummaryInfo>> SearchPublicAsync(PublicArticleQuery query, IReadOnlyCollection<string>? roles);
    /// <summary>404 when not found or not visible (never 403).</summary>
    Task<ArticleInfo> GetPublicBySlugAsync(string slug, IReadOnlyCollection<string>? roles);

    // scheduler
    Task<int> PublishDueAsync(CancellationToken cancellationToken = default);
}

public interface ICategoryService
{
    /// <summary>Admin: every category (flat tree with parentId), articleCount = all direct articles.</summary>
    Task<List<CategoryInfo>> ListAsync();
    Task<CategoryInfo> InsertAsync(CategoryInsertInfo info);
    Task<CategoryInfo> UpdateAsync(long categoryId, CategoryUpdateInfo info);
    /// <summary>409 when it has children or articles.</summary>
    Task DeleteAsync(long categoryId);

    /// <summary>
    /// Public tree: only categories with at least one visible article in their subtree (plus ancestors);
    /// articleCount = visible articles in the subtree (same scope as the category filter).
    /// </summary>
    Task<List<CategoryInfo>> GetPublicTreeAsync(IReadOnlyCollection<string>? roles);

    /// <summary>The category and its descendants; empty when it does not exist.</summary>
    Task<IReadOnlyCollection<long>> ExpandAsync(long categoryId);
    /// <summary>The category (by slug) and its descendants; empty when it does not exist.</summary>
    Task<IReadOnlyCollection<long>> ExpandBySlugAsync(string slug);
}

public interface ITagService
{
    Task<PagedResult<TagInfo>> SearchAsync(TagQuery query);
    Task<TagInfo> InsertAsync(TagInsertInfo info);
    Task<TagInfo> UpdateAsync(long tagId, TagUpdateInfo info);
    Task DeleteAsync(long tagId);
    /// <summary>Moves the source links to the target without duplicating, removes the source. Returns the target.</summary>
    Task<TagInfo> MergeAsync(long sourceTagId, long targetTagId);
    Task<List<TagInfo>> GetPopularAsync(IReadOnlyCollection<string>? roles, int take);

    /// <summary>
    /// Article tag titles → tags: normalized/deduplicated, max 10, existing ones loaded with ONE query and the
    /// missing ones created in one batch.
    /// </summary>
    Task<List<Tag>> ResolveAsync(IEnumerable<string>? titles);
}

public interface INewsImageService
{
    public const string USAGE_COVER = "cover";
    public const string USAGE_CONTENT = "content";

    /// <summary>
    /// Validates usage, content type, magic bytes and size (≤ 5 MB) BEFORE calling S3, then uploads under "news".
    /// 503 (ServiceUnavailableException) when storage is not configured, or usage=content without S3:PublicBaseUrl.
    /// </summary>
    Task<NewsImageResult> UploadAsync(Stream content, string? contentType, string? fileName, string? usage,
        CancellationToken cancellationToken = default);

    /// <summary>URL of a stored key (null when the key is empty/invalid or storage is off).</summary>
    Task<string?> GetUrlAsync(string? key, CancellationToken cancellationToken = default);
}
