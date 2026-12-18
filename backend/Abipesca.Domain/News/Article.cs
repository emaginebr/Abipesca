using Abipesca.Domain.Exceptions;
using Abipesca.Domain.Models;

namespace Abipesca.Domain.News;

public class Article
{
    /// <summary>Tolerance for client/server clock differences when publishing/scheduling.</summary>
    public static readonly TimeSpan SCHEDULE_TOLERANCE = TimeSpan.FromMinutes(1);

    public long ArticleId { get; set; }
    public long CategoryId { get; set; }
    public long AuthorId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string? Summary { get; set; }
    /// <summary>Already sanitized (Html) or raw text (Markdown).</summary>
    public string Content { get; set; } = string.Empty;
    public ContentType ContentType { get; set; } = ContentType.Html;
    public ArticleStatus Status { get; set; } = ArticleStatus.Draft;
    /// <summary>S3 key (never the URL).</summary>
    public string? CoverImageKey { get; set; }
    public DateTime? PublishedAt { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }

    public Category? Category { get; set; }
    public User? Author { get; set; }
    public List<ArticleTag> ArticleTags { get; set; } = new();
    public List<ArticleRole> Roles { get; set; } = new();

    /// <summary>
    /// The slug freezes the first time the article is published. Unpublish/Restore keep published_at
    /// (history) while Unschedule clears it, so a Draft/Review with published_at was published before.
    /// </summary>
    public bool IsSlugLocked =>
        Status is ArticleStatus.Published or ArticleStatus.Archived ||
        (Status is ArticleStatus.Draft or ArticleStatus.Review && PublishedAt.HasValue);

    public bool CanBeDeleted => Status is ArticleStatus.Draft or ArticleStatus.Review;

    /// <summary>New articles always start as Draft, with the session author.</summary>
    public static Article CreateDraft(long authorId, DateTime now)
    {
        if (authorId <= 0)
            throw new UnauthorizedException();
        return new Article { AuthorId = authorId, Status = ArticleStatus.Draft, CreatedAt = now, UpdatedAt = now };
    }

    /// <summary>
    /// Empty date (or within the tolerance of now) → Published now; future date → Scheduled.
    /// Allowed from Draft, Review (approve) and Scheduled (reschedule/publish now).
    /// </summary>
    public void Publish(DateTime? publishedAt, DateTime now)
    {
        EnsureStatus("publicar", ArticleStatus.Draft, ArticleStatus.Review, ArticleStatus.Scheduled);
        if (publishedAt.HasValue)
        {
            var date = AsUtc(publishedAt.Value);
            if (date > now + SCHEDULE_TOLERANCE)
            {
                Schedule(date, now);
                return;
            }
            if (date < now - SCHEDULE_TOLERANCE)
                throw new ValidationException("A data de publicação não pode estar no passado.");
        }

        Status = ArticleStatus.Published;
        PublishedAt = now;
        UpdatedAt = now;
    }

    /// <summary>Requires a date at least 1 minute in the future.</summary>
    public void Schedule(DateTime publishedAt, DateTime now)
    {
        EnsureStatus("agendar", ArticleStatus.Draft, ArticleStatus.Review, ArticleStatus.Scheduled);
        var date = AsUtc(publishedAt);
        if (date <= now + SCHEDULE_TOLERANCE)
            throw new ValidationException("A data de agendamento deve estar no futuro (pelo menos 1 minuto).");
        Status = ArticleStatus.Scheduled;
        PublishedAt = date;
        UpdatedAt = now;
    }

    /// <summary>Published → Draft (keeps published_at) or Scheduled → Draft (unschedule, clears published_at).</summary>
    public void Unpublish(DateTime now)
    {
        EnsureStatus("despublicar", ArticleStatus.Published, ArticleStatus.Scheduled);
        if (Status == ArticleStatus.Scheduled)
            PublishedAt = null;
        Status = ArticleStatus.Draft;
        UpdatedAt = now;
    }

    public void Archive(DateTime now)
    {
        EnsureStatus("arquivar", ArticleStatus.Published);
        Status = ArticleStatus.Archived;
        UpdatedAt = now;
    }

    public void Restore(DateTime now)
    {
        EnsureStatus("restaurar", ArticleStatus.Archived);
        Status = ArticleStatus.Draft;
        UpdatedAt = now;
    }

    public void SubmitForReview(DateTime now)
    {
        EnsureStatus("enviar para revisão", ArticleStatus.Draft);
        Status = ArticleStatus.Review;
        UpdatedAt = now;
    }

    public void Reject(DateTime now)
    {
        EnsureStatus("rejeitar", ArticleStatus.Review);
        Status = ArticleStatus.Draft;
        UpdatedAt = now;
    }

    /// <summary>The editor may change the slug only while the article was never published.</summary>
    public void ChangeSlug(string slug)
    {
        if (string.Equals(Slug, slug, StringComparison.Ordinal))
            return;
        if (IsSlugLocked && !string.IsNullOrEmpty(Slug))
            throw new ValidationException("O slug não pode ser alterado depois da primeira publicação.");
        Slug = slug;
    }

    /// <summary>Replaces the tag links (keeps the ones already present).</summary>
    public void SetTags(IEnumerable<Tag> tags)
    {
        var target = tags.GroupBy(t => t.Slug).Select(g => g.First()).ToList();
        ArticleTags.RemoveAll(at => target.All(t => !SameTag(at, t)));
        foreach (var tag in target.Where(t => ArticleTags.All(at => !SameTag(at, t))))
            ArticleTags.Add(new ArticleTag { ArticleId = ArticleId, TagId = tag.TagId, Tag = tag });
    }

    /// <summary>Replaces the role restrictions. No roles = public.</summary>
    public void SetRoles(IEnumerable<string> roleSlugs)
    {
        var target = roleSlugs.Select(r => r.Trim().ToLowerInvariant()).Where(r => r.Length > 0).Distinct().ToList();
        Roles.RemoveAll(r => !target.Contains(r.RoleSlug));
        foreach (var slug in target.Where(s => Roles.All(r => r.RoleSlug != s)))
            Roles.Add(new ArticleRole { ArticleId = ArticleId, RoleSlug = slug });
    }

    private static bool SameTag(ArticleTag link, Tag tag) =>
        (tag.TagId > 0 && link.TagId == tag.TagId) || (link.Tag != null && ReferenceEquals(link.Tag, tag));

    private void EnsureStatus(string action, params ArticleStatus[] allowed)
    {
        if (!allowed.Contains(Status))
            throw new ValidationException($"Não é possível {action} um artigo com status {Status}.");
    }

    private static DateTime AsUtc(DateTime value) => value.Kind switch
    {
        DateTimeKind.Local => value.ToUniversalTime(),
        DateTimeKind.Unspecified => DateTime.SpecifyKind(value, DateTimeKind.Utc),
        _ => value
    };
}

public class ArticleTag
{
    public long ArticleId { get; set; }
    public long TagId { get; set; }
    public Article? Article { get; set; }
    public Tag? Tag { get; set; }
}

public class ArticleRole
{
    public long ArticleId { get; set; }
    public string RoleSlug { get; set; } = string.Empty;
    public Article? Article { get; set; }
}

public class Category
{
    public const int MAX_DEPTH = 3;

    public long CategoryId { get; set; }
    public long? ParentId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public int SortOrder { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public Category? Parent { get; set; }
}

public class Tag
{
    public const int MAX_PER_ARTICLE = 10;

    public long TagId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
}
