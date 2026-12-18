using Abipesca.Domain.News.Services;
using Abipesca.DTO.News;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace Abipesca.Application.Jobs;

/// <summary>
/// Every News:SchedulerIntervalSeconds (default 30), publishes the Scheduled articles whose published_at
/// has arrived. One UPDATE per cycle (idempotent), new DI scope per cycle, failures logged and retried next cycle.
/// </summary>
public class ScheduledArticlesPublisher : BackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly NewsSettings _settings;
    private readonly TimeProvider _timeProvider;
    private readonly ILogger<ScheduledArticlesPublisher> _logger;

    public ScheduledArticlesPublisher(IServiceScopeFactory scopeFactory, IOptions<NewsSettings> settings,
        TimeProvider timeProvider, ILogger<ScheduledArticlesPublisher> logger)
    {
        _scopeFactory = scopeFactory;
        _settings = settings.Value;
        _timeProvider = timeProvider;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _logger.LogInformation("ScheduledArticlesPublisher started (interval {Interval}).", _settings.SchedulerInterval);
        using var timer = new PeriodicTimer(_settings.SchedulerInterval, _timeProvider);
        do
        {
            await RunOnceAsync(stoppingToken);
        }
        while (await WaitNextAsync(timer, stoppingToken));
    }

    /// <summary>One cycle. Never throws (except cancellation): errors are logged and retried on the next cycle.</summary>
    public async Task<int> RunOnceAsync(CancellationToken cancellationToken = default)
    {
        try
        {
            await using var scope = _scopeFactory.CreateAsyncScope();
            var articleService = scope.ServiceProvider.GetRequiredService<IArticleService>();
            return await articleService.PublishDueAsync(cancellationToken);
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
        {
            return 0;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "ScheduledArticlesPublisher cycle failed; retrying on the next cycle.");
            return 0;
        }
    }

    private static async Task<bool> WaitNextAsync(PeriodicTimer timer, CancellationToken stoppingToken)
    {
        try
        {
            return await timer.WaitForNextTickAsync(stoppingToken);
        }
        catch (OperationCanceledException)
        {
            return false;
        }
    }
}
