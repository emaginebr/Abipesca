using Abipesca.DTO.News;

namespace Abipesca.Domain.News;

/// <summary>Entity → contract DTOs. The cover URL is resolved by the caller (S3 GetUrlAsync) and passed in.</summary>
public static class NewsMapper
{
    public static ArticleSummaryInfo ToSummaryInfo(this Article article, string? coverImageUrl) =>
        Fill(new ArticleSummaryInfo(), article, coverImageUrl);

    public static ArticleInfo ToInfo(this Article article, string? coverImageUrl)
    {
        var info = Fill(new ArticleInfo(), article, coverImageUrl);
        info.Content = article.Content;
        info.ContentType = (int)article.ContentType;
        info.Roles = article.Roles.Select(r => r.RoleSlug).OrderBy(r => r, StringComparer.Ordinal).ToList();
        info.CreatedAt = article.CreatedAt;
        info.UpdatedAt = article.UpdatedAt;
        info.CoverImageKey = article.CoverImageKey;
        return info;
    }

    public static CategoryInfo ToInfo(this Category category, int articleCount) => new()
    {
        CategoryId = category.CategoryId,
        ParentId = category.ParentId,
        Slug = category.Slug,
        Title = category.Title,
        SortOrder = category.SortOrder,
        ArticleCount = articleCount
    };

    public static TagInfo ToInfo(this Tag tag, int articleCount) => new()
    {
        TagId = tag.TagId,
        Slug = tag.Slug,
        Title = tag.Title,
        ArticleCount = articleCount
    };

    private static T Fill<T>(T info, Article article, string? coverImageUrl) where T : ArticleSummaryInfo
    {
        info.ArticleId = article.ArticleId;
        info.Slug = article.Slug;
        info.Title = article.Title;
        info.Summary = article.Summary;
        info.CoverImageUrl = coverImageUrl;
        info.Status = (int)article.Status;
        info.PublishedAt = article.PublishedAt;
        info.Category = new ArticleCategoryRef
        {
            CategoryId = article.CategoryId,
            Slug = article.Category?.Slug ?? string.Empty,
            Title = article.Category?.Title ?? string.Empty
        };
        info.Tags = article.ArticleTags
            .Where(at => at.Tag != null)
            .Select(at => new ArticleTagRef { Slug = at.Tag!.Slug, Title = at.Tag.Title })
            .OrderBy(t => t.Title, StringComparer.CurrentCultureIgnoreCase)
            .ToList();
        info.Author = new ArticleAuthorRef { UserId = article.AuthorId, Name = article.Author?.Name ?? string.Empty };
        return info;
    }
}
