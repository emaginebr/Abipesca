namespace Abipesca.Domain.News;

/// <summary>Same numbers in the database, DTO, validation and frontend. 0 is never valid.</summary>
public enum ArticleStatus
{
    Draft = 1,
    Review = 2,
    Scheduled = 3,
    Published = 4,
    Archived = 5
}

public enum ContentType
{
    Html = 1,
    Markdown = 2
}

public static class NewsRoles
{
    /// <summary>Role slug (app_roles.slug) allowed to write news, besides administrators.</summary>
    public const string EDITOR = "editor";
}
