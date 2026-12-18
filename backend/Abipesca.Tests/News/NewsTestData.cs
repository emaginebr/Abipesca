using Abipesca.Domain.News;

namespace Abipesca.Tests.News;

internal sealed class FixedTimeProvider : TimeProvider
{
    private readonly DateTimeOffset _now;
    public FixedTimeProvider(DateTime utcNow) => _now = new DateTimeOffset(utcNow);
    public override DateTimeOffset GetUtcNow() => _now;
}

internal static class NewsTestData
{
    public static readonly DateTime NOW = new(2026, 12, 18, 12, 0, 0, DateTimeKind.Utc);

    public static Article Article(long id, ArticleStatus status = ArticleStatus.Published, DateTime? publishedAt = null,
        long categoryId = 1, params string[] roles)
    {
        var article = new Article
        {
            ArticleId = id,
            Title = $"Artigo {id}",
            Slug = $"artigo-{id}",
            Content = "<p>x</p>",
            CategoryId = categoryId,
            AuthorId = 1,
            Status = status,
            PublishedAt = publishedAt ?? (status is ArticleStatus.Published or ArticleStatus.Archived ? NOW.AddHours(-1) : null),
            CreatedAt = NOW.AddDays(-1),
            UpdatedAt = NOW.AddDays(-1)
        };
        article.Roles.AddRange(roles.Select(r => new ArticleRole { ArticleId = id, RoleSlug = r }));
        return article;
    }

    public static Article WithTags(this Article article, params string[] slugs)
    {
        article.ArticleTags.AddRange(slugs.Select((s, i) => new ArticleTag
        {
            ArticleId = article.ArticleId,
            TagId = i + 1,
            Tag = new Tag { TagId = i + 1, Slug = s, Title = s }
        }));
        return article;
    }
}
