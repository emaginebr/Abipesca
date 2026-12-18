namespace Abipesca.Domain.News;

/// <summary>Pure rules of the news module (no I/O) shared by services and repositories.</summary>
public static class NewsRules
{
    public const int SEARCH_MIN_LENGTH = 2;
    public const int SEARCH_MAX_LENGTH = 100;
    public const int SUMMARY_DERIVED_LENGTH = 300;
    public const int SUMMARY_MAX_LENGTH = 400;

    /// <summary>
    /// Trims, drops empty entries and deduplicates ignoring case/accents (by slug), keeping the first title.
    /// The caller validates the 10-tag limit.
    /// </summary>
    public static List<(string Title, string Slug)> NormalizeTags(IEnumerable<string>? titles)
    {
        var result = new List<(string, string)>();
        var seen = new HashSet<string>(StringComparer.Ordinal);
        foreach (var raw in titles ?? Enumerable.Empty<string>())
        {
            var title = string.Join(' ', (raw ?? string.Empty).Split(' ', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries));
            var slug = SlugGenerator.Normalize(title, SlugGenerator.TAG_MAX_LENGTH);
            if (slug.Length == 0 || !seen.Add(slug))
                continue;
            result.Add((title, slug));
        }
        return result;
    }

    /// <summary>Lowercased distinct role slugs, empty entries removed.</summary>
    public static List<string> NormalizeRoles(IEnumerable<string>? roles) =>
        (roles ?? Enumerable.Empty<string>())
            .Select(r => (r ?? string.Empty).Trim().ToLowerInvariant())
            .Where(r => r.Length > 0)
            .Distinct()
            .ToList();

    /// <summary>Clamps page ≥ 1 and pageSize to 1..50.</summary>
    public static (int Page, int PageSize) ClampPaging(int page, int pageSize) =>
        (Math.Max(1, page), Math.Clamp(pageSize, 1, DTO.News.NewsSettings.MAX_PAGE_SIZE));

    /// <summary>Escapes \, % and _ for a LIKE/ILIKE pattern using "\" as escape character.</summary>
    public static string EscapeLike(string value) =>
        value.Replace("\\", "\\\\").Replace("%", "\\%").Replace("_", "\\_");

    /// <summary>"%term%" with the term escaped; null when the term is empty.</summary>
    public static string? BuildContainsPattern(string? term)
    {
        var trimmed = term?.Trim();
        return string.IsNullOrEmpty(trimmed) ? null : "%" + EscapeLike(trimmed) + "%";
    }

    /// <summary>Plain text cut at <paramref name="max"/> characters on a word boundary when possible.</summary>
    public static string Truncate(string text, int max)
    {
        var normalized = string.Join(' ', text.Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries));
        if (normalized.Length <= max)
            return normalized;
        var cut = normalized[..max];
        var lastSpace = cut.LastIndexOf(' ');
        return (lastSpace > max / 2 ? cut[..lastSpace] : cut).TrimEnd();
    }

    /// <summary>The category and all its descendants (parent map: id → parentId).</summary>
    public static HashSet<long> WithDescendants(long categoryId, IReadOnlyDictionary<long, long?> parents)
    {
        var result = new HashSet<long> { categoryId };
        var changed = true;
        while (changed)
        {
            changed = false;
            foreach (var (id, parentId) in parents)
                if (parentId.HasValue && result.Contains(parentId.Value) && result.Add(id))
                    changed = true;
        }
        return result;
    }

    /// <summary>
    /// True when moving <paramref name="categoryId"/> under <paramref name="newParentId"/> creates a cycle:
    /// walks up the ancestors of the new parent and looks for the category itself (any depth).
    /// </summary>
    public static bool CreatesCycle(long categoryId, long? newParentId, IReadOnlyDictionary<long, long?> parents)
    {
        var visited = new HashSet<long>();
        var current = newParentId;
        while (current.HasValue)
        {
            if (current.Value == categoryId)
                return true;
            if (!visited.Add(current.Value))
                return true; // pre-existing loop: refuse
            current = parents.TryGetValue(current.Value, out var parent) ? parent : null;
        }
        return false;
    }

    /// <summary>Depth of a node (root = 1).</summary>
    public static int DepthOf(long? categoryId, IReadOnlyDictionary<long, long?> parents)
    {
        var depth = 0;
        var current = categoryId;
        var visited = new HashSet<long>();
        while (current.HasValue && visited.Add(current.Value))
        {
            depth++;
            current = parents.TryGetValue(current.Value, out var parent) ? parent : null;
        }
        return depth;
    }

    /// <summary>Height of the subtree rooted at the category (leaf = 1).</summary>
    public static int SubtreeHeight(long categoryId, IReadOnlyDictionary<long, long?> parents)
    {
        var children = parents.Where(p => p.Value == categoryId).Select(p => p.Key).ToList();
        return 1 + (children.Count == 0 ? 0 : children.Max(c => SubtreeHeight(c, parents)));
    }

    /// <summary>Ids of the links of the source tag that do not exist in the target (moved on merge).</summary>
    public static List<long> ArticlesToMoveOnMerge(IEnumerable<long> sourceArticleIds, IEnumerable<long> targetArticleIds)
    {
        var target = new HashSet<long>(targetArticleIds);
        return sourceArticleIds.Distinct().Where(id => !target.Contains(id)).ToList();
    }
}
