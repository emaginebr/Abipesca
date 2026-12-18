using Abipesca.Domain.News;
using Abipesca.DTO.News;
using Abipesca.Infra.Context;
using Abipesca.Infra.Interfaces.Repositories;
using Microsoft.EntityFrameworkCore;

namespace Abipesca.Infra.Repositories;

public class NewsArticleRepository : INewsArticleRepository<Article>
{
    public const string SLUG_CONFLICT = "Já existe um artigo com este slug.";

    private readonly AbipescaContext _context;

    public NewsArticleRepository(AbipescaContext context)
    {
        _context = context;
    }

    private IQueryable<Article> WithDetails(IQueryable<Article> query) =>
        query.Include(a => a.Category)
            .Include(a => a.Author)
            .Include(a => a.ArticleTags).ThenInclude(at => at.Tag)
            .Include(a => a.Roles)
            .AsSplitQuery();

    public Task<Article?> GetByIdAsync(long articleId) =>
        WithDetails(_context.NewsArticles).FirstOrDefaultAsync(a => a.ArticleId == articleId);

    public Task<(List<Article> Items, int Total)> SearchAsync(ArticleFilter filter) =>
        PageAsync(ApplySearch(_context.NewsArticles.AsNoTracking().ApplyFilter(filter), filter.Search).OrderForAdmin(), filter);

    public Task<(List<Article> Items, int Total)> SearchVisibleAsync(ArticleFilter filter, IReadOnlyCollection<string>? roles, DateTime now)
    {
        var query = _context.NewsArticles.AsNoTracking().VisibleTo(roles, now).ApplyFilter(filter);
        return PageAsync(ApplySearch(query, filter.Search).OrderForPublic(), filter);
    }

    public Task<Article?> GetVisibleBySlugAsync(string slug, IReadOnlyCollection<string>? roles, DateTime now) =>
        WithDetails(_context.NewsArticles.AsNoTracking().VisibleTo(roles, now)).FirstOrDefaultAsync(a => a.Slug == slug);

    public Task<List<string>> ListSlugsWithPrefixAsync(string baseSlug, long? exceptArticleId = null)
    {
        var pattern = NewsRules.EscapeLike(baseSlug) + "-%";
        return _context.NewsArticles.AsNoTracking()
            .Where(a => (a.Slug == baseSlug || EF.Functions.Like(a.Slug, pattern, NewsRepositoryHelpers.LIKE_ESCAPE)) &&
                        (exceptArticleId == null || a.ArticleId != exceptArticleId))
            .Select(a => a.Slug)
            .ToListAsync();
    }

    public async Task<Article> InsertAsync(Article article)
    {
        if (_context.Entry(article).State == EntityState.Detached)
            _context.NewsArticles.Add(article);
        await _context.SaveWithConflictAsync(SLUG_CONFLICT);
        return article;
    }

    public async Task<Article> UpdateAsync(Article article)
    {
        await _context.SaveWithConflictAsync(SLUG_CONFLICT);
        return article;
    }

    public async Task DeleteAsync(Article article)
    {
        _context.NewsArticles.Remove(article);
        await _context.SaveChangesAsync();
    }

    public Task<int> PublishDueAsync(DateTime now, CancellationToken cancellationToken = default) =>
        _context.NewsArticles
            .Where(ArticleQueries.DueForPublication(now))
            .ExecuteUpdateAsync(s => s
                .SetProperty(a => a.Status, ArticleStatus.Published)
                .SetProperty(a => a.UpdatedAt, now), cancellationToken);

    private static IQueryable<Article> ApplySearch(IQueryable<Article> query, string? search)
    {
        var pattern = NewsRules.BuildContainsPattern(search);
        if (pattern == null)
            return query;
        return query.Where(a =>
            EF.Functions.ILike(a.Title, pattern, NewsRepositoryHelpers.LIKE_ESCAPE) ||
            (a.Summary != null && EF.Functions.ILike(a.Summary, pattern, NewsRepositoryHelpers.LIKE_ESCAPE)));
    }

    private async Task<(List<Article> Items, int Total)> PageAsync(IQueryable<Article> query, ArticleFilter filter)
    {
        var total = await query.CountAsync();
        var items = await query
            .Skip((filter.Page - 1) * filter.PageSize)
            .Take(filter.PageSize)
            .Include(a => a.Category)
            .Include(a => a.Author)
            .Include(a => a.ArticleTags).ThenInclude(at => at.Tag)
            .AsSplitQuery()
            .ToListAsync();
        return (items, total);
    }
}
