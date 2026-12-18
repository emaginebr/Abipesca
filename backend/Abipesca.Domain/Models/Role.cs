namespace Abipesca.Domain.Models;

public class Role
{
    public long RoleId { get; set; }
    public string Slug { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public List<UserRole> UserRoles { get; set; } = new();

    public static string NormalizeSlug(string? slug) => (slug ?? string.Empty).Trim().ToLowerInvariant();
}
