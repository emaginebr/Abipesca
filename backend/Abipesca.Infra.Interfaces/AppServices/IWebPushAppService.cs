using Abipesca.DTO.Alerts;

namespace Abipesca.Infra.Interfaces.AppServices;

/// <summary>
/// Web Push (RFC 8030/8291) with VAPID. Disabled (returns Disabled, sends nothing) when either VAPID key is empty.
/// Never logs keys nor subscription secrets.
/// </summary>
public interface IWebPushAppService
{
    bool IsEnabled { get; }

    /// <summary>Public VAPID key for the browser (null when disabled).</summary>
    string? PublicKey { get; }

    /// <summary>Sends the JSON payload to one device. 404/410 → Gone; other failures → Failed (never throws for delivery errors).</summary>
    Task<WebPushResult> SendAsync(WebPushTarget target, PushNotificationPayload payload, CancellationToken cancellationToken = default);
}
