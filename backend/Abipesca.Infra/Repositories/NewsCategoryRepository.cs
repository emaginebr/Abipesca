using Abipesca.Domain.News;
using Abipesca.Infra.Context;
using Abipesca.Infra.Interfaces.Repositories;
using Microsoft.EntityFrameworkCore;

namespace Abipesca.Infra.Repositories;

public class NewsCategoryRepository : INewsCategoryRepository<Category>
{
    public const string CONFLICT = "Já existe uma categoria com este título ou slug.";

    private readonly AbipescaContext _context;

    public NewsCategoryRepository(AbipescaContext context)
    {
        _context = context;
    }

    public Task<List<Category>> ListAsync() =>
        _context.NewsCategories.AsNoTracking().OrderBy(c => c.SortOrder).ThenBy(c => c.Title).ToListAsync();

    public Task<Category?> GetByIdAsync(long categoryId) =>
        _context.NewsCategories.FirstOrDefaultAsync(c => c.CategoryId == categoryId);

    public Task<Category?> GetBySlugAsync(string slug) =>
        _context.NewsCategories.AsNoTracking().FirstOrDefaultAsync(c => c.Slug == slug);

    public Task<bool> ExistsAsync(long categoryId) =>
        _context.NewsCategories.AnyAsync(c => c.CategoryId == categoryId);

    public Task<Dictionary<long, long?>> GetParentMapAsync() =>
        _context.NewsCategories.AsNoTracking().ToDictionaryAsync(c => c.CategoryId, c => c.ParentId);

    public Task<List<string>> ListSlugsWithPrefixAsync(string baseSlug, long? exceptCategoryId = null)
    {
        var pattern = NewsRules.EscapeLike(baseSlug) + "-%";
        return _context.NewsCategories.AsNoTracking()
            .Where(c => (c.Slug == baseSlug || EF.Functions.Like(c.Slug, pattern, NewsRepositoryHelpers.LIKE_ESCAPE)) &&
                        (exceptCategoryId == null || c.CategoryId != exceptCategoryId))
            .Select(c => c.Slug)
            .ToListAsync();
    }

    public Task<bool> ExistsTitleAsync(long? parentId, string title, long? exceptCategoryId = null)
    {
        var lower = title.Trim().ToLower();
        return _context.NewsCategories.AnyAsync(c =>
            c.ParentId == parentId && c.Title.ToLower() == lower &&
            (exceptCategoryId == null || c.CategoryId != exceptCategoryId));
    }

    public Task<bool> HasChildrenAsync(long categoryId) =>
        _context.NewsCategories.AnyAsync(c => c.ParentId == categoryId);

    public Task<bool> HasArticlesAsync(long categoryId) =>
        _context.NewsArticles.AnyAsync(a => a.CategoryId == categoryId);

    public Task<Dictionary<long, int>> CountArticlesAsync() =>
        _context.NewsArticles.AsNoTracking()
            .GroupBy(a => a.CategoryId)
            .Select(g => new { g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.Key, x => x.Count);

    public Task<Dictionary<long, int>> CountVisibleArticlesAsync(IReadOnlyCollection<string>? roles, DateTime now) =>
        _context.NewsArticles.AsNoTracking()
            .VisibleTo(roles, now)
            .GroupBy(a => a.CategoryId)
            .Select(g => new { g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.Key, x => x.Count);

    public async Task<Category> InsertAsync(Category category)
    {
        _context.NewsCategories.Add(category);
        await _context.SaveWithConflictAsync(CONFLICT);
        return category;
    }

    public async Task<Category> UpdateAsync(Category category)
    {
        await _context.SaveWithConflictAsync(CONFLICT);
        return category;
    }

    public async Task DeleteAsync(Category category)
    {
        _context.NewsCategories.Remove(category);
        await _context.SaveChangesAsync();
    }
}
