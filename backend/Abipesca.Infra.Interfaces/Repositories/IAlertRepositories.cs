namespace Abipesca.Infra.Interfaces.Repositories;

/// <summary>Alerts (generic over the domain entity, like the news repositories).</summary>
public interface IAlertRepository<TAlert> where TAlert : class
{
    /// <summary>Tracked, with author and article.</summary>
    Task<TAlert?> GetByIdAsync(long alertId);

    /// <summary>Tracked automatic alert (source=Article) of an article, with author and article. Null when none.</summary>
    Task<TAlert?> GetByArticleAsync(long articleId);

    /// <summary>Editor list (any status): newest first (published_at, then created_at). Author and article loaded.</summary>
    Task<(List<TAlert> Items, int Total)> SearchAsync(int page, int pageSize, long? categoryId = null);

    /// <summary>Member feed: published alerts with published_at in [since, now], newest first. Article (with roles) loaded.</summary>
    Task<(List<TAlert> Items, int Total)> SearchPublishedAsync(DateTime since, DateTime now, int page, int pageSize);

    /// <summary>Published alerts with published_at &gt; after (and &gt;= since, &lt;= now).</summary>
    Task<int> CountPublishedSinceAsync(DateTime since, DateTime? after, DateTime now);

    /// <summary>Throws ConflictException on unique violation (one automatic alert per article).</summary>
    Task<TAlert> InsertAsync(TAlert alert);

    Task<TAlert> UpdateAsync(TAlert alert);

    Task DeleteAsync(TAlert alert);

    /// <summary>Pending automatic alerts whose article is published and due → Published (published_at = now). One statement; returns the count.</summary>
    Task<int> ReleaseDueAsync(DateTime now, CancellationToken cancellationToken = default);

    /// <summary>Ids of published alerts not yet claimed for push (push_sent_at null), oldest first.</summary>
    Task<List<long>> ListPushPendingIdsAsync(int take, CancellationToken cancellationToken = default);

    /// <summary>
    /// Conditional claim: sets push_sent_at = now only WHERE push_sent_at IS NULL. Returns true for exactly one caller,
    /// so an alert is never pushed twice (even with several API replicas).
    /// </summary>
    Task<bool> TryClaimPushAsync(long alertId, DateTime now, CancellationToken cancellationToken = default);

    /// <summary>No tracking, with article. Used by the push dispatch after the claim.</summary>
    Task<TAlert?> GetForPushAsync(long alertId, CancellationToken cancellationToken = default);
}

public interface IPushSubscriptionRepository<TSubscription> where TSubscription : class
{
    /// <summary>Insert or update by endpoint (unique): switches user_id and keys when the endpoint already exists.</summary>
    Task UpsertAsync(TSubscription subscription);

    /// <summary>Removes the endpoint for the user (idempotent). Returns true when a row was removed.</summary>
    Task<bool> DeleteAsync(long userId, string endpoint);
    /// <summary>Removes the given subscriptions (expired: push service answered 404/410).</summary>
    Task DeleteByIdsAsync(IReadOnlyCollection<long> pushSubscriptionIds, CancellationToken cancellationToken = default);

    /// <summary>Every subscription (no tracking), ordered by id, paged by keyset (id &gt; afterId).</summary>
    Task<List<TSubscription>> ListAsync(long afterId, int take, CancellationToken cancellationToken = default);

    /// <summary>last_success_at = now for the given subscriptions (one statement).</summary>
    Task MarkSuccessAsync(IReadOnlyCollection<long> pushSubscriptionIds, DateTime now, CancellationToken cancellationToken = default);
}

public interface IAlertReadRepository
{
    /// <summary>Null = the member never marked as read.</summary>
    Task<DateTime?> GetLastReadAtAsync(long userId);

    /// <summary>Upsert last_read_at = now.</summary>
    Task MarkReadAsync(long userId, DateTime now);
}
