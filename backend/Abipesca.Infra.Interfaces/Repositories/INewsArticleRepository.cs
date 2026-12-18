using Abipesca.DTO.News;

namespace Abipesca.Infra.Interfaces.Repositories;

public interface INewsArticleRepository<TArticle> where TArticle : class
{
    /// <summary>Tracked, with category, author, tags and roles (admin: any status).</summary>
    Task<TArticle?> GetByIdAsync(long articleId);

    /// <summary>Admin list (any status), filters combined, newest update first. Category, author and tags loaded.</summary>
    Task<(List<TArticle> Items, int Total)> SearchAsync(ArticleFilter filter);

    /// <summary>Public list: always applies the visibility rule (VisibleTo) before the filters.</summary>
    Task<(List<TArticle> Items, int Total)> SearchVisibleAsync(ArticleFilter filter, IReadOnlyCollection<string>? roles, DateTime now);

    /// <summary>Public read: null when not found OR not visible to the reader.</summary>
    Task<TArticle?> GetVisibleBySlugAsync(string slug, IReadOnlyCollection<string>? roles, DateTime now);

    /// <summary>Slugs equal to <paramref name="baseSlug"/> or starting with "baseSlug-" (one query).</summary>
    Task<List<string>> ListSlugsWithPrefixAsync(string baseSlug, long? exceptArticleId = null);

    /// <summary>Throws ConflictException on unique violation (slug).</summary>
    Task<TArticle> InsertAsync(TArticle article);

    /// <summary>Saves the tracked article. Throws ConflictException on unique violation (slug).</summary>
    Task<TArticle> UpdateAsync(TArticle article);

    Task DeleteAsync(TArticle article);

    /// <summary>Scheduled → Published for every article with published_at &lt;= now, in one statement. Returns the count.</summary>
    Task<int> PublishDueAsync(DateTime now, CancellationToken cancellationToken = default);
}
