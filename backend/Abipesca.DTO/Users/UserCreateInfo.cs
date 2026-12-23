using System.Text.Json.Serialization;

namespace Abipesca.DTO.Users;

/// <summary>Admin creation of a user (POST /users). The admin sets the initial password.</summary>
public class UserCreateInfo
{
    [JsonPropertyName("name")]
    public string Name { get; set; } = string.Empty;

    [JsonPropertyName("email")]
    public string Email { get; set; } = string.Empty;

    [JsonPropertyName("password")]
    public string Password { get; set; } = string.Empty;

    [JsonPropertyName("isAdmin")]
    public bool IsAdmin { get; set; }

    [JsonPropertyName("isActive")]
    public bool IsActive { get; set; } = true;

    /// <summary>Role slugs.</summary>
    [JsonPropertyName("roles")]
    public List<string> Roles { get; set; } = new();
}
