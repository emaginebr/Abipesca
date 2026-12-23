using System.Text.Json.Serialization;
using Abipesca.DTO.Common;
using Abipesca.DTO.News;

namespace Abipesca.DTO.Alerts;

/// <summary>
/// Editor create/update body. kind: Standalone=1, Article=2, External=3.
/// articleId is used only for kind=2 (published article), externalUrl only for kind=3 (https://); other targets are ignored.
/// </summary>
public class AlertInsertInfo
{
    [JsonPropertyName("kind")] public int Kind { get; set; }
    [JsonPropertyName("message")] public string Message { get; set; } = string.Empty;
    [JsonPropertyName("icon")] public string Icon { get; set; } = string.Empty;
    [JsonPropertyName("color")] public string Color { get; set; } = string.Empty;
    [JsonPropertyName("articleId")] public long? ArticleId { get; set; }
    [JsonPropertyName("externalUrl")] public string? ExternalUrl { get; set; }
    /// <summary>Optional news category; null = no category.</summary>
    [JsonPropertyName("categoryId")] public long? CategoryId { get; set; }
}

/// <summary>Category of an alert (current title of the news category).</summary>
public class AlertCategoryRef
{
    [JsonPropertyName("categoryId")] public long CategoryId { get; set; }
    [JsonPropertyName("title")] public string Title { get; set; } = string.Empty;
}

/// <summary>Editor view of an alert (any status).</summary>
public class AlertInfo
{
    [JsonPropertyName("alertId")] public long AlertId { get; set; }
    /// <summary>AlertKind: Standalone=1, Article=2, External=3.</summary>
    [JsonPropertyName("kind")] public int Kind { get; set; }
    /// <summary>AlertSource: Manual=1, Article=2 (created from the article form).</summary>
    [JsonPropertyName("source")] public int Source { get; set; }
    [JsonPropertyName("message")] public string Message { get; set; } = string.Empty;
    [JsonPropertyName("icon")] public string Icon { get; set; } = string.Empty;
    [JsonPropertyName("color")] public string Color { get; set; } = string.Empty;
    [JsonPropertyName("articleId")] public long? ArticleId { get; set; }
    [JsonPropertyName("articleTitle")] public string? ArticleTitle { get; set; }
    [JsonPropertyName("articleSlug")] public string? ArticleSlug { get; set; }
    [JsonPropertyName("externalUrl")] public string? ExternalUrl { get; set; }
    [JsonPropertyName("category")] public AlertCategoryRef? Category { get; set; }
    /// <summary>AlertStatus: Pending=1, Published=2.</summary>
    [JsonPropertyName("status")] public int Status { get; set; }
    [JsonPropertyName("publishedAt")] public DateTime? PublishedAt { get; set; }
    [JsonPropertyName("pushSentAt")] public DateTime? PushSentAt { get; set; }
    [JsonPropertyName("author")] public ArticleAuthorRef Author { get; set; } = new();
    [JsonPropertyName("createdAt")] public DateTime CreatedAt { get; set; }
    [JsonPropertyName("updatedAt")] public DateTime UpdatedAt { get; set; }
}

/// <summary>"Create alert for this article" block of the article form (kind is always Article).</summary>
public class ArticleAlertInsertInfo
{
    [JsonPropertyName("message")] public string Message { get; set; } = string.Empty;
    [JsonPropertyName("icon")] public string Icon { get; set; } = string.Empty;
    [JsonPropertyName("color")] public string Color { get; set; } = string.Empty;
    /// <summary>Optional news category of the alert (the form pre-fills it with the article's category).</summary>
    [JsonPropertyName("categoryId")] public long? CategoryId { get; set; }
}

/// <summary>The article's automatic alert, returned in ArticleInfo.alert (null when there is none).</summary>
public class ArticleAlertInfo
{
    [JsonPropertyName("alertId")] public long AlertId { get; set; }
    [JsonPropertyName("message")] public string Message { get; set; } = string.Empty;
    [JsonPropertyName("icon")] public string Icon { get; set; } = string.Empty;
    [JsonPropertyName("color")] public string Color { get; set; } = string.Empty;
    [JsonPropertyName("categoryId")] public long? CategoryId { get; set; }
    /// <summary>AlertStatus: Pending=1 (waiting for the article publication), Published=2.</summary>
    [JsonPropertyName("status")] public int Status { get; set; }
    [JsonPropertyName("publishedAt")] public DateTime? PublishedAt { get; set; }
}

/// <summary>Member feed item (published alerts only).</summary>
public class MemberAlertInfo
{
    [JsonPropertyName("alertId")] public long AlertId { get; set; }
    [JsonPropertyName("kind")] public int Kind { get; set; }
    [JsonPropertyName("message")] public string Message { get; set; } = string.Empty;
    [JsonPropertyName("icon")] public string Icon { get; set; } = string.Empty;
    [JsonPropertyName("color")] public string Color { get; set; } = string.Empty;
    /// <summary>Only for kind=2 when the reader can see the article; null otherwise.</summary>
    [JsonPropertyName("articleSlug")] public string? ArticleSlug { get; set; }
    /// <summary>kind=2 and the article is no longer visible to the reader (unpublished, archived, deleted or restricted).</summary>
    [JsonPropertyName("articleUnavailable")] public bool ArticleUnavailable { get; set; }
    [JsonPropertyName("externalUrl")] public string? ExternalUrl { get; set; }
    [JsonPropertyName("category")] public AlertCategoryRef? Category { get; set; }
    [JsonPropertyName("publishedAt")] public DateTime PublishedAt { get; set; }
    [JsonPropertyName("isNew")] public bool IsNew { get; set; }
}

/// <summary>Member feed page: the usual paging fields plus the unread counter.</summary>
public class MemberAlertPage : PagedResult<MemberAlertInfo>
{
    [JsonPropertyName("unreadCount")] public int UnreadCount { get; set; }
    /// <summary>Null = never marked as read.</summary>
    [JsonPropertyName("lastReadAt")] public DateTime? LastReadAt { get; set; }
}

public class UnreadCountInfo
{
    [JsonPropertyName("unreadCount")] public int UnreadCount { get; set; }
}
