using Abipesca.DTO.Roles;

namespace Abipesca.Domain.Interfaces;

public interface IRoleService
{
    Task<List<RoleInfo>> ListAsync();
    Task<RoleInfo> InsertAsync(RoleInsertInfo info);
    Task<RoleInfo> UpdateAsync(long roleId, RoleInsertInfo info);
    Task DeleteAsync(long roleId);
}
