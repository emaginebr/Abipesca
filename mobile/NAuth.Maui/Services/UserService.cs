using NAuth.Maui.Models;

namespace NAuth.Maui.Services
{
    public class UserService : IUserService
    {
        private readonly AbipescaAuthClient _authClient;
        private readonly IAuthService _authService;

        public UserService(AbipescaAuthClient authClient, IAuthService authService)
        {
            _authClient = authClient;
            _authService = authService;
        }

        public Task<AuthResult> RegisterAsync(string name, string email, string password)
        {
            return _authClient.RegisterAsync(name, email, password);
        }

        public Task<UserInfo> GetProfileAsync()
        {
            return WithTokenAsync(async token =>
            {
                var user = await _authClient.GetMeAsync(token);
                await _authService.SaveCurrentUserAsync(user);
                return user;
            });
        }

        public Task<UserInfo> UpdateProfileAsync(string name)
        {
            return WithTokenAsync(async token =>
            {
                var user = await _authClient.UpdateMeAsync(name, token);
                await _authService.SaveCurrentUserAsync(user);
                return user;
            });
        }

        public Task ChangePasswordAsync(string currentPassword, string newPassword)
        {
            return WithTokenAsync(async token =>
            {
                await _authClient.ChangePasswordAsync(currentPassword, newPassword, token);
                return true;
            });
        }

        public Task SendPasswordRecoveryAsync(string email)
        {
            return _authClient.ForgotPasswordAsync(email);
        }

        public Task ResetPasswordAsync(string resetToken, string newPassword)
        {
            return _authClient.ResetPasswordAsync(resetToken, newPassword);
        }

        /// <summary>
        /// Executa uma chamada autenticada; em 401 limpa a sessão (o usuário volta ao login).
        /// </summary>
        private async Task<T> WithTokenAsync<T>(Func<string, Task<T>> call)
        {
            var token = await _authService.GetTokenAsync();
            if (string.IsNullOrEmpty(token))
                throw new AbipescaApiException("Sua sessão expirou. Faça login novamente.", System.Net.HttpStatusCode.Unauthorized)
                {
                    SessionExpired = true
                };

            try
            {
                return await call(token);
            }
            catch (AbipescaApiException ex) when (ex.IsUnauthorized)
            {
                await _authService.LogoutAsync();
                throw new AbipescaApiException(ex.Message, ex.StatusCode, ex) { SessionExpired = true };
            }
        }
    }
}
