namespace Abipesca.Domain.Models;

public class User
{
    public long UserId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    /// <summary>PBKDF2 (current) or BCrypt "$2..." (legacy NAuth, rehashed on first login). Null = no password.</summary>
    public string? PasswordHash { get; set; }
    public bool IsAdmin { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public List<UserRole> UserRoles { get; set; } = new();

    public IEnumerable<string> RoleSlugs =>
        UserRoles.Where(ur => ur.Role != null).Select(ur => ur.Role!.Slug).OrderBy(s => s);

    public static string NormalizeEmail(string? email) => (email ?? string.Empty).Trim().ToLowerInvariant();

    public void SetRoles(IEnumerable<Role> roles)
    {
        var target = roles.ToList();
        UserRoles.RemoveAll(ur => target.All(r => r.RoleId != ur.RoleId));
        foreach (var role in target.Where(r => UserRoles.All(ur => ur.RoleId != r.RoleId)))
            UserRoles.Add(new UserRole { UserId = UserId, RoleId = role.RoleId, Role = role });
    }
}
