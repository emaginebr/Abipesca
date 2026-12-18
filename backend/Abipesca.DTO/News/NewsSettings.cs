namespace Abipesca.DTO.News;

/// <summary>News module settings, section "News".</summary>
public class NewsSettings
{
    public const string SECTION = "News";
    public const int DEFAULT_SCHEDULER_INTERVAL_SECONDS = 30;
    public const int DEFAULT_PAGE_SIZE = 10;
    public const int MAX_PAGE_SIZE = 50;

    /// <summary>Interval of the ScheduledArticlesPublisher (seconds). Values &lt;= 0 fall back to 30.</summary>
    public int SchedulerIntervalSeconds { get; set; } = DEFAULT_SCHEDULER_INTERVAL_SECONDS;

    public TimeSpan SchedulerInterval =>
        TimeSpan.FromSeconds(SchedulerIntervalSeconds > 0 ? SchedulerIntervalSeconds : DEFAULT_SCHEDULER_INTERVAL_SECONDS);
}
