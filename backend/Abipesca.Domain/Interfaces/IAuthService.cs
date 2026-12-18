using Abipesca.DTO.Auth;
using Abipesca.DTO.Users;

namespace Abipesca.Domain.Interfaces;

public interface IAuthService
{
    Task<AuthResult> RegisterAsync(RegisterInfo info);
    Task<AuthResult> LoginAsync(LoginInfo info);
    Task<UserInfo> GetMeAsync(long userId);
    Task<UserInfo> UpdateMeAsync(long userId, UpdateMeInfo info);
    Task ChangePasswordAsync(long userId, ChangePasswordInfo info);
    /// <summary>Always completes the same way, whether the e-mail exists or not.</summary>
    Task ForgotPasswordAsync(ForgotPasswordInfo info, CancellationToken cancellationToken = default);
    Task ResetPasswordAsync(ResetPasswordInfo info);
}
