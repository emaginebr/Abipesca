using Abipesca.DTO.Common;
using Abipesca.DTO.Users;

namespace Abipesca.Domain.Interfaces;

public interface IUserService
{
    Task<PagedResult<UserInfo>> SearchAsync(string? search, int page, int pageSize);
    Task<UserInfo> GetByIdAsync(long userId);
    Task<UserInfo> CreateAsync(UserCreateInfo info);
    Task<UserInfo> UpdateAsync(long currentUserId, long userId, UserUpdateInfo info);
}
