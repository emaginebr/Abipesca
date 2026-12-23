using Abipesca.Domain.Alerts;
using Abipesca.Domain.News;
using Abipesca.Infra.Context;
using Abipesca.Infra.Interfaces.Repositories;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using NpgsqlTypes;

namespace Abipesca.Infra.Repositories;

public class AlertRepository : IAlertRepository<Alert>
{
    public const string ARTICLE_ALERT_CONFLICT = "Esta notícia já tem um alerta.";

    private readonly AbipescaContext _context;

    public AlertRepository(AbipescaContext context)
    {
        _context = context;
    }

    private IQueryable<Alert> WithDetails(IQueryable<Alert> query) =>
        query.Include(a => a.Author).Include(a => a.Article).Include(a => a.Category);

    public Task<Alert?> GetByIdAsync(long alertId) =>
        WithDetails(_context.Alerts).FirstOrDefaultAsync(a => a.AlertId == alertId);

    public Task<Alert?> GetByArticleAsync(long articleId) =>
        WithDetails(_context.Alerts).FirstOrDefaultAsync(a => a.ArticleId == articleId && a.Source == AlertSource.Article);

    public async Task<(List<Alert> Items, int Total)> SearchAsync(int page, int pageSize, long? categoryId = null)
    {
        var query = _context.Alerts.AsNoTracking();
        if (categoryId != null)
            query = query.Where(a => a.CategoryId == categoryId);
        var total = await query.CountAsync();
        var items = await WithDetails(query)
            // Pending alerts (no published_at) first: they are the most recent intent of the editor.
            .OrderBy(a => a.PublishedAt != null)
            .ThenByDescending(a => a.PublishedAt)
            .ThenByDescending(a => a.CreatedAt)
            .ThenByDescending(a => a.AlertId)
            .Skip((page - 1) * pageSize).Take(pageSize)
            .ToListAsync();
        return (items, total);
    }

    public async Task<(List<Alert> Items, int Total)> SearchPublishedAsync(DateTime since, DateTime now, int page, int pageSize)
    {
        var query = PublishedBetween(since, now);
        var total = await query.CountAsync();
        var items = await query
            .Include(a => a.Article).ThenInclude(a => a!.Roles)
            .Include(a => a.Category)
            .OrderByDescending(a => a.PublishedAt).ThenByDescending(a => a.AlertId)
            .Skip((page - 1) * pageSize).Take(pageSize)
            .AsSplitQuery()
            .ToListAsync();
        return (items, total);
    }

    public Task<int> CountPublishedSinceAsync(DateTime since, DateTime? after, DateTime now)
    {
        var query = PublishedBetween(since, now);
        if (after.HasValue)
            query = query.Where(a => a.PublishedAt > after.Value);
        return query.CountAsync();
    }

    public async Task<Alert> InsertAsync(Alert alert)
    {
        var entry = _context.Alerts.Add(alert);
        try
        {
            await _context.SaveWithConflictAsync(ARTICLE_ALERT_CONFLICT);
        }
        catch
        {
            entry.State = EntityState.Detached; // never retried by a later SaveChanges of the same scope
            throw;
        }
        return alert;
    }

    public async Task<Alert> UpdateAsync(Alert alert)
    {
        await _context.SaveWithConflictAsync(ARTICLE_ALERT_CONFLICT);
        return alert;
    }

    public async Task DeleteAsync(Alert alert)
    {
        _context.Alerts.Remove(alert);
        await _context.SaveChangesAsync();
    }

    public Task<int> ReleaseDueAsync(DateTime now, CancellationToken cancellationToken = default) =>
        _context.Alerts
            .Where(a => a.Status == AlertStatus.Pending && a.Source == AlertSource.Article &&
                        a.Article != null && a.Article.Status == ArticleStatus.Published &&
                        a.Article.PublishedAt != null && a.Article.PublishedAt <= now)
            .ExecuteUpdateAsync(s => s
                .SetProperty(a => a.Status, AlertStatus.Published)
                .SetProperty(a => a.PublishedAt, now)
                .SetProperty(a => a.UpdatedAt, now), cancellationToken);

    public Task<List<long>> ListPushPendingIdsAsync(int take, CancellationToken cancellationToken = default) =>
        _context.Alerts.AsNoTracking()
            .Where(a => a.Status == AlertStatus.Published && a.PushSentAt == null)
            .OrderBy(a => a.PublishedAt).ThenBy(a => a.AlertId)
            .Select(a => a.AlertId)
            .Take(take)
            .ToListAsync(cancellationToken);

    public async Task<bool> TryClaimPushAsync(long alertId, DateTime now, CancellationToken cancellationToken = default) =>
        await _context.Alerts
            .Where(a => a.AlertId == alertId && a.Status == AlertStatus.Published && a.PushSentAt == null)
            .ExecuteUpdateAsync(s => s.SetProperty(a => a.PushSentAt, now), cancellationToken) == 1;

    public Task<Alert?> GetForPushAsync(long alertId, CancellationToken cancellationToken = default) =>
        _context.Alerts.AsNoTracking().Include(a => a.Article)
            .FirstOrDefaultAsync(a => a.AlertId == alertId, cancellationToken);

    private IQueryable<Alert> PublishedBetween(DateTime since, DateTime now) =>
        _context.Alerts.AsNoTracking()
            .Where(a => a.Status == AlertStatus.Published && a.PublishedAt != null &&
                        a.PublishedAt >= since && a.PublishedAt <= now);
}

public class PushSubscriptionRepository : IPushSubscriptionRepository<PushSubscription>
{
    private readonly AbipescaContext _context;

    public PushSubscriptionRepository(AbipescaContext context)
    {
        _context = context;
    }

    public async Task UpsertAsync(PushSubscription subscription)
    {
        // INSERT ... ON CONFLICT (endpoint): atomic, so a concurrent re-subscribe of the same device never fails.
        // Raw SQL bypasses the UTC converter: store as unspecified UTC like the rest of the timestamps.
        var createdAt = ToStore(subscription.CreatedAt);
        await _context.Database.ExecuteSqlInterpolatedAsync($@"
INSERT INTO push_subscriptions (user_id, endpoint, p256dh, auth, user_agent, created_at)
VALUES ({subscription.UserId}, {subscription.Endpoint}, {subscription.P256dh}, {subscription.Auth}, {subscription.UserAgent}, {createdAt})
ON CONFLICT (endpoint) DO UPDATE SET
    user_id = EXCLUDED.user_id,
    p256dh = EXCLUDED.p256dh,
    auth = EXCLUDED.auth,
    user_agent = EXCLUDED.user_agent");
    }

    public async Task<bool> DeleteAsync(long userId, string endpoint) =>
        await _context.PushSubscriptions
            .Where(s => s.UserId == userId && s.Endpoint == endpoint)
            .ExecuteDeleteAsync() > 0;

    public async Task DeleteByIdsAsync(IReadOnlyCollection<long> pushSubscriptionIds, CancellationToken cancellationToken = default)
    {
        if (pushSubscriptionIds.Count == 0)
            return;
        var ids = pushSubscriptionIds.Distinct().ToList();
        await _context.PushSubscriptions
            .Where(s => ids.Contains(s.PushSubscriptionId))
            .ExecuteDeleteAsync(cancellationToken);
    }

    public Task<List<PushSubscription>> ListAsync(long afterId, int take, CancellationToken cancellationToken = default) =>
        _context.PushSubscriptions.AsNoTracking()
            .Where(s => s.PushSubscriptionId > afterId)
            .OrderBy(s => s.PushSubscriptionId)
            .Take(take)
            .ToListAsync(cancellationToken);

    public async Task MarkSuccessAsync(IReadOnlyCollection<long> pushSubscriptionIds, DateTime now, CancellationToken cancellationToken = default)
    {
        if (pushSubscriptionIds.Count == 0)
            return;
        var ids = pushSubscriptionIds.Distinct().ToList();
        await _context.PushSubscriptions
            .Where(s => ids.Contains(s.PushSubscriptionId))
            .ExecuteUpdateAsync(s => s.SetProperty(x => x.LastSuccessAt, now), cancellationToken);
    }

    /// <summary>
    /// UTC value as an explicit "timestamp without time zone" parameter: raw SQL skips the EF column mapping and
    /// Npgsql would otherwise infer timestamptz, which rejects an unspecified DateTime.
    /// </summary>
    internal static NpgsqlParameter ToStore(DateTime value) =>
        new() { NpgsqlDbType = NpgsqlDbType.Timestamp,
                Value = DateTime.SpecifyKind(value.Kind == DateTimeKind.Local ? value.ToUniversalTime() : value, DateTimeKind.Unspecified) };
}

public class AlertReadRepository : IAlertReadRepository
{
    private readonly AbipescaContext _context;

    public AlertReadRepository(AbipescaContext context)
    {
        _context = context;
    }

    public async Task<DateTime?> GetLastReadAtAsync(long userId) =>
        await _context.AlertReads.AsNoTracking()
            .Where(r => r.UserId == userId)
            .Select(r => (DateTime?)r.LastReadAt)
            .FirstOrDefaultAsync();

    public async Task MarkReadAsync(long userId, DateTime now)
    {
        // Raw SQL bypasses the UTC converter: store as unspecified UTC like the rest of the timestamps.
        var stored = PushSubscriptionRepository.ToStore(now);
        await _context.Database.ExecuteSqlInterpolatedAsync($@"
INSERT INTO alert_reads (user_id, last_read_at) VALUES ({userId}, {stored})
ON CONFLICT (user_id) DO UPDATE SET last_read_at = EXCLUDED.last_read_at");
    }
}
