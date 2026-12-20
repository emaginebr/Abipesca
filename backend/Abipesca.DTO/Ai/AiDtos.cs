using System.Text.Json.Serialization;
using Abipesca.DTO.News;

namespace Abipesca.DTO.Ai;

public class AiStatusInfo
{
    [JsonPropertyName("textEnabled")] public bool TextEnabled { get; set; }
    [JsonPropertyName("imageEnabled")] public bool ImageEnabled { get; set; }
    [JsonPropertyName("textRemaining")] public int TextRemaining { get; set; }
    [JsonPropertyName("imageRemaining")] public int ImageRemaining { get; set; }
}

public class AiArticleRequest
{
    [JsonPropertyName("prompt")] public string Prompt { get; set; } = string.Empty;
    [JsonPropertyName("withCover")] public bool WithCover { get; set; }
}

public class AiArticleResult
{
    [JsonPropertyName("article")] public ArticleInfo Article { get; set; } = new();
    [JsonPropertyName("warnings")] public List<string> Warnings { get; set; } = new();
}

public class AiImageRequest
{
    [JsonPropertyName("prompt")] public string Prompt { get; set; } = string.Empty;
    /// <summary>"cover" or "content" (same values as POST /news/images).</summary>
    [JsonPropertyName("usage")] public string Usage { get; set; } = string.Empty;
}

public class AiReviewRequest
{
    [JsonPropertyName("instructions")] public string? Instructions { get; set; }
}

/// <summary>Review proposal: never persisted; the editor accepts it into the form and saves normally.</summary>
public class AiReviewResult
{
    [JsonPropertyName("title")] public string Title { get; set; } = string.Empty;
    [JsonPropertyName("summary")] public string Summary { get; set; } = string.Empty;
    [JsonPropertyName("content")] public string Content { get; set; } = string.Empty;
}

/// <summary>JSON the model is asked to return for a generated article (untrusted input).</summary>
public class AiArticleDraft
{
    [JsonPropertyName("title")] public string? Title { get; set; }
    [JsonPropertyName("summary")] public string? Summary { get; set; }
    [JsonPropertyName("content")] public string? Content { get; set; }
    [JsonPropertyName("categoryId")] public long? CategoryId { get; set; }
    [JsonPropertyName("tags")] public List<string>? Tags { get; set; }
}

/// <summary>Image produced by the provider, already downloaded.</summary>
public class AiImageData
{
    public byte[] Bytes { get; set; } = Array.Empty<byte>();
    public string ContentType { get; set; } = "image/png";
}
