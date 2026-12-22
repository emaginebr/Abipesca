using System.Globalization;
using System.Text;

namespace Abipesca.Domain.News;

/// <summary>Local slug generation (no external service): ASCII kebab-case + numeric suffix for uniqueness.</summary>
public static class SlugGenerator
{
    public const int ARTICLE_MAX_LENGTH = 220;
    public const int CATEGORY_MAX_LENGTH = 140;
    public const int TAG_MAX_LENGTH = 80;

    /// <summary>Literal segments of /news/... routes: an article with one of these slugs would be unreachable.</summary>
    public static readonly IReadOnlySet<string> RESERVED_ARTICLE_SLUGS =
        new HashSet<string>(StringComparer.Ordinal) { "articles", "categories", "tags", "images", "alerts" };

    /// <summary>Lowercase, no accents, anything outside [a-z0-9] becomes "-", collapsed and trimmed, cut at maxLength.</summary>
    public static string Normalize(string? text, int maxLength)
    {
        if (string.IsNullOrWhiteSpace(text))
            return string.Empty;

        var decomposed = text.Trim().ToLowerInvariant().Normalize(NormalizationForm.FormD);
        var builder = new StringBuilder(decomposed.Length);
        var lastWasHyphen = false;
        foreach (var c in decomposed)
        {
            if (CharUnicodeInfo.GetUnicodeCategory(c) == UnicodeCategory.NonSpacingMark)
                continue;
            if (c is >= 'a' and <= 'z' or >= '0' and <= '9')
            {
                builder.Append(c);
                lastWasHyphen = false;
            }
            else if (!lastWasHyphen && builder.Length > 0)
            {
                builder.Append('-');
                lastWasHyphen = true;
            }
        }

        var slug = builder.ToString().Trim('-');
        if (slug.Length > maxLength)
            slug = slug[..maxLength].Trim('-');
        return slug;
    }

    /// <summary>
    /// Returns <paramref name="baseSlug"/> when free, otherwise the next "-2", "-3"... not in
    /// <paramref name="existing"/> (the slugs equal to base or starting with "base-", loaded in one query).
    /// The result never exceeds <paramref name="maxLength"/>.
    /// </summary>
    public static string NextAvailable(string baseSlug, IEnumerable<string> existing, int maxLength,
        IReadOnlySet<string>? reserved = null)
    {
        var taken = new HashSet<string>(existing, StringComparer.Ordinal);
        if (reserved != null)
            taken.UnionWith(reserved);
        if (!taken.Contains(baseSlug))
            return baseSlug;

        for (var n = 2; ; n++)
        {
            var suffix = "-" + n.ToString(CultureInfo.InvariantCulture);
            var head = baseSlug.Length + suffix.Length > maxLength
                ? baseSlug[..(maxLength - suffix.Length)].TrimEnd('-')
                : baseSlug;
            var candidate = head + suffix;
            if (!taken.Contains(candidate))
                return candidate;
        }
    }
}
