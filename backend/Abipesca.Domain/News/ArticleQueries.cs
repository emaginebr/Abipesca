using System.Linq.Expressions;
using Abipesca.DTO.News;

namespace Abipesca.Domain.News;

/// <summary>
/// Pure LINQ rules over articles (translated by EF Core and testable on in-memory lists).
/// <see cref="VisibleTo"/> is THE single visibility rule: every public query must go through it.
/// </summary>
public static class ArticleQueries
{
    /// <summary>
    /// Published, already due, and either public (no roles) or restricted to a role the reader has.
    /// Anonymous reader → <paramref name="roles"/> null → only articles without roles.
    /// </summary>
    public static IQueryable<Article> VisibleTo(this IQueryable<Article> query, IReadOnlyCollection<string>? roles, DateTime now)
    {
        var readerRoles = (roles ?? Array.Empty<string>()).ToList();
        var hasRoles = readerRoles.Count > 0;
        return query
            .Where(a => a.Status == ArticleStatus.Published && a.PublishedAt != null && a.PublishedAt <= now)
            .Where(a => !a.Roles.Any() || (hasRoles && a.Roles.Any(r => readerRoles.Contains(r.RoleSlug))));
    }

    /// <summary>
    /// In-memory twin of <see cref="VisibleTo"/> for an already loaded article (roles must be loaded).
    /// Keep both in sync: same published/due/role rule.
    /// </summary>
    public static bool IsVisibleTo(this Article? article, IReadOnlyCollection<string>? roles, DateTime now)
    {
        if (article == null || article.Status != ArticleStatus.Published || article.PublishedAt == null || article.PublishedAt > now)
            return false;
        if (article.Roles.Count == 0)
            return true;
        var readerRoles = roles ?? Array.Empty<string>();
        return readerRoles.Count > 0 && article.Roles.Any(r => readerRoles.Contains(r.RoleSlug));
    }

    /// <summary>Published and already due (no role check).</summary>
    public static bool IsPublishedAndDue(this Article? article, DateTime now) =>
        article != null && article.Status == ArticleStatus.Published && article.PublishedAt != null && article.PublishedAt <= now;

    /// <summary>Scheduled articles whose publication date has arrived (used by the scheduler).</summary>
    public static Expression<Func<Article, bool>> DueForPublication(DateTime now) =>
        a => a.Status == ArticleStatus.Scheduled && a.PublishedAt != null && a.PublishedAt <= now;

    /// <summary>Status, category (already expanded with descendants), tag slug and author filters. Search is applied by the repository (ILIKE).</summary>
    public static IQueryable<Article> ApplyFilter(this IQueryable<Article> query, ArticleFilter filter)
    {
        if (filter.Status.HasValue)
        {
            var status = (ArticleStatus)filter.Status.Value;
            query = query.Where(a => a.Status == status);
        }
        if (filter.CategoryIds != null)
        {
            var ids = filter.CategoryIds.ToList();
            query = query.Where(a => ids.Contains(a.CategoryId));
        }
        if (!string.IsNullOrWhiteSpace(filter.TagSlug))
        {
            var tag = filter.TagSlug;
            query = query.Where(a => a.ArticleTags.Any(at => at.Tag!.Slug == tag));
        }
        if (filter.AuthorId.HasValue)
        {
            var authorId = filter.AuthorId.Value;
            query = query.Where(a => a.AuthorId == authorId);
        }
        return query;
    }

    /// <summary>Public order: newest publication first; admin order: last update first.</summary>
    public static IQueryable<Article> OrderForPublic(this IQueryable<Article> query) =>
        query.OrderByDescending(a => a.PublishedAt).ThenByDescending(a => a.ArticleId);

    public static IQueryable<Article> OrderForAdmin(this IQueryable<Article> query) =>
        query.OrderByDescending(a => a.UpdatedAt).ThenByDescending(a => a.ArticleId);
}
