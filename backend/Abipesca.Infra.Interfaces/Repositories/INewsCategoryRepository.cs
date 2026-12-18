namespace Abipesca.Infra.Interfaces.Repositories;

public interface INewsCategoryRepository<TCategory> where TCategory : class
{
    /// <summary>All categories (no tracking), ordered by sort_order, title.</summary>
    Task<List<TCategory>> ListAsync();
    /// <summary>Tracked.</summary>
    Task<TCategory?> GetByIdAsync(long categoryId);
    Task<TCategory?> GetBySlugAsync(string slug);
    Task<bool> ExistsAsync(long categoryId);
    /// <summary>category_id → parent_id of every category (one query).</summary>
    Task<Dictionary<long, long?>> GetParentMapAsync();
    Task<List<string>> ListSlugsWithPrefixAsync(string baseSlug, long? exceptCategoryId = null);
    /// <summary>Same title (case-insensitive) under the same parent (null = root).</summary>
    Task<bool> ExistsTitleAsync(long? parentId, string title, long? exceptCategoryId = null);
    Task<bool> HasChildrenAsync(long categoryId);
    Task<bool> HasArticlesAsync(long categoryId);
    /// <summary>category_id → number of articles (any status, direct only).</summary>
    Task<Dictionary<long, int>> CountArticlesAsync();
    /// <summary>category_id → number of articles visible to the reader (direct only, VisibleTo).</summary>
    Task<Dictionary<long, int>> CountVisibleArticlesAsync(IReadOnlyCollection<string>? roles, DateTime now);
    Task<TCategory> InsertAsync(TCategory category);
    Task<TCategory> UpdateAsync(TCategory category);
    Task DeleteAsync(TCategory category);
}
