namespace Abipesca.DTO.Settings;

/// <summary>Alerts module settings, section "Alerts".</summary>
public class AlertsSettings
{
    public const string SECTION = "Alerts";
    public const int DEFAULT_WORKER_INTERVAL_SECONDS = 15;
    public const int DEFAULT_PUSH_CONCURRENCY = 8;
    public const int DEFAULT_PAGE_SIZE = 20;
    public const int MAX_PAGE_SIZE = 50;
    /// <summary>The member feed (and unread counter) covers the last 90 days.</summary>
    public const int FEED_DAYS = 90;

    /// <summary>Interval of the AlertsWorker (seconds). Values &lt;= 0 fall back to 15.</summary>
    public int WorkerIntervalSeconds { get; set; } = DEFAULT_WORKER_INTERVAL_SECONDS;
    /// <summary>Simultaneous push deliveries per alert.</summary>
    public int PushConcurrency { get; set; } = DEFAULT_PUSH_CONCURRENCY;
    /// <summary>Published alerts older than this are marked as sent without a notification (e.g. push enabled later).</summary>
    public int PushMaxAgeHours { get; set; } = 24;

    public TimeSpan WorkerInterval =>
        TimeSpan.FromSeconds(WorkerIntervalSeconds > 0 ? WorkerIntervalSeconds : DEFAULT_WORKER_INTERVAL_SECONDS);

    public int EffectivePushConcurrency => PushConcurrency > 0 ? PushConcurrency : DEFAULT_PUSH_CONCURRENCY;

    public TimeSpan PushMaxAge => TimeSpan.FromHours(PushMaxAgeHours > 0 ? PushMaxAgeHours : 24);
}
