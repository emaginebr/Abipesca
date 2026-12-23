using Abipesca.Domain.News;
using Abipesca.DTO.Alerts;
using Abipesca.DTO.News;

namespace Abipesca.Domain.Alerts;

public static class AlertMapper
{
    public static AlertInfo ToInfo(this Alert alert) => new()
    {
        AlertId = alert.AlertId,
        Kind = (int)alert.Kind,
        Source = (int)alert.Source,
        Message = alert.Message,
        Icon = alert.Icon,
        Color = alert.Color,
        ArticleId = alert.ArticleId,
        ArticleTitle = alert.Article?.Title,
        ArticleSlug = alert.Article?.Slug,
        ExternalUrl = alert.ExternalUrl,
        Category = alert.ToCategoryRef(),
        Status = (int)alert.Status,
        PublishedAt = alert.PublishedAt,
        PushSentAt = alert.PushSentAt,
        Author = new ArticleAuthorRef { UserId = alert.AuthorId, Name = alert.Author?.Name ?? string.Empty },
        CreatedAt = alert.CreatedAt,
        UpdatedAt = alert.UpdatedAt
    };

    public static ArticleAlertInfo ToArticleAlertInfo(this Alert alert) => new()
    {
        AlertId = alert.AlertId,
        Message = alert.Message,
        Icon = alert.Icon,
        Color = alert.Color,
        CategoryId = alert.CategoryId,
        Status = (int)alert.Status,
        PublishedAt = alert.PublishedAt
    };

    /// <summary>Null when the alert has no category (or it was deleted).</summary>
    public static AlertCategoryRef? ToCategoryRef(this Alert alert) =>
        alert.CategoryId is long id && alert.Category != null
            ? new AlertCategoryRef { CategoryId = id, Title = alert.Category.Title }
            : null;

    /// <summary>
    /// Member view. Article alerts expose the slug only when the reader can see the article now
    /// (same rule as the public news routes); otherwise articleUnavailable = true.
    /// </summary>
    public static MemberAlertInfo ToMemberInfo(this Alert alert, IReadOnlyCollection<string>? roles, DateTime? lastReadAt, DateTime now)
    {
        var info = new MemberAlertInfo
        {
            AlertId = alert.AlertId,
            Kind = (int)alert.Kind,
            Message = alert.Message,
            Icon = alert.Icon,
            Color = alert.Color,
            ExternalUrl = alert.Kind == AlertKind.External ? alert.ExternalUrl : null,
            Category = alert.ToCategoryRef(),
            PublishedAt = alert.PublishedAt ?? alert.CreatedAt,
            IsNew = lastReadAt == null || (alert.PublishedAt ?? alert.CreatedAt) > lastReadAt.Value
        };
        if (alert.Kind == AlertKind.Article)
        {
            if (alert.Article.IsVisibleTo(roles, now))
                info.ArticleSlug = alert.Article!.Slug;
            else
                info.ArticleUnavailable = true;
        }
        return info;
    }
}
