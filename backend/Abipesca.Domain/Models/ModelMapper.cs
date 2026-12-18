using Abipesca.DTO.Roles;
using Abipesca.DTO.Users;

namespace Abipesca.Domain.Models;

public static class ModelMapper
{
    public static UserInfo ToInfo(this User user) => new()
    {
        UserId = user.UserId,
        Name = user.Name,
        Email = user.Email,
        IsAdmin = user.IsAdmin,
        IsActive = user.IsActive,
        Roles = user.RoleSlugs.ToList(),
        CreatedAt = DateTime.SpecifyKind(user.CreatedAt, DateTimeKind.Utc),
        UpdatedAt = DateTime.SpecifyKind(user.UpdatedAt, DateTimeKind.Utc)
    };

    public static RoleInfo ToInfo(this Role role) => new()
    {
        RoleId = role.RoleId,
        Slug = role.Slug,
        Name = role.Name
    };
}
