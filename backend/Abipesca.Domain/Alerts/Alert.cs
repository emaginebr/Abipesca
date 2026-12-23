using Abipesca.Domain.Models;
using Abipesca.Domain.News;

namespace Abipesca.Domain.Alerts;

public enum AlertKind
{
    /// <summary>No target (tap does nothing; push opens the Alerts tab).</summary>
    Standalone = 1,
    /// <summary>Opens a news article inside the app.</summary>
    Article = 2,
    /// <summary>Opens an external https link.</summary>
    External = 3
}

public enum AlertSource
{
    /// <summary>Created in the alerts screen: published immediately.</summary>
    Manual = 1,
    /// <summary>Created by the article form: pending until the article is published (at most one per article).</summary>
    Article = 2
}

public enum AlertStatus
{
    Pending = 1,
    Published = 2
}

/// <summary>
/// Member alert. Push is sent once per alert by the AlertsWorker: PushSentAt is set by a conditional
/// claim (WHERE push_sent_at IS NULL) and never cleared, so editing never re-sends.
/// </summary>
public class Alert
{
    public long AlertId { get; set; }
    public AlertKind Kind { get; set; }
    public AlertSource Source { get; set; }
    public string Message { get; set; } = string.Empty;
    public string Icon { get; set; } = string.Empty;
    public string Color { get; set; } = string.Empty;
    public long? ArticleId { get; set; }
    public string? ExternalUrl { get; set; }
    /// <summary>Optional news category (classification in the app); set to null when the category is deleted.</summary>
    public long? CategoryId { get; set; }
    public AlertStatus Status { get; set; }
    public DateTime? PublishedAt { get; set; }
    public DateTime? PushSentAt { get; set; }
    public long AuthorId { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }

    public Article? Article { get; set; }
    public Category? Category { get; set; }
    public User? Author { get; set; }

    public bool IsPending => Status == AlertStatus.Pending;

    /// <summary>Manual alert: published right away.</summary>
    public static Alert CreateManual(AlertKind kind, long authorId, DateTime now) => new()
    {
        Kind = kind,
        Source = AlertSource.Manual,
        Status = AlertStatus.Published,
        PublishedAt = now,
        AuthorId = authorId,
        CreatedAt = now,
        UpdatedAt = now
    };

    /// <summary>Article-form alert: pending until the article is published and due.</summary>
    public static Alert CreateForArticle(long articleId, long authorId, DateTime now) => new()
    {
        Kind = AlertKind.Article,
        Source = AlertSource.Article,
        ArticleId = articleId,
        Status = AlertStatus.Pending,
        AuthorId = authorId,
        CreatedAt = now,
        UpdatedAt = now
    };

    /// <summary>Pending → Published (published_at = now). No-op when already published.</summary>
    public void Publish(DateTime now)
    {
        if (Status == AlertStatus.Published)
            return;
        Status = AlertStatus.Published;
        PublishedAt = now;
        UpdatedAt = now;
    }

    /// <summary>Message, icon and color (normalized by the caller).</summary>
    public void SetContent(string message, string icon, string color, DateTime now)
    {
        Message = message;
        Icon = icon;
        Color = color;
        UpdatedAt = now;
    }

    /// <summary>Target per kind: article only for Article, URL only for External, none for Standalone.</summary>
    public void SetTarget(long? articleId, string? externalUrl)
    {
        ArticleId = Kind == AlertKind.Article ? articleId : null;
        ExternalUrl = Kind == AlertKind.External ? externalUrl : null;
    }
}

/// <summary>A browser/device allowed to receive push for a user. The endpoint is unique (upsert switches user_id).</summary>
public class PushSubscription
{
    public long PushSubscriptionId { get; set; }
    public long UserId { get; set; }
    public string Endpoint { get; set; } = string.Empty;
    public string P256dh { get; set; } = string.Empty;
    public string Auth { get; set; } = string.Empty;
    public string? UserAgent { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? LastSuccessAt { get; set; }
}

/// <summary>Per member: alerts published after LastReadAt are "new". No row = never read.</summary>
public class AlertRead
{
    public long UserId { get; set; }
    public DateTime LastReadAt { get; set; }
}
