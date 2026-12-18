namespace Abipesca.Infra.Interfaces.Repositories;

public interface INewsTagRepository<TTag> where TTag : class
{
    /// <summary>Admin list with article counts (any status), filtered by title/slug (ILIKE escaped).</summary>
    Task<(List<(TTag Tag, int ArticleCount)> Items, int Total)> SearchAsync(string? search, int page, int pageSize);
    /// <summary>Tracked.</summary>
    Task<TTag?> GetByIdAsync(long tagId);
    Task<TTag?> GetBySlugAsync(string slug);
    /// <summary>Every tag whose slug is in the list — ONE query (no N+1).</summary>
    Task<List<TTag>> ListBySlugsAsync(IEnumerable<string> slugs);
    /// <summary>Creates all the tags with a single SaveChanges.</summary>
    Task InsertRangeAsync(IEnumerable<TTag> tags);
    Task<TTag> InsertAsync(TTag tag);
    Task<TTag> UpdateAsync(TTag tag);
    /// <summary>Removes the tag; its article links are removed by cascade.</summary>
    Task DeleteAsync(TTag tag);
    Task<int> CountArticlesAsync(long tagId);
    /// <summary>
    /// In one transaction: moves the links of the source that do not exist in the target, removes the source.
    /// </summary>
    Task MergeAsync(long sourceTagId, long targetTagId);
    /// <summary>Tags ordered by the number of articles visible to the reader (VisibleTo), only count &gt; 0.</summary>
    Task<List<(TTag Tag, int ArticleCount)>> ListPopularVisibleAsync(IReadOnlyCollection<string>? roles, DateTime now, int take);
}
