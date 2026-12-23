using System.Collections.Concurrent;
using Abipesca.Domain.Exceptions;
using Abipesca.Domain.News;
using Abipesca.DTO.Alerts;
using Abipesca.DTO.Common;
using Abipesca.DTO.Settings;
using Abipesca.Infra.Interfaces.AppServices;
using Abipesca.Infra.Interfaces.Repositories;
using FluentValidation;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using ValidationException = Abipesca.Domain.Exceptions.ValidationException;

namespace Abipesca.Domain.Alerts.Services;

public class AlertService : IAlertService
{
    public const string ALERT_NOT_FOUND = "Alerta não encontrado.";
    public const string ARTICLE_NOT_FOUND = "Notícia não encontrada.";
    public const string CATEGORY_NOT_FOUND = "Categoria não encontrada.";
    public const string ARTICLE_NOT_PUBLISHED = "A notícia do alerta precisa estar publicada.";
    /// <summary>Alerts dispatched per worker cycle (the rest go in the next cycle).</summary>
    public const int DISPATCH_BATCH = 20;
    /// <summary>Subscriptions loaded per page while sending one alert.</summary>
    public const int SUBSCRIPTION_PAGE = 500;

    private readonly IAlertRepository<Alert> _alertRepository;
    private readonly IAlertReadRepository _readRepository;
    private readonly IPushSubscriptionRepository<PushSubscription> _subscriptionRepository;
    private readonly INewsArticleRepository<Article> _articleRepository;
    private readonly INewsCategoryRepository<Category> _categoryRepository;
    private readonly IWebPushAppService _webPush;
    private readonly IValidator<AlertInsertInfo> _insertValidator;
    private readonly IValidator<ArticleAlertInsertInfo> _articleAlertValidator;
    private readonly AlertsSettings _settings;
    private readonly PushSettings _pushSettings;
    private readonly TimeProvider _timeProvider;
    private readonly ILogger<AlertService> _logger;

    public AlertService(
        IAlertRepository<Alert> alertRepository,
        IAlertReadRepository readRepository,
        IPushSubscriptionRepository<PushSubscription> subscriptionRepository,
        INewsArticleRepository<Article> articleRepository,
        INewsCategoryRepository<Category> categoryRepository,
        IWebPushAppService webPush,
        IValidator<AlertInsertInfo> insertValidator,
        IValidator<ArticleAlertInsertInfo> articleAlertValidator,
        IOptions<AlertsSettings> settings,
        IOptions<PushSettings> pushSettings,
        TimeProvider timeProvider,
        ILogger<AlertService> logger)
    {
        _alertRepository = alertRepository;
        _readRepository = readRepository;
        _subscriptionRepository = subscriptionRepository;
        _articleRepository = articleRepository;
        _categoryRepository = categoryRepository;
        _webPush = webPush;
        _insertValidator = insertValidator;
        _articleAlertValidator = articleAlertValidator;
        _settings = settings.Value;
        _pushSettings = pushSettings.Value;
        _timeProvider = timeProvider;
        _logger = logger;
    }

    private DateTime Now => _timeProvider.GetUtcNow().UtcDateTime;

    // ---------- editor ----------

    public async Task<PagedResult<AlertInfo>> SearchAsync(int? page, int? pageSize, long? categoryId = null)
    {
        var (p, size) = ClampPaging(page, pageSize);
        var (items, total) = await _alertRepository.SearchAsync(p, size, categoryId);
        return new PagedResult<AlertInfo>
        {
            Items = items.Select(a => a.ToInfo()).ToList(),
            Page = p,
            PageSize = size,
            Total = total
        };
    }

    public async Task<AlertInfo> GetByIdAsync(long alertId) => (await LoadAsync(alertId)).ToInfo();

    public async Task<AlertInfo> InsertAsync(AlertInsertInfo info, long authorId)
    {
        await _insertValidator.ValidateAndThrowAsync(info);
        var kind = (AlertKind)info.Kind;
        var now = Now;
        var alert = Alert.CreateManual(kind, authorId, now);
        alert.SetContent(AlertCatalog.NormalizeMessage(info.Message), AlertCatalog.NormalizeKey(info.Icon),
            AlertCatalog.NormalizeKey(info.Color), now);
        alert.SetTarget(await ResolveArticleTargetAsync(kind, info.ArticleId), NormalizeUrl(kind, info.ExternalUrl));
        alert.CategoryId = await ResolveCategoryAsync(info.CategoryId);

        await _alertRepository.InsertAsync(alert);
        _logger.LogInformation("Alert {AlertId} ({Kind}) published by user {UserId}", alert.AlertId, kind, authorId);
        return await GetByIdAsync(alert.AlertId);
    }

    public async Task<AlertInfo> UpdateAsync(long alertId, AlertInsertInfo info)
    {
        var alert = await LoadAsync(alertId);
        var now = Now;
        if (alert.Source == AlertSource.Article)
        {
            // Alerts created by the article form keep their kind and article: only content and category change.
            var content = new ArticleAlertInsertInfo { Message = info.Message, Icon = info.Icon, Color = info.Color };
            await _articleAlertValidator.ValidateAndThrowAsync(content);
        }
        else
        {
            await _insertValidator.ValidateAndThrowAsync(info);
            var kind = (AlertKind)info.Kind;
            var articleId = kind == AlertKind.Article && info.ArticleId == alert.ArticleId && alert.Kind == AlertKind.Article
                ? alert.ArticleId // same article as before: keep it even if it was unpublished since
                : await ResolveArticleTargetAsync(kind, info.ArticleId);
            alert.Kind = kind;
            alert.SetTarget(articleId, NormalizeUrl(kind, info.ExternalUrl));
        }
        alert.SetContent(AlertCatalog.NormalizeMessage(info.Message), AlertCatalog.NormalizeKey(info.Icon),
            AlertCatalog.NormalizeKey(info.Color), now);
        alert.CategoryId = await ResolveCategoryAsync(info.CategoryId);
        await _alertRepository.UpdateAsync(alert);
        return await GetByIdAsync(alertId);
    }

    public async Task DeleteAsync(long alertId)
    {
        var alert = await LoadAsync(alertId);
        await _alertRepository.DeleteAsync(alert);
        _logger.LogInformation("Alert {AlertId} deleted", alertId);
    }

    // ---------- article form ----------

    public async Task<ArticleAlertInfo?> UpsertForArticleAsync(long articleId, ArticleAlertInsertInfo? info, long authorId)
    {
        var existing = await _alertRepository.GetByArticleAsync(articleId);

        if (info == null)
        {
            // Unchecked: a pending alert is dropped; a published one stays (it was already shown/sent).
            if (existing is { IsPending: true })
            {
                await _alertRepository.DeleteAsync(existing);
                return null;
            }
            return existing?.ToArticleAlertInfo();
        }

        // Already published: later saves never create, change nor resend it.
        if (existing is { IsPending: false })
            return existing.ToArticleAlertInfo();

        await _articleAlertValidator.ValidateAndThrowAsync(info);
        var categoryId = await ResolveCategoryAsync(info.CategoryId);
        var now = Now;
        var alert = existing;
        if (alert == null)
        {
            alert = Alert.CreateForArticle(articleId, authorId, now);
            alert.SetContent(AlertCatalog.NormalizeMessage(info.Message), AlertCatalog.NormalizeKey(info.Icon),
                AlertCatalog.NormalizeKey(info.Color), now);
            alert.CategoryId = categoryId;
            try
            {
                await _alertRepository.InsertAsync(alert);
            }
            catch (ConflictException)
            {
                // Concurrent save created it first (unique article_id where source = Article): keep that one.
                return (await _alertRepository.GetByArticleAsync(articleId))?.ToArticleAlertInfo();
            }
        }
        else
        {
            alert.SetContent(AlertCatalog.NormalizeMessage(info.Message), AlertCatalog.NormalizeKey(info.Icon),
                AlertCatalog.NormalizeKey(info.Color), now);
            alert.CategoryId = categoryId;
            await _alertRepository.UpdateAsync(alert);
        }

        await ReleaseIfArticlePublishedAsync(alert, articleId);
        return alert.ToArticleAlertInfo();
    }

    public async Task ReleaseForArticleAsync(long articleId)
    {
        var alert = await _alertRepository.GetByArticleAsync(articleId);
        if (alert is { IsPending: true })
            await ReleaseIfArticlePublishedAsync(alert, articleId);
    }

    public async Task<ArticleAlertInfo?> GetForArticleAsync(long articleId) =>
        (await _alertRepository.GetByArticleAsync(articleId))?.ToArticleAlertInfo();

    // ---------- member ----------

    public async Task<MemberAlertPage> GetMemberFeedAsync(long userId, IReadOnlyCollection<string>? roles, int? page, int? pageSize)
    {
        var (p, size) = ClampPaging(page, pageSize);
        var now = Now;
        var since = FeedSince(now);
        var lastReadAt = await _readRepository.GetLastReadAtAsync(userId);
        var (items, total) = await _alertRepository.SearchPublishedAsync(since, now, p, size);
        var unread = await _alertRepository.CountPublishedSinceAsync(since, lastReadAt, now);

        var result = new MemberAlertPage
        {
            Page = p,
            PageSize = size,
            Total = total,
            UnreadCount = unread,
            LastReadAt = lastReadAt
        };
        result.Items.AddRange(items.Select(a => a.ToMemberInfo(roles, lastReadAt, now)));
        return result;
    }

    public async Task<UnreadCountInfo> GetUnreadCountAsync(long userId)
    {
        var now = Now;
        var lastReadAt = await _readRepository.GetLastReadAtAsync(userId);
        return new UnreadCountInfo { UnreadCount = await _alertRepository.CountPublishedSinceAsync(FeedSince(now), lastReadAt, now) };
    }

    public Task MarkAllReadAsync(long userId) => _readRepository.MarkReadAsync(userId, Now);

    // ---------- worker ----------

    public async Task<int> ReleaseDueAsync(CancellationToken cancellationToken = default)
    {
        var count = await _alertRepository.ReleaseDueAsync(Now, cancellationToken);
        if (count > 0)
            _logger.LogInformation("Article alerts released after publication: {Count}", count);
        return count;
    }

    public async Task<int> DispatchPendingPushAsync(CancellationToken cancellationToken = default)
    {
        // Disabled: nothing is claimed, so alerts are not marked as sent (PushMaxAge drops stale ones once enabled).
        if (!_webPush.IsEnabled)
            return 0;

        var ids = await _alertRepository.ListPushPendingIdsAsync(DISPATCH_BATCH, cancellationToken);
        var dispatched = 0;
        foreach (var alertId in ids)
        {
            cancellationToken.ThrowIfCancellationRequested();
            // Conditional UPDATE (push_sent_at IS NULL → now): only one worker/replica wins, so push goes out once.
            if (!await _alertRepository.TryClaimPushAsync(alertId, Now, cancellationToken))
                continue;

            var alert = await _alertRepository.GetForPushAsync(alertId, cancellationToken);
            if (alert?.PublishedAt == null)
                continue;
            if (Now - alert.PublishedAt.Value > _settings.PushMaxAge)
            {
                _logger.LogInformation("Alert {AlertId} is too old for push; marked as sent without notification.", alertId);
                continue;
            }

            await SendToAllAsync(alert, cancellationToken);
            dispatched++;
        }
        return dispatched;
    }

    /// <summary>Target URL of the notification: article in the app, the app's alert list, or the external link.</summary>
    public static string BuildTargetUrl(Alert alert, string appBasePath) => alert.Kind switch
    {
        AlertKind.Article when !string.IsNullOrEmpty(alert.Article?.Slug) => $"{appBasePath}/news/{alert.Article!.Slug}",
        AlertKind.External when !string.IsNullOrWhiteSpace(alert.ExternalUrl) => alert.ExternalUrl!,
        _ => $"{appBasePath}/alerts"
    };

    public static PushNotificationPayload BuildPayload(Alert alert, string appBasePath) => new()
    {
        Title = PushSettings.NOTIFICATION_TITLE,
        Body = alert.Message,
        Url = BuildTargetUrl(alert, appBasePath),
        AlertId = alert.AlertId,
        Tag = $"alert-{alert.AlertId}"
    };

    // ---------- helpers ----------

    private async Task SendToAllAsync(Alert alert, CancellationToken cancellationToken)
    {
        var payload = BuildPayload(alert, _pushSettings.EffectiveAppBasePath);
        var options = new ParallelOptions
        {
            MaxDegreeOfParallelism = _settings.EffectivePushConcurrency,
            CancellationToken = cancellationToken
        };
        int sent = 0, gone = 0, failed = 0;
        long afterId = 0;

        while (true)
        {
            var page = await _subscriptionRepository.ListAsync(afterId, SUBSCRIPTION_PAGE, cancellationToken);
            if (page.Count == 0)
                break;
            afterId = page[^1].PushSubscriptionId;

            var goneIds = new ConcurrentBag<long>();
            var okIds = new ConcurrentBag<long>();
            await Parallel.ForEachAsync(page, options, async (subscription, ct) =>
            {
                var result = await _webPush.SendAsync(
                    new WebPushTarget(subscription.Endpoint, subscription.P256dh, subscription.Auth), payload, ct);
                switch (result)
                {
                    case WebPushResult.Sent: okIds.Add(subscription.PushSubscriptionId); break;
                    case WebPushResult.Gone: goneIds.Add(subscription.PushSubscriptionId); break;
                    case WebPushResult.Failed: Interlocked.Increment(ref failed); break;
                }
            });

            await _subscriptionRepository.DeleteByIdsAsync(goneIds.ToList(), cancellationToken);
            await _subscriptionRepository.MarkSuccessAsync(okIds.ToList(), Now, cancellationToken);
            sent += okIds.Count;
            gone += goneIds.Count;

            if (page.Count < SUBSCRIPTION_PAGE)
                break;
        }

        _logger.LogInformation("Alert {AlertId} push: {Sent} sent, {Gone} expired subscriptions removed, {Failed} failed.",
            alert.AlertId, sent, gone, failed);
    }

    private async Task ReleaseIfArticlePublishedAsync(Alert alert, long articleId)
    {
        if (!alert.IsPending)
            return;
        var article = await _articleRepository.GetByIdAsync(articleId);
        if (!article.IsPublishedAndDue(Now))
            return;
        alert.Publish(Now);
        await _alertRepository.UpdateAsync(alert);
        _logger.LogInformation("Alert {AlertId} of article {ArticleId} released", alert.AlertId, articleId);
    }

    /// <summary>Kind Article: the article must exist and be published (and due). Other kinds: no article.</summary>
    private async Task<long?> ResolveArticleTargetAsync(AlertKind kind, long? articleId)
    {
        if (kind != AlertKind.Article)
            return null;
        var article = await _articleRepository.GetByIdAsync(articleId!.Value)
            ?? throw new ValidationException(ARTICLE_NOT_FOUND);
        if (!article.IsPublishedAndDue(Now))
            throw new ValidationException(ARTICLE_NOT_PUBLISHED);
        return article.ArticleId;
    }

    private async Task<long?> ResolveCategoryAsync(long? categoryId)
    {
        if (categoryId == null)
            return null;
        if (!await _categoryRepository.ExistsAsync(categoryId.Value))
            throw new ValidationException(CATEGORY_NOT_FOUND);
        return categoryId;
    }

    private static string? NormalizeUrl(AlertKind kind, string? url) =>
        kind == AlertKind.External ? url?.Trim() : null;

    private async Task<Alert> LoadAsync(long alertId) =>
        await _alertRepository.GetByIdAsync(alertId) ?? throw new NotFoundException(ALERT_NOT_FOUND);

    private static DateTime FeedSince(DateTime now) => now.AddDays(-AlertsSettings.FEED_DAYS);

    private static (int Page, int PageSize) ClampPaging(int? page, int? pageSize)
    {
        var p = page is > 0 ? page.Value : 1;
        var size = pageSize is > 0 ? Math.Min(pageSize.Value, AlertsSettings.MAX_PAGE_SIZE) : AlertsSettings.DEFAULT_PAGE_SIZE;
        return (p, size);
    }
}

public class PushSubscriptionService : IPushSubscriptionService
{
    public const int USER_AGENT_MAX = 512;

    private readonly IPushSubscriptionRepository<PushSubscription> _repository;
    private readonly IWebPushAppService _webPush;
    private readonly IValidator<PushSubscriptionInfo> _validator;
    private readonly TimeProvider _timeProvider;

    public PushSubscriptionService(IPushSubscriptionRepository<PushSubscription> repository, IWebPushAppService webPush,
        IValidator<PushSubscriptionInfo> validator, TimeProvider timeProvider)
    {
        _repository = repository;
        _webPush = webPush;
        _validator = validator;
        _timeProvider = timeProvider;
    }

    public PushConfigInfo GetConfig() => new()
    {
        Enabled = _webPush.IsEnabled,
        VapidPublicKey = _webPush.PublicKey
    };

    public async Task SubscribeAsync(long userId, PushSubscriptionInfo info, string? userAgent)
    {
        await _validator.ValidateAndThrowAsync(info);
        var agent = string.IsNullOrWhiteSpace(userAgent) ? null : userAgent.Trim();
        if (agent is { Length: > USER_AGENT_MAX })
            agent = agent[..USER_AGENT_MAX];
        await _repository.UpsertAsync(new PushSubscription
        {
            UserId = userId,
            Endpoint = info.Endpoint.Trim(),
            P256dh = info.Keys.P256dh.Trim(),
            Auth = info.Keys.Auth.Trim(),
            UserAgent = agent,
            CreatedAt = _timeProvider.GetUtcNow().UtcDateTime
        });
    }

    public async Task UnsubscribeAsync(long userId, PushUnsubscribeInfo info)
    {
        if (string.IsNullOrWhiteSpace(info.Endpoint))
            return;
        await _repository.DeleteAsync(userId, info.Endpoint.Trim());
    }
}
