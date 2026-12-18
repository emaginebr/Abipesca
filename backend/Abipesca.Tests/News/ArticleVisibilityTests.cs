using Abipesca.Domain.News;
using Abipesca.DTO.News;
using FluentAssertions;
using static Abipesca.Tests.News.NewsTestData;

namespace Abipesca.Tests.News;

/// <summary>The single visibility rule (ArticleQueries.VisibleTo) evaluated over in-memory IQueryable lists.</summary>
public class ArticleVisibilityTests
{
    private static List<long> Visible(IEnumerable<Article> articles, IReadOnlyCollection<string>? roles) =>
        articles.AsQueryable().VisibleTo(roles, NOW).Select(a => a.ArticleId).ToList();

    [Fact]
    public void Anonymous_ShouldNotSeeRoleRestrictedArticle()
    {
        var articles = new[] { Article(1), Article(2, roles: "associado") };

        Visible(articles, null).Should().Equal(1);
    }

    [Fact]
    public void AuthenticatedWithoutRoles_ShouldNotSeeRoleRestrictedArticle()
    {
        var articles = new[] { Article(1), Article(2, roles: "associado") };

        Visible(articles, Array.Empty<string>()).Should().Equal(1);
    }

    [Fact]
    public void ReaderWithOneOfTheRoles_ShouldSeeRestrictedArticle()
    {
        var articles = new[] { Article(1), Article(2, roles: new[] { "associado", "diretoria" }), Article(3, roles: "diretoria") };

        Visible(articles, new[] { "associado" }).Should().BeEquivalentTo(new[] { 1L, 2L });
    }

    [Fact]
    public void ReaderWithOtherRole_ShouldNotSeeRestrictedArticle()
    {
        Visible(new[] { Article(1, roles: "diretoria") }, new[] { "associado" }).Should().BeEmpty();
    }

    [Theory]
    [InlineData(ArticleStatus.Draft)]
    [InlineData(ArticleStatus.Review)]
    [InlineData(ArticleStatus.Archived)]
    public void NonPublishedStatuses_ShouldBeInvisible_EvenWithPastDate(ArticleStatus status)
    {
        var article = Article(1, status, NOW.AddDays(-1));

        Visible(new[] { article }, null).Should().BeEmpty();
        Visible(new[] { article }, new[] { "editor", "associado" }).Should().BeEmpty();
    }

    [Fact]
    public void ScheduledInTheFuture_ShouldBeInvisible()
    {
        Visible(new[] { Article(1, ArticleStatus.Scheduled, NOW.AddMinutes(5)) }, null).Should().BeEmpty();
    }

    [Fact]
    public void PublishedWithFutureDate_ShouldBeInvisible_UntilTheDateArrives()
    {
        var article = Article(1, ArticleStatus.Published, NOW.AddMinutes(5));

        Visible(new[] { article }, null).Should().BeEmpty();
        article.PublishedAt = NOW;
        Visible(new[] { article }, null).Should().Equal(1);
    }

    [Fact]
    public void Filters_ShouldCombine_WithVisibility()
    {
        var articles = new[]
        {
            Article(1, categoryId: 10).WithTags("pesca"),
            Article(2, categoryId: 11).WithTags("pesca"),            // subcategory of 10
            Article(3, categoryId: 10).WithTags("rio"),
            Article(4, categoryId: 20).WithTags("pesca"),
            Article(5, ArticleStatus.Draft, categoryId: 10).WithTags("pesca"),
            Article(6, categoryId: 10, roles: "associado").WithTags("pesca")
        };
        var parents = new Dictionary<long, long?> { [10] = null, [11] = 10, [20] = null };
        var filter = new ArticleFilter { CategoryIds = NewsRules.WithDescendants(10, parents), TagSlug = "pesca" };

        var result = articles.AsQueryable().VisibleTo(null, NOW).ApplyFilter(filter).Select(a => a.ArticleId).ToList();

        result.Should().BeEquivalentTo(new[] { 1L, 2L });
    }

    [Fact]
    public void Filter_WithUnknownCategory_ShouldMatchNothing()
    {
        var filter = new ArticleFilter { CategoryIds = Array.Empty<long>() };

        new[] { Article(1) }.AsQueryable().ApplyFilter(filter).Should().BeEmpty();
    }

    [Fact]
    public void AdminFilter_ShouldFilterByStatusAndAuthor()
    {
        var other = Article(3, ArticleStatus.Draft);
        other.AuthorId = 9;
        var articles = new[] { Article(1, ArticleStatus.Draft), Article(2), other };

        var result = articles.AsQueryable()
            .ApplyFilter(new ArticleFilter { Status = (int)ArticleStatus.Draft, AuthorId = 1 })
            .Select(a => a.ArticleId).ToList();

        result.Should().Equal(1);
    }

    [Fact]
    public void DueForPublication_ShouldOnlyMatchScheduledArticlesWhoseDateArrived()
    {
        var articles = new[]
        {
            Article(1, ArticleStatus.Scheduled, NOW.AddMinutes(-1)),
            Article(2, ArticleStatus.Scheduled, NOW),
            Article(3, ArticleStatus.Scheduled, NOW.AddMinutes(1)),
            Article(4, ArticleStatus.Draft, NOW.AddMinutes(-1)),
            Article(5)
        };

        articles.AsQueryable().Where(ArticleQueries.DueForPublication(NOW)).Select(a => a.ArticleId)
            .Should().BeEquivalentTo(new[] { 1L, 2L });
    }
}
