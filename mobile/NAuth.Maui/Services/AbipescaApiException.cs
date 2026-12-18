using System.Net;

namespace NAuth.Maui.Services
{
    /// <summary>
    /// Erro retornado pela Abipesca API, com mensagem já pronta para exibir ao usuário.
    /// </summary>
    public class AbipescaApiException : Exception
    {
        public HttpStatusCode? StatusCode { get; }

        public AbipescaApiException(string message, HttpStatusCode? statusCode = null, Exception? innerException = null)
            : base(message, innerException)
        {
            StatusCode = statusCode;
        }

        public bool IsUnauthorized => StatusCode == HttpStatusCode.Unauthorized;

        /// <summary>Sessão inválida/expirada: a sessão local já foi limpa e o app deve voltar ao login.</summary>
        public bool SessionExpired { get; init; }
    }
}
