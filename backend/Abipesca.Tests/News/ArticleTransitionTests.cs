using Abipesca.Domain.Exceptions;
using Abipesca.Domain.News;
using FluentAssertions;
using static Abipesca.Tests.News.NewsTestData;

namespace Abipesca.Tests.News;

public class ArticleTransitionTests
{
    private static Article Draft() => Article(1, ArticleStatus.Draft);

    [Fact]
    public void CreateDraft_ShouldStartAsDraft_WithSessionAuthor()
    {
        var article = Abipesca.Domain.News.Article.CreateDraft(42, NOW);

        article.Status.Should().Be(ArticleStatus.Draft);
        article.AuthorId.Should().Be(42);
        article.PublishedAt.Should().BeNull();
    }

    [Fact]
    public void CreateDraft_ShouldThrow_WhenThereIsNoSessionUser()
    {
        var act = () => Abipesca.Domain.News.Article.CreateDraft(0, NOW);

        act.Should().Throw<UnauthorizedException>();
    }

    [Fact]
    public void Publish_WithoutDate_ShouldPublishNow()
    {
        var article = Draft();

        article.Publish(null, NOW);

        article.Status.Should().Be(ArticleStatus.Published);
        article.PublishedAt.Should().Be(NOW);
    }

    [Fact]
    public void Publish_WithFutureDate_ShouldSchedule()
    {
        var article = Draft();

        article.Publish(NOW.AddHours(2), NOW);

        article.Status.Should().Be(ArticleStatus.Scheduled);
        article.PublishedAt.Should().Be(NOW.AddHours(2));
    }

    [Fact]
    public void Publish_WithPastDate_ShouldBeRejected()
    {
        var article = Draft();

        var act = () => article.Publish(NOW.AddHours(-2), NOW);

        act.Should().Throw<ValidationException>();
        article.Status.Should().Be(ArticleStatus.Draft);
    }

    [Theory]
    [InlineData(-60)]
    [InlineData(0)]
    [InlineData(30)]
    public void Schedule_ShouldRejectDatesNotAtLeastOneMinuteAhead(int seconds)
    {
        var article = Draft();

        var act = () => article.Schedule(NOW.AddSeconds(seconds), NOW);

        act.Should().Throw<ValidationException>();
    }

    [Fact]
    public void Review_ShouldGoBackToDraft_WhenRejected_AndPublish_WhenApproved()
    {
        var article = Draft();
        article.SubmitForReview(NOW);
        article.Status.Should().Be(ArticleStatus.Review);

        article.Reject(NOW);
        article.Status.Should().Be(ArticleStatus.Draft);

        article.SubmitForReview(NOW);
        article.Publish(null, NOW);
        article.Status.Should().Be(ArticleStatus.Published);
    }

    [Fact]
    public void Scheduled_ShouldBeUnscheduledToDraft_ClearingTheDate()
    {
        var article = Draft();
        article.Schedule(NOW.AddDays(1), NOW);

        article.Unpublish(NOW);

        article.Status.Should().Be(ArticleStatus.Draft);
        article.PublishedAt.Should().BeNull();
    }

    [Fact]
    public void Published_ShouldArchive_AndRestoreToDraft()
    {
        var article = Article(1);

        article.Archive(NOW);
        article.Status.Should().Be(ArticleStatus.Archived);

        article.Restore(NOW);
        article.Status.Should().Be(ArticleStatus.Draft);
    }

    [Fact]
    public void Unpublish_ShouldKeepPublishedAt_AndLockSlug()
    {
        var article = Article(1);
        var publishedAt = article.PublishedAt;

        article.Unpublish(NOW);

        article.Status.Should().Be(ArticleStatus.Draft);
        article.PublishedAt.Should().Be(publishedAt);
        article.IsSlugLocked.Should().BeTrue();
    }

    [Theory]
    [InlineData(ArticleStatus.Draft)]
    [InlineData(ArticleStatus.Review)]
    [InlineData(ArticleStatus.Scheduled)]
    public void Archive_ShouldBeRejected_WhenNotPublished(ArticleStatus status)
    {
        var article = Article(1, status, status == ArticleStatus.Scheduled ? NOW.AddDays(1) : null);

        var act = () => article.Archive(NOW);

        act.Should().Throw<ValidationException>();
        article.Status.Should().Be(status);
    }

    [Theory]
    [InlineData(ArticleStatus.Published)]
    [InlineData(ArticleStatus.Archived)]
    public void Publish_ShouldBeRejected_FromPublishedOrArchived(ArticleStatus status)
    {
        var act = () => Article(1, status).Publish(null, NOW);

        act.Should().Throw<ValidationException>();
    }

    [Fact]
    public void Submit_And_Reject_ShouldRespectTheirSourceStatus()
    {
        var published = Article(1);

        ((Action)(() => published.SubmitForReview(NOW))).Should().Throw<ValidationException>();
        ((Action)(() => published.Reject(NOW))).Should().Throw<ValidationException>();
        ((Action)(() => Draft().Restore(NOW))).Should().Throw<ValidationException>();
    }

    [Fact]
    public void ChangeSlug_ShouldBeAllowed_WhileNeverPublished()
    {
        var article = Draft();

        article.ChangeSlug("novo-slug");

        article.Slug.Should().Be("novo-slug");
    }

    [Fact]
    public void ChangeSlug_ShouldBeRejected_AfterFirstPublication()
    {
        var article = Draft();
        article.Publish(null, NOW);

        var act = () => article.ChangeSlug("outro");

        act.Should().Throw<ValidationException>();
        article.Slug.Should().Be("artigo-1");
    }

    [Theory]
    [InlineData(ArticleStatus.Draft, true)]
    [InlineData(ArticleStatus.Review, true)]
    [InlineData(ArticleStatus.Scheduled, false)]
    [InlineData(ArticleStatus.Published, false)]
    [InlineData(ArticleStatus.Archived, false)]
    public void CanBeDeleted_ShouldOnlyAllowDraftAndReview(ArticleStatus status, bool expected) =>
        Article(1, status, NOW.AddDays(1)).CanBeDeleted.Should().Be(expected);

    [Fact]
    public void SetTags_ShouldNotDuplicateLinks()
    {
        var article = Draft();
        var tag = new Tag { TagId = 7, Slug = "pesca", Title = "Pesca" };

        article.SetTags(new[] { tag, tag });
        article.SetTags(new[] { tag });

        article.ArticleTags.Should().ContainSingle(at => at.TagId == 7);
    }

    [Fact]
    public void SetRoles_ShouldNormalizeAndReplace()
    {
        var article = Draft();
        article.SetRoles(new[] { " Associado ", "associado", "editor" });
        article.SetRoles(new[] { "associado" });

        article.Roles.Select(r => r.RoleSlug).Should().Equal("associado");
    }
}
