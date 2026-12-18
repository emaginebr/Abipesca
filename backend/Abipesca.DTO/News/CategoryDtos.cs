using System.Text.Json.Serialization;

namespace Abipesca.DTO.News;

public class CategoryInfo
{
    [JsonPropertyName("categoryId")] public long CategoryId { get; set; }
    [JsonPropertyName("parentId")] public long? ParentId { get; set; }
    [JsonPropertyName("slug")] public string Slug { get; set; } = string.Empty;
    [JsonPropertyName("title")] public string Title { get; set; } = string.Empty;
    [JsonPropertyName("sortOrder")] public int SortOrder { get; set; }
    [JsonPropertyName("articleCount")] public int ArticleCount { get; set; }
}

public class CategoryInsertInfo
{
    [JsonPropertyName("title")] public string Title { get; set; } = string.Empty;
    [JsonPropertyName("parentId")] public long? ParentId { get; set; }
    [JsonPropertyName("sortOrder")] public int? SortOrder { get; set; }
}

public class CategoryUpdateInfo : CategoryInsertInfo
{
    /// <summary>Filled by the service from the route (used to reject parentId == own id).</summary>
    [JsonIgnore] public long CategoryId { get; set; }
}
