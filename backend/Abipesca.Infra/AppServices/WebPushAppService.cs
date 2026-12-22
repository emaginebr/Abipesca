using System.Net;
using System.Text.Json;
using Abipesca.DTO.Alerts;
using Abipesca.DTO.Settings;
using Abipesca.Infra.Interfaces.AppServices;
using Lib.Net.Http.WebPush;
using Lib.Net.Http.WebPush.Authentication;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using LibPushSubscription = Lib.Net.Http.WebPush.PushSubscription;

namespace Abipesca.Infra.AppServices;

/// <summary>
/// Web Push with VAPID through Lib.Net.Http.WebPush (aes128gcm). Disabled when either VAPID key is empty.
/// Delivery errors never throw: 404/410 → Gone (caller removes the subscription), anything else → Failed.
/// Logs never contain keys, endpoints' secrets (p256dh/auth) nor the response body.
/// </summary>
public class WebPushAppService : IWebPushAppService
{
    public const string HTTP_CLIENT_NAME = "WebPush";
    public static readonly TimeSpan SEND_TIMEOUT = TimeSpan.FromSeconds(30);
    /// <summary>Notifications older than this are dropped by the push service (alerts are time-sensitive).</summary>
    public const int TIME_TO_LIVE_SECONDS = 24 * 60 * 60;

    private static readonly JsonSerializerOptions JSON = new(JsonSerializerDefaults.Web);

    private readonly PushSettings _settings;
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly ILogger<WebPushAppService> _logger;

    public WebPushAppService(IOptions<PushSettings> settings, IHttpClientFactory httpClientFactory, ILogger<WebPushAppService> logger)
    {
        _settings = settings.Value;
        _httpClientFactory = httpClientFactory;
        _logger = logger;
    }

    public bool IsEnabled => _settings.Enabled;

    public string? PublicKey => IsEnabled ? _settings.VapidPublicKey.Trim() : null;

    public async Task<WebPushResult> SendAsync(WebPushTarget target, PushNotificationPayload payload, CancellationToken cancellationToken = default)
    {
        if (!IsEnabled)
            return WebPushResult.Disabled;

        var subscription = new LibPushSubscription { Endpoint = target.Endpoint };
        subscription.SetKey(PushEncryptionKeyName.P256DH, target.P256dh);
        subscription.SetKey(PushEncryptionKeyName.Auth, target.Auth);

        var message = new PushMessage(JsonSerializer.Serialize(payload, JSON))
        {
            TimeToLive = TIME_TO_LIVE_SECONDS,
            Urgency = PushMessageUrgency.High,
            // Topic: a newer message with the same topic replaces an undelivered one (max 32 base64url chars).
            Topic = payload.Tag.Length <= 32 ? payload.Tag : null
        };

        try
        {
            using var vapid = new VapidAuthentication(_settings.VapidPublicKey.Trim(), _settings.VapidPrivateKey.Trim())
            {
                Subject = _settings.EffectiveSubject
            };
            var client = new PushServiceClient(_httpClientFactory.CreateClient(HTTP_CLIENT_NAME))
            {
                AutoRetryAfter = false
            };
            await client.RequestPushMessageDeliveryAsync(subscription, message, vapid, VapidAuthenticationScheme.Vapid, cancellationToken);
            return WebPushResult.Sent;
        }
        catch (PushServiceClientException ex) when (ex.StatusCode is HttpStatusCode.NotFound or HttpStatusCode.Gone)
        {
            return WebPushResult.Gone;
        }
        catch (PushServiceClientException ex)
        {
            _logger.LogWarning("Web push rejected by {Host} with status {StatusCode}.", HostOf(target.Endpoint), (int)ex.StatusCode);
            return WebPushResult.Failed;
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
        {
            throw;
        }
        catch (Exception ex)
        {
            // Type only: messages of crypto/key errors may echo key material.
            _logger.LogWarning("Web push to {Host} failed ({Error}).", HostOf(target.Endpoint), ex.GetType().Name);
            return WebPushResult.Failed;
        }
    }

    /// <summary>Only the host of the endpoint is logged (the path identifies the device).</summary>
    private static string HostOf(string endpoint) =>
        Uri.TryCreate(endpoint, UriKind.Absolute, out var uri) ? uri.Host : "invalid-endpoint";
}
