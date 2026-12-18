using System.Text.Json.Serialization;

namespace Abipesca.DTO.News;

/// <summary>Uploaded image: <see cref="Key"/> goes to coverImageKey; <see cref="Url"/> goes into the content.</summary>
public class NewsImageResult
{
    [JsonPropertyName("key")] public string Key { get; set; } = string.Empty;
    [JsonPropertyName("url")] public string Url { get; set; } = string.Empty;
}
