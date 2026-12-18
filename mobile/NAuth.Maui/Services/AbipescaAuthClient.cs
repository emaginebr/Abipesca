using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using NAuth.Maui.Models;

namespace NAuth.Maui.Services
{
    /// <summary>
    /// Cliente HTTP da autenticação própria da Abipesca API (base: &lt;host&gt;/api/abipesca/).
    /// Substitui o UserClient do pacote legado NAuth.
    /// </summary>
    public class AbipescaAuthClient
    {
        private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

        private readonly HttpClient _httpClient;

        public AbipescaAuthClient(HttpClient httpClient)
        {
            _httpClient = httpClient;
        }

        public Task<AuthResult> LoginAsync(string email, string password, CancellationToken ct = default) =>
            SendAsync<AuthResult>(HttpMethod.Post, "auth/login",
                new LoginRequest { Email = email, Password = password }, null, ct,
                unauthorizedMessage: "Email ou senha inválidos.");

        public Task<AuthResult> RegisterAsync(string name, string email, string password, CancellationToken ct = default) =>
            SendAsync<AuthResult>(HttpMethod.Post, "auth/register",
                new RegisterRequest { Name = name, Email = email, Password = password }, null, ct);

        public Task<UserInfo> GetMeAsync(string token, CancellationToken ct = default) =>
            SendAsync<UserInfo>(HttpMethod.Get, "auth/me", null, token, ct);

        public Task<UserInfo> UpdateMeAsync(string name, string token, CancellationToken ct = default) =>
            SendAsync<UserInfo>(HttpMethod.Put, "auth/me", new UpdateProfileRequest { Name = name }, token, ct);

        public Task ChangePasswordAsync(string currentPassword, string newPassword, string token, CancellationToken ct = default) =>
            SendAsync(HttpMethod.Post, "auth/change-password",
                new ChangePasswordRequest { CurrentPassword = currentPassword, NewPassword = newPassword }, token, ct);

        public Task ForgotPasswordAsync(string email, CancellationToken ct = default) =>
            SendAsync(HttpMethod.Post, "auth/forgot-password", new ForgotPasswordRequest { Email = email }, null, ct);

        public Task ResetPasswordAsync(string resetToken, string newPassword, CancellationToken ct = default) =>
            SendAsync(HttpMethod.Post, "auth/reset-password",
                new ResetPasswordRequest { Token = resetToken, NewPassword = newPassword }, null, ct);

        private async Task<T> SendAsync<T>(HttpMethod method, string path, object? body, string? token,
            CancellationToken ct, string? unauthorizedMessage = null)
        {
            using var response = await SendRawAsync(method, path, body, token, ct, unauthorizedMessage);
            try
            {
                var result = await response.Content.ReadFromJsonAsync<T>(JsonOptions, ct);
                return result ?? throw new AbipescaApiException("Resposta vazia do servidor.", response.StatusCode);
            }
            catch (JsonException ex)
            {
                throw new AbipescaApiException("Resposta inválida do servidor.", response.StatusCode, ex);
            }
        }

        private async Task SendAsync(HttpMethod method, string path, object? body, string? token, CancellationToken ct)
        {
            using var _ = await SendRawAsync(method, path, body, token, ct, null);
        }

        private async Task<HttpResponseMessage> SendRawAsync(HttpMethod method, string path, object? body,
            string? token, CancellationToken ct, string? unauthorizedMessage)
        {
            using var request = new HttpRequestMessage(method, path);
            if (body is not null)
                request.Content = JsonContent.Create(body, body.GetType(), options: JsonOptions);
            if (!string.IsNullOrEmpty(token))
                request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);

            HttpResponseMessage response;
            try
            {
                response = await _httpClient.SendAsync(request, ct);
            }
            catch (TaskCanceledException ex) when (!ct.IsCancellationRequested)
            {
                throw new AbipescaApiException("O servidor demorou para responder. Tente novamente.", null, ex);
            }
            catch (HttpRequestException ex)
            {
                throw new AbipescaApiException("Não foi possível conectar ao servidor. Verifique sua conexão.", null, ex);
            }

            if (response.IsSuccessStatusCode)
                return response;

            var serverMessage = await ReadServerMessageAsync(response, ct);
            var status = response.StatusCode;
            response.Dispose();
            throw new AbipescaApiException(BuildErrorMessage(status, serverMessage, unauthorizedMessage), status);
        }

        private static string BuildErrorMessage(HttpStatusCode status, string? serverMessage, string? unauthorizedMessage)
        {
            switch (status)
            {
                case HttpStatusCode.Unauthorized:
                    // Login: 401 = credenciais inválidas (usa a mensagem do servidor);
                    // demais rotas: 401 = token inválido/expirado.
                    return unauthorizedMessage is not null
                        ? serverMessage ?? unauthorizedMessage
                        : "Sua sessão expirou. Faça login novamente.";
                case HttpStatusCode.TooManyRequests:
                    return serverMessage ?? "Muitas tentativas. Aguarde alguns instantes e tente novamente.";
                case HttpStatusCode.Conflict:
                    return serverMessage ?? "Este e-mail já está em uso.";
                case HttpStatusCode.BadRequest:
                    return serverMessage ?? "Dados inválidos. Verifique as informações e tente novamente.";
                case HttpStatusCode.Forbidden:
                    return serverMessage ?? "Você não tem permissão para esta operação.";
                case HttpStatusCode.NotFound:
                    return serverMessage ?? "Recurso não encontrado.";
                default:
                    return (int)status >= 500
                        ? "Erro no servidor. Tente novamente mais tarde."
                        : serverMessage ?? $"Erro inesperado ({(int)status}).";
            }
        }

        /// <summary>Lê { mensagem, erros } do corpo de erro, tolerando formatos diferentes.</summary>
        private static async Task<string?> ReadServerMessageAsync(HttpResponseMessage response, CancellationToken ct)
        {
            try
            {
                var content = await response.Content.ReadAsStringAsync(ct);
                if (string.IsNullOrWhiteSpace(content))
                    return null;

                using var doc = JsonDocument.Parse(content);
                var root = doc.RootElement;
                if (root.ValueKind != JsonValueKind.Object)
                    return null;

                if (TryGetString(root, "mensagem", out var mensagem))
                    return mensagem;

                if (TryGetProperty(root, "erros", out var erros) && erros.ValueKind == JsonValueKind.Array)
                {
                    var messages = erros.EnumerateArray()
                        .Select(e => e.ValueKind == JsonValueKind.String
                            ? e.GetString()
                            : e.ValueKind == JsonValueKind.Object && TryGetString(e, "mensagem", out var m) ? m : null)
                        .Where(m => !string.IsNullOrWhiteSpace(m))
                        .ToList();
                    if (messages.Count > 0)
                        return string.Join("\n", messages);
                }
            }
            catch (JsonException)
            {
                // corpo não-JSON: usa a mensagem padrão do status
            }

            return null;
        }

        private static bool TryGetProperty(JsonElement element, string name, out JsonElement value)
        {
            foreach (var property in element.EnumerateObject())
            {
                if (string.Equals(property.Name, name, StringComparison.OrdinalIgnoreCase))
                {
                    value = property.Value;
                    return true;
                }
            }
            value = default;
            return false;
        }

        private static bool TryGetString(JsonElement element, string name, out string? value)
        {
            value = TryGetProperty(element, name, out var prop) && prop.ValueKind == JsonValueKind.String
                ? prop.GetString()
                : null;
            return !string.IsNullOrWhiteSpace(value);
        }
    }
}
