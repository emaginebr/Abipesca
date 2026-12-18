using System.Text.Json;
using NAuth.Maui.Models;

namespace NAuth.Maui.Services
{
    /// <summary>
    /// Sessão do usuário: login na Abipesca API e persistência de token + usuário no SecureStorage.
    /// </summary>
    public class AuthService : IAuthService
    {
        private const string TokenKey = "auth_token";
        private const string TokenExpiresKey = "auth_token_expires_at";
        private const string UserKey = "current_user";

        private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

        private readonly AbipescaAuthClient _authClient;

        public AuthService(AbipescaAuthClient authClient)
        {
            _authClient = authClient;
        }

        public async Task<UserInfo> LoginAsync(string email, string password)
        {
            var result = await _authClient.LoginAsync(email, password);
            await SaveSessionAsync(result);
            return result.User;
        }

        public Task LogoutAsync()
        {
            SecureStorage.Default.Remove(TokenKey);
            SecureStorage.Default.Remove(TokenExpiresKey);
            SecureStorage.Default.Remove(UserKey);
            return Task.CompletedTask;
        }

        public async Task<bool> IsAuthenticatedAsync()
        {
            var token = await GetTokenAsync();
            if (string.IsNullOrEmpty(token))
                return false;

            var expiresAt = await SecureStorage.Default.GetAsync(TokenExpiresKey);
            if (DateTime.TryParse(expiresAt, null, System.Globalization.DateTimeStyles.RoundtripKind, out var expires)
                && expires.ToUniversalTime() <= DateTime.UtcNow)
            {
                await LogoutAsync();
                return false;
            }

            return true;
        }

        public async Task<string?> GetTokenAsync()
        {
            try
            {
                return await SecureStorage.Default.GetAsync(TokenKey);
            }
            catch
            {
                return null;
            }
        }

        public async Task SaveSessionAsync(AuthResult result)
        {
            if (string.IsNullOrEmpty(result.Token))
                throw new AbipescaApiException("Resposta de autenticação sem token.");

            await SecureStorage.Default.SetAsync(TokenKey, result.Token);
            await SecureStorage.Default.SetAsync(TokenExpiresKey, result.ExpiresAt.ToString("O"));
            await SaveCurrentUserAsync(result.User);
        }

        public async Task SaveCurrentUserAsync(UserInfo user)
        {
            await SecureStorage.Default.SetAsync(UserKey, JsonSerializer.Serialize(user, JsonOptions));
        }

        public async Task<UserInfo?> GetCurrentUserAsync()
        {
            try
            {
                var userJson = await SecureStorage.Default.GetAsync(UserKey);
                if (string.IsNullOrEmpty(userJson))
                    return null;

                return JsonSerializer.Deserialize<UserInfo>(userJson, JsonOptions);
            }
            catch
            {
                return null;
            }
        }
    }
}
