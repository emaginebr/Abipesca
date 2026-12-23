using Abipesca.DTO.Alerts;
using Abipesca.DTO.Common;

namespace Abipesca.Domain.Alerts.Services;

public interface IAlertService
{
    // ---------- editor (policy NewsEditor) ----------

    /// <summary>Every alert (pending ones included), newest first.</summary>
    Task<PagedResult<AlertInfo>> SearchAsync(int? page, int? pageSize, long? categoryId = null);
    Task<AlertInfo> GetByIdAsync(long alertId);

    /// <summary>Manual alert, published right away (kind Article requires a published article). Push goes out through the worker.</summary>
    Task<AlertInfo> InsertAsync(AlertInsertInfo info, long authorId);

    /// <summary>Edits text/icon/color (and target of manual alerts). Never resends push.</summary>
    Task<AlertInfo> UpdateAsync(long alertId, AlertInsertInfo info);
    Task DeleteAsync(long alertId);

    // ---------- article form ----------

    /// <summary>
    /// Creates/updates (info != null) or removes while pending (info == null) the single alert of the article.
    /// Pending until the article is published; released immediately when the article is already published and due.
    /// Once published, it is never recreated nor re-sent.
    /// </summary>
    Task<ArticleAlertInfo?> UpsertForArticleAsync(long articleId, ArticleAlertInsertInfo? info, long authorId);

    /// <summary>Releases the article's pending alert if the article is now published and due (called after publish transitions).</summary>
    Task ReleaseForArticleAsync(long articleId);

    Task<ArticleAlertInfo?> GetForArticleAsync(long articleId);

    // ---------- member (any logged user) ----------

    Task<MemberAlertPage> GetMemberFeedAsync(long userId, IReadOnlyCollection<string>? roles, int? page, int? pageSize);
    Task<UnreadCountInfo> GetUnreadCountAsync(long userId);
    Task MarkAllReadAsync(long userId);

    // ---------- worker ----------

    /// <summary>Pending article alerts whose article is now published and due → Published. Returns the count.</summary>
    Task<int> ReleaseDueAsync(CancellationToken cancellationToken = default);

    /// <summary>Sends push for every published alert not sent yet, each claimed by a conditional update (sent once). Returns alerts dispatched.</summary>
    Task<int> DispatchPendingPushAsync(CancellationToken cancellationToken = default);
}

public interface IPushSubscriptionService
{
    PushConfigInfo GetConfig();

    /// <summary>Upsert by endpoint (the device switches to the current user).</summary>
    Task SubscribeAsync(long userId, PushSubscriptionInfo info, string? userAgent);

    /// <summary>Idempotent.</summary>
    Task UnsubscribeAsync(long userId, PushUnsubscribeInfo info);
}
