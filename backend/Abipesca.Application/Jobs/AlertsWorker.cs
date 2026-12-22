using Abipesca.Domain.Alerts.Services;
using Abipesca.DTO.Settings;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace Abipesca.Application.Jobs;

/// <summary>
/// Every Alerts:WorkerIntervalSeconds (default 15): (1) releases the pending article alerts whose article is now
/// published (immediately or by the scheduler); (2) sends the Web Push of every published alert not yet sent,
/// claiming each one with a conditional UPDATE so it is never sent twice. New DI scope per cycle, failures logged
/// and retried next cycle. Saving an alert never waits on this worker.
/// </summary>
public class AlertsWorker : BackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly AlertsSettings _settings;
    private readonly TimeProvider _timeProvider;
    private readonly ILogger<AlertsWorker> _logger;

    public AlertsWorker(IServiceScopeFactory scopeFactory, IOptions<AlertsSettings> settings,
        TimeProvider timeProvider, ILogger<AlertsWorker> logger)
    {
        _scopeFactory = scopeFactory;
        _settings = settings.Value;
        _timeProvider = timeProvider;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _logger.LogInformation("AlertsWorker started (interval {Interval}).", _settings.WorkerInterval);
        using var timer = new PeriodicTimer(_settings.WorkerInterval, _timeProvider);
        do
        {
            await RunOnceAsync(stoppingToken);
        }
        while (await WaitNextAsync(timer, stoppingToken));
    }

    /// <summary>One cycle. Never throws (except cancellation). Returns the number of alerts whose push was sent.</summary>
    public async Task<int> RunOnceAsync(CancellationToken cancellationToken = default)
    {
        try
        {
            await using var scope = _scopeFactory.CreateAsyncScope();
            var alertService = scope.ServiceProvider.GetRequiredService<IAlertService>();
            await alertService.ReleaseDueAsync(cancellationToken);
            return await alertService.DispatchPendingPushAsync(cancellationToken);
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
        {
            return 0;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "AlertsWorker cycle failed; retrying on the next cycle.");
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
