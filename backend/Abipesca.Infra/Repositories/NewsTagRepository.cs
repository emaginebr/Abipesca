using Abipesca.Domain.News;
using Abipesca.Infra.Context;
using Abipesca.Infra.Interfaces.Repositories;
using Microsoft.EntityFrameworkCore;

namespace Abipesca.Infra.Repositories;

public class NewsTagRepository : INewsTagRepository<Tag>
{
    public const string CONFLICT = "Já existe uma tag com este título.";

    private readonly AbipescaContext _context;

    public NewsTagRepository(AbipescaContext context)
    {
        _context = context;
    }

    public async Task<(List<(Tag Tag, int ArticleCount)> Items, int Total)> SearchAsync(string? search, int page, int pageSize)
    {
        var query = _context.NewsTags.AsNoTracking();
        var pattern = NewsRules.BuildContainsPattern(search);
        if (pattern != null)
            query = query.Where(t =>
                EF.Functions.ILike(t.Title, pattern, NewsRepositoryHelpers.LIKE_ESCAPE) ||
                EF.Functions.ILike(t.Slug, pattern, NewsRepositoryHelpers.LIKE_ESCAPE));

        var total = await query.CountAsync();
        var rows = await query
            .OrderBy(t => t.Title).ThenBy(t => t.TagId)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(t => new { Tag = t, Count = _context.NewsArticleTags.Count(at => at.TagId == t.TagId) })
            .ToListAsync();
        return (rows.Select(r => (r.Tag, r.Count)).ToList(), total);
    }

    public Task<Tag?> GetByIdAsync(long tagId) =>
        _context.NewsTags.FirstOrDefaultAsync(t => t.TagId == tagId);

    public Task<Tag?> GetBySlugAsync(string slug) =>
        _context.NewsTags.AsNoTracking().FirstOrDefaultAsync(t => t.Slug == slug);

    public Task<List<Tag>> ListBySlugsAsync(IEnumerable<string> slugs)
    {
        var list = slugs.Distinct().ToList();
        return _context.NewsTags.Where(t => list.Contains(t.Slug)).ToListAsync();
    }

    public async Task InsertRangeAsync(IEnumerable<Tag> tags)
    {
        var list = tags.ToList();
        if (list.Count == 0)
            return;
        _context.NewsTags.AddRange(list);
        await _context.SaveWithConflictAsync(CONFLICT);
    }

    public async Task<Tag> InsertAsync(Tag tag)
    {
        _context.NewsTags.Add(tag);
        await _context.SaveWithConflictAsync(CONFLICT);
        return tag;
    }

    public async Task<Tag> UpdateAsync(Tag tag)
    {
        await _context.SaveWithConflictAsync(CONFLICT);
        return tag;
    }

    public async Task DeleteAsync(Tag tag)
    {
        _context.NewsTags.Remove(tag);
        await _context.SaveChangesAsync();
    }

    public Task<int> CountArticlesAsync(long tagId) =>
        _context.NewsArticleTags.CountAsync(at => at.TagId == tagId);

    public async Task MergeAsync(long sourceTagId, long targetTagId)
    {
        await using var transaction = await _context.Database.BeginTransactionAsync();

        var sourceArticles = await _context.NewsArticleTags.Where(at => at.TagId == sourceTagId).Select(at => at.ArticleId).ToListAsync();
        var targetArticles = await _context.NewsArticleTags.Where(at => at.TagId == targetTagId).Select(at => at.ArticleId).ToListAsync();
        var toMove = NewsRules.ArticlesToMoveOnMerge(sourceArticles, targetArticles);

        foreach (var articleId in toMove)
            _context.NewsArticleTags.Add(new ArticleTag { ArticleId = articleId, TagId = targetTagId });
        await _context.SaveChangesAsync();

        // source links (moved or duplicated) go away with the source tag (cascade)
        await _context.NewsArticleTags.Where(at => at.TagId == sourceTagId).ExecuteDeleteAsync();
        await _context.NewsTags.Where(t => t.TagId == sourceTagId).ExecuteDeleteAsync();

        await transaction.CommitAsync();
        _context.ChangeTracker.Clear();
    }

    public async Task<List<(Tag Tag, int ArticleCount)>> ListPopularVisibleAsync(IReadOnlyCollection<string>? roles, DateTime now, int take)
    {
        var visibleIds = _context.NewsArticles.AsNoTracking().VisibleTo(roles, now).Select(a => a.ArticleId);
        var counts = await _context.NewsArticleTags.AsNoTracking()
            .Where(at => visibleIds.Contains(at.ArticleId))
            .GroupBy(at => at.TagId)
            .Select(g => new { TagId = g.Key, Count = g.Count() })
            .OrderByDescending(x => x.Count).ThenBy(x => x.TagId)
            .Take(take)
            .ToListAsync();

        var ids = counts.Select(c => c.TagId).ToList();
        var tags = await _context.NewsTags.AsNoTracking().Where(t => ids.Contains(t.TagId)).ToDictionaryAsync(t => t.TagId);
        return counts.Where(c => tags.ContainsKey(c.TagId)).Select(c => (tags[c.TagId], c.Count)).ToList();
    }
}
