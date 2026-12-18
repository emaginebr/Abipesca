using NAuth.Maui.Services;
using System.Net;
using System.Net.Http.Headers;

namespace Abipesca.Main.Handlers
{
    /// <summary>
    /// Adiciona "Authorization: Bearer {token}" (token da Abipesca API salvo no SecureStorage)
    /// às chamadas das APIs. Ao receber 401, limpa a sessão e volta para o login.
    /// </summary>
    public class AuthenticationHandler : DelegatingHandler
    {
        private readonly IAuthService _authService;

        public AuthenticationHandler(IAuthService authService)
        {
            _authService = authService;
        }

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            var token = await _authService.GetTokenAsync();

            if (!string.IsNullOrEmpty(token))
            {
                request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
            }

            var response = await base.SendAsync(request, cancellationToken);

            if (response.StatusCode == HttpStatusCode.Unauthorized && !string.IsNullOrEmpty(token))
            {
                await _authService.LogoutAsync();
                MainThread.BeginInvokeOnMainThread(async () =>
                {
                    try
                    {
                        if (Shell.Current is null)
                            return;
                        Shell.Current.FlyoutBehavior = FlyoutBehavior.Disabled;
                        await Shell.Current.GoToAsync("//LoginPage");
                    }
                    catch (Exception ex)
                    {
                        System.Diagnostics.Debug.WriteLine($"Error redirecting to login: {ex.Message}");
                    }
                });
            }

            return response;
        }
    }
}
