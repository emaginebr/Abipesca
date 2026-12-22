using System.Text.Json.Serialization;
using Abipesca.DTO.Alerts;

namespace Abipesca.DTO.News;

public class ArticleCategoryRef
{
    [JsonPropertyName("categoryId")] public long CategoryId { get; set; }
    [JsonPropertyName("slug")] public string Slug { get; set; } = string.Empty;
    [JsonPropertyName("title")] public string Title { get; set; } = string.Empty;
}

public class ArticleTagRef
{
    [JsonPropertyName("slug")] public string Slug { get; set; } = string.Empty;
    [JsonPropertyName("title")] public string Title { get; set; } = string.Empty;
}

public class ArticleAuthorRef
{
    [JsonPropertyName("userId")] public long UserId { get; set; }
    [JsonPropertyName("name")] public string Name { get; set; } = string.Empty;
}

/// <summary>List item (no content).</summary>
public class ArticleSummaryInfo
{
    [JsonPropertyName("articleId")] public long ArticleId { get; set; }
    [JsonPropertyName("slug")] public string Slug { get; set; } = string.Empty;
    [JsonPropertyName("title")] public string Title { get; set; } = string.Empty;
    [JsonPropertyName("summary")] public string? Summary { get; set; }
    [JsonPropertyName("coverImageUrl")] public string? CoverImageUrl { get; set; }
    /// <summary>ArticleStatus: Draft=1, Review=2, Scheduled=3, Published=4, Archived=5.</summary>
    [JsonPropertyName("status")] public int Status { get; set; }
    [JsonPropertyName("publishedAt")] public DateTime? PublishedAt { get; set; }
    [JsonPropertyName("category")] public ArticleCategoryRef Category { get; set; } = new();
    [JsonPropertyName("tags")] public List<ArticleTagRef> Tags { get; set; } = new();
    [JsonPropertyName("author")] public ArticleAuthorRef Author { get; set; } = new();
}

public class ArticleInfo : ArticleSummaryInfo
{
    [JsonPropertyName("content")] public string Content { get; set; } = string.Empty;
    /// <summary>ContentType: Html=1, Markdown=2.</summary>
    [JsonPropertyName("contentType")] public int ContentType { get; set; }
    [JsonPropertyName("roles")] public List<string> Roles { get; set; } = new();
    [JsonPropertyName("createdAt")] public DateTime CreatedAt { get; set; }
    [JsonPropertyName("updatedAt")] public DateTime UpdatedAt { get; set; }
    [JsonPropertyName("coverImageKey")] public string? CoverImageKey { get; set; }
    /// <summary>Automatic alert of this article (pending until publication); null when there is none.</summary>
    [JsonPropertyName("alert")] public ArticleAlertInfo? Alert { get; set; }
}

/// <summary>Create body. Status always starts Draft; the author comes from the session.</summary>
public class ArticleInsertInfo
{
    [JsonPropertyName("title")] public string Title { get; set; } = string.Empty;
    [JsonPropertyName("slug")] public string? Slug { get; set; }
    [JsonPropertyName("summary")] public string? Summary { get; set; }
    [JsonPropertyName("content")] public string Content { get; set; } = string.Empty;
    [JsonPropertyName("contentType")] public int ContentType { get; set; }
    [JsonPropertyName("categoryId")] public long CategoryId { get; set; }
    [JsonPropertyName("coverImageKey")] public string? CoverImageKey { get; set; }
    [JsonPropertyName("tags")] public List<string> Tags { get; set; } = new();
    [JsonPropertyName("roles")] public List<string> Roles { get; set; } = new();
    /// <summary>
    /// "Create alert for this article". Non-null = create/update the article's alert (pending until the article is
    /// published); null = no alert (on update, removes a still-pending one; an already-published alert is kept).
    /// </summary>
    [JsonPropertyName("alert")] public ArticleAlertInsertInfo? Alert { get; set; }
}

/// <summary>Update body (same as insert). Status changes only through the actions.</summary>
public class ArticleUpdateInfo : ArticleInsertInfo
{
}

public class ArticlePublishInfo
{
    /// <summary>Empty = now; future = Scheduled.</summary>
    [JsonPropertyName("publishedAt")] public DateTime? PublishedAt { get; set; }
}

/// <summary>Admin list filters (combinable).</summary>
public class ArticleQuery
{
    public int? Status { get; set; }
    public long? CategoryId { get; set; }
    /// <summary>Tag slug.</summary>
    public string? Tag { get; set; }
    public long? AuthorId { get; set; }
    public string? Q { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = NewsSettings.DEFAULT_PAGE_SIZE;
}

/// <summary>Public list filters (combinable).</summary>
public class PublicArticleQuery
{
    /// <summary>Category slug (includes its descendants).</summary>
    public string? Category { get; set; }
    /// <summary>Tag slug.</summary>
    public string? Tag { get; set; }
    public string? Q { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = NewsSettings.DEFAULT_PAGE_SIZE;
}

/// <summary>Resolved filter handed to the repository (ids already resolved, paging clamped).</summary>
public class ArticleFilter
{
    public int? Status { get; set; }
    /// <summary>null = no category filter; empty = filter matches nothing.</summary>
    public IReadOnlyCollection<long>? CategoryIds { get; set; }
    public string? TagSlug { get; set; }
    public long? AuthorId { get; set; }
    public string? Search { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = NewsSettings.DEFAULT_PAGE_SIZE;
}
