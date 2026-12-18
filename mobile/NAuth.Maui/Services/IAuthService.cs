using NAuth.Maui.Models;

namespace NAuth.Maui.Services
{
    public interface IAuthService
    {
        Task<UserInfo> LoginAsync(string email, string password);
        Task LogoutAsync();
        Task<bool> IsAuthenticatedAsync();
        Task<string?> GetTokenAsync();
        Task SaveSessionAsync(AuthResult result);
        Task SaveCurrentUserAsync(UserInfo user);
        Task<UserInfo?> GetCurrentUserAsync();
    }
}
