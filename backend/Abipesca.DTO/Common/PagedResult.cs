using System.Text.Json.Serialization;

namespace Abipesca.DTO.Common;

public class PagedResult<T>
{
    [JsonPropertyName("items")]
    public List<T> Items { get; set; } = new();

    [JsonPropertyName("page")]
    public int Page { get; set; }

    [JsonPropertyName("pageSize")]
    public int PageSize { get; set; }

    [JsonPropertyName("total")]
    public int Total { get; set; }

    /// <summary>Same as <see cref="Total"/> (news contract name).</summary>
    [JsonPropertyName("totalCount")]
    public int TotalCount => Total;

    [JsonPropertyName("totalPages")]
    public int TotalPages => PageSize > 0 ? (int)Math.Ceiling(Total / (double)PageSize) : 0;

    [JsonPropertyName("hasPrevious")]
    public bool HasPrevious => Page > 1;

    [JsonPropertyName("hasNext")]
    public bool HasNext => Page < TotalPages;
}
