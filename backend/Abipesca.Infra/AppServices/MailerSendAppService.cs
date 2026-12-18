using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Abipesca.DTO.MailerSend;
using Abipesca.DTO.Settings;
using Abipesca.Infra.Interfaces.AppServices;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace Abipesca.Infra.AppServices;

/// <summary>MailerSend REST API v1 (POST email). Never logs the e-mail body (it may contain reset tokens).</summary>
public class MailerSendAppService : IMailerSendAppService
{
    public const string HTTP_CLIENT_NAME = "MailerSend";

    private static readonly JsonSerializerOptions JSON_OPTIONS = new()
    {
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull
    };

    private readonly IHttpClientFactory _httpClientFactory;
    private readonly MailerSendSettings _settings;
    private readonly ILogger<MailerSendAppService> _logger;

    public MailerSendAppService(IHttpClientFactory httpClientFactory, IOptions<MailerSendSettings> settings,
        ILogger<MailerSendAppService> logger)
    {
        _httpClientFactory = httpClientFactory;
        _settings = settings.Value;
        _logger = logger;
    }

    public async Task<MailerSendResult> SendAsync(MailerSendEmailInfo email, CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(email);

        if (string.IsNullOrWhiteSpace(_settings.ApiKey))
        {
            _logger.LogWarning("MailerSend:ApiKey is not configured; e-mail \"{Subject}\" was not sent.", email.Subject);
            return new MailerSendResult { Skipped = true };
        }

        if (email.From == null && string.IsNullOrWhiteSpace(email.TemplateId))
            email.From = new MailerSendRecipientInfo { Email = _settings.FromEmail, Name = _settings.FromName };

        var client = _httpClientFactory.CreateClient(HTTP_CLIENT_NAME);
        using var request = new HttpRequestMessage(HttpMethod.Post, "email")
        {
            Content = JsonContent.Create(email, options: JSON_OPTIONS)
        };
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", _settings.ApiKey.Trim());
        request.Headers.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));

        HttpResponseMessage response;
        try
        {
            response = await client.SendAsync(request, cancellationToken);
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException && !cancellationToken.IsCancellationRequested)
        {
            throw new MailerSendException($"MailerSend indisponível: {ex.Message}", inner: ex);
        }

        using (response)
        {
            if (!response.IsSuccessStatusCode)
                throw await BuildExceptionAsync(response, cancellationToken);

            var result = new MailerSendResult
            {
                MessageId = response.Headers.TryGetValues("x-message-id", out var ids) ? ids.FirstOrDefault() : null,
                Paused = response.Headers.TryGetValues("x-send-paused", out var paused)
                    && string.Equals(paused.FirstOrDefault(), "true", StringComparison.OrdinalIgnoreCase),
                QuotaRemaining = ReadIntHeader(response, "x-apiquota-remaining")
            };

            if (response.Content.Headers.ContentType?.MediaType == "application/json")
            {
                var warning = await response.Content.ReadFromJsonAsync<MailerSendWarningResponse>(JSON_OPTIONS, cancellationToken);
                result.AllSuppressed = warning?.Warnings?.Any(w => w.Type == "ALL_SUPPRESSED") == true;
                result.SuppressedRecipients = warning?.Warnings?
                    .SelectMany(w => w.Recipients ?? new())
                    .Select(r => r.Email)
                    .Distinct()
                    .ToList() ?? new();
                if (result.SuppressedRecipients.Count > 0)
                    _logger.LogWarning("MailerSend suppressed {Count} recipient(s) of message {MessageId}",
                        result.SuppressedRecipients.Count, result.MessageId);
            }

            _logger.LogInformation("MailerSend accepted message {MessageId} (paused: {Paused}, quota: {Quota})",
                result.MessageId, result.Paused, result.QuotaRemaining);
            return result;
        }
    }

    private static async Task<MailerSendException> BuildExceptionAsync(HttpResponseMessage response, CancellationToken cancellationToken)
    {
        var status = response.StatusCode;
        MailerSendErrorInfo? error = null;
        try
        {
            error = await response.Content.ReadFromJsonAsync<MailerSendErrorInfo>(JSON_OPTIONS, cancellationToken);
        }
        catch (Exception ex) when (ex is JsonException or NotSupportedException)
        {
            // empty or non-JSON body
        }

        return status switch
        {
            HttpStatusCode.Unauthorized => new MailerSendException("MailerSend: token inválido (MailerSend__ApiKey).", status),
            HttpStatusCode.Forbidden => new MailerSendException(
                $"MailerSend: sem permissão para esta operação ({error?.Message ?? "verifique o token e o plano"}).", status),
            (HttpStatusCode)422 => new MailerSendException($"MailerSend: {error?.Message ?? "dados inválidos."}", status, errors: error?.Errors),
            (HttpStatusCode)429 => new MailerSendException(
                $"MailerSend: {(error?.Message?.Contains("MS42901") == true ? "cota diária da API esgotada" : "limite de requisições por minuto atingido")}.",
                status,
                retryAfterSeconds: response.Headers.RetryAfter?.Delta is { } delta ? (int)delta.TotalSeconds : ReadIntHeader(response, "retry-after")),
            _ => new MailerSendException($"MailerSend: HTTP {(int)status} {error?.Message}".Trim(), status)
        };
    }

    private static int? ReadIntHeader(HttpResponseMessage response, string name)
        => response.Headers.TryGetValues(name, out var values) && int.TryParse(values.FirstOrDefault(), out var value)
            ? value
            : null;
}
