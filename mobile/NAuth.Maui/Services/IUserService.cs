using NAuth.Maui.Models;

namespace NAuth.Maui.Services
{
    public interface IUserService
    {
        Task<AuthResult> RegisterAsync(string name, string email, string password);
        Task<UserInfo> GetProfileAsync();
        Task<UserInfo> UpdateProfileAsync(string name);
        Task ChangePasswordAsync(string currentPassword, string newPassword);
        Task SendPasswordRecoveryAsync(string email);
        Task ResetPasswordAsync(string resetToken, string newPassword);
    }
}
