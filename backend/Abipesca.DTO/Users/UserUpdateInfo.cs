using System.Text.Json.Serialization;

namespace Abipesca.DTO.Users;

/// <summary>Admin update of a user (PUT /users/{id}).</summary>
public class UserUpdateInfo
{
    [JsonPropertyName("name")]
    public string Name { get; set; } = string.Empty;

    [JsonPropertyName("email")]
    public string Email { get; set; } = string.Empty;

    [JsonPropertyName("isAdmin")]
    public bool IsAdmin { get; set; }

    [JsonPropertyName("isActive")]
    public bool IsActive { get; set; }

    /// <summary>Role slugs.</summary>
    [JsonPropertyName("roles")]
    public List<string> Roles { get; set; } = new();
}
