using System.Text.Json.Serialization;

namespace Abipesca.DTO.News;

public class TagInfo
{
    [JsonPropertyName("tagId")] public long TagId { get; set; }
    [JsonPropertyName("slug")] public string Slug { get; set; } = string.Empty;
    [JsonPropertyName("title")] public string Title { get; set; } = string.Empty;
    [JsonPropertyName("articleCount")] public int ArticleCount { get; set; }
}

public class TagInsertInfo
{
    [JsonPropertyName("title")] public string Title { get; set; } = string.Empty;
}

public class TagUpdateInfo : TagInsertInfo
{
}

public class TagQuery
{
    public string? Q { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = NewsSettings.DEFAULT_PAGE_SIZE;
}
