using System.Text.Json.Serialization;

namespace Abipesca.DTO.Alerts;

/// <summary>Browser PushSubscription (subscription.toJSON()): endpoint + keys.</summary>
public class PushSubscriptionInfo
{
    [JsonPropertyName("endpoint")] public string Endpoint { get; set; } = string.Empty;
    [JsonPropertyName("keys")] public PushSubscriptionKeys Keys { get; set; } = new();
}

public class PushSubscriptionKeys
{
    [JsonPropertyName("p256dh")] public string P256dh { get; set; } = string.Empty;
    [JsonPropertyName("auth")] public string Auth { get; set; } = string.Empty;
}

/// <summary>DELETE me/push-subscriptions body.</summary>
public class PushUnsubscribeInfo
{
    [JsonPropertyName("endpoint")] public string Endpoint { get; set; } = string.Empty;
}

/// <summary>GET push/config (anonymous). vapidPublicKey is null when push is disabled.</summary>
public class PushConfigInfo
{
    [JsonPropertyName("enabled")] public bool Enabled { get; set; }
    [JsonPropertyName("vapidPublicKey")] public string? VapidPublicKey { get; set; }
}

/// <summary>JSON payload delivered to the service worker.</summary>
public class PushNotificationPayload
{
    [JsonPropertyName("title")] public string Title { get; set; } = string.Empty;
    [JsonPropertyName("body")] public string Body { get; set; } = string.Empty;
    /// <summary>"/app/news/{slug}", "/app/alerts" or the external https URL.</summary>
    [JsonPropertyName("url")] public string Url { get; set; } = string.Empty;
    [JsonPropertyName("alertId")] public long AlertId { get; set; }
    [JsonPropertyName("tag")] public string Tag { get; set; } = string.Empty;
}

/// <summary>Device target handed to the Web Push app service.</summary>
public record WebPushTarget(string Endpoint, string P256dh, string Auth);

public enum WebPushResult
{
    Sent = 1,
    /// <summary>404/410 from the push service: the subscription expired or was revoked (remove it).</summary>
    Gone = 2,
    Failed = 3,
    /// <summary>Push is not configured (missing VAPID key): nothing was sent.</summary>
    Disabled = 4
}
