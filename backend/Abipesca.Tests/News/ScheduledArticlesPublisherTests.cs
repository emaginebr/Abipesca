using Abipesca.Application.Jobs;
using Abipesca.Domain.News;
using Abipesca.Domain.News.Services;
using Abipesca.DTO.News;
using FluentAssertions;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Moq;
using static Abipesca.Tests.News.NewsTestData;

namespace Abipesca.Tests.News;

public class ScheduledArticlesPublisherTests
{
    /// <summary>Applies the same rule the repository's single UPDATE uses, over an in-memory list.</summary>
    private static int PublishDue(List<Article> articles, DateTime now)
    {
        var due = articles.AsQueryable().Where(ArticleQueries.DueForPublication(now)).ToList();
        foreach (var article in due)
        {
            article.Status = ArticleStatus.Published;
            article.UpdatedAt = now;
        }
        return due.Count;
    }

    [Fact]
    public void PublishDue_ShouldOnlyPublishDueArticles_AndBeIdempotent()
    {
        var articles = new List<Article>
        {
            Article(1, ArticleStatus.Scheduled, NOW.AddMinutes(-2)),
            Article(2, ArticleStatus.Scheduled, NOW.AddMinutes(10)),
            Article(3, ArticleStatus.Draft, NOW.AddMinutes(-2))
        };

        PublishDue(articles, NOW).Should().Be(1);
        PublishDue(articles, NOW).Should().Be(0);

        articles.Select(a => a.Status).Should().Equal(ArticleStatus.Published, ArticleStatus.Scheduled, ArticleStatus.Draft);
        articles[0].PublishedAt.Should().Be(NOW.AddMinutes(-2));
    }

    private static (ScheduledArticlesPublisher Publisher, Mock<IArticleService> Service, Func<int> ScopesCreated) Build()
    {
        var service = new Mock<IArticleService>();
        var scopes = 0;
        var services = new ServiceCollection();
        services.AddScoped(_ =>
        {
            scopes++;
            return service.Object;
        });
        var provider = services.BuildServiceProvider();
        var publisher = new ScheduledArticlesPublisher(provider.GetRequiredService<IServiceScopeFactory>(),
            Options.Create(new NewsSettings()), new FixedTimeProvider(NOW), NullLogger<ScheduledArticlesPublisher>.Instance);
        return (publisher, service, () => scopes);
    }

    [Fact]
    public async Task RunOnceAsync_ShouldUseANewScopePerCycle()
    {
        var (publisher, service, scopes) = Build();
        service.Setup(s => s.PublishDueAsync(It.IsAny<CancellationToken>())).ReturnsAsync(1);

        (await publisher.RunOnceAsync()).Should().Be(1);
        await publisher.RunOnceAsync();

        scopes().Should().Be(2);
        service.Verify(s => s.PublishDueAsync(It.IsAny<CancellationToken>()), Times.Exactly(2));
    }

    [Fact]
    public async Task RunOnceAsync_ShouldSwallowFailures_SoTheNextCycleRuns()
    {
        var (publisher, service, _) = Build();
        service.Setup(s => s.PublishDueAsync(It.IsAny<CancellationToken>())).ThrowsAsync(new InvalidOperationException("db down"));

        var act = () => publisher.RunOnceAsync();

        (await act.Should().NotThrowAsync()).Which.Should().Be(0);
    }

    [Theory]
    [InlineData(0, 30)]
    [InlineData(-1, 30)]
    [InlineData(5, 5)]
    public void SchedulerInterval_ShouldFallBackToDefault(int configured, int expected) =>
        new NewsSettings { SchedulerIntervalSeconds = configured }.SchedulerInterval.Should().Be(TimeSpan.FromSeconds(expected));
}
