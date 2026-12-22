namespace Abipesca.DTO.Settings;

/// <summary>
/// Web Push (VAPID) settings, section "Push". VapidPublicKey and Subject are not secrets (appsettings);
/// VapidPrivateKey is a secret and comes only from the environment (Push__VapidPrivateKey ← .env PUSH__VAPIDPRIVATEKEY).
/// Either key empty = push disabled (alerts still show in the app list). Never logged or returned.
/// </summary>
public class PushSettings
{
    public const string SECTION = "Push";
    public const string DEFAULT_SUBJECT = "mailto:contato@abipesca.com.br";
    public const string DEFAULT_APP_BASE_PATH = "/app";
    public const string NOTIFICATION_TITLE = "ABIPESCA";

    /// <summary>Base64url P-256 public key (also sent to the browser by GET push/config).</summary>
    public string VapidPublicKey { get; set; } = string.Empty;
    /// <summary>Base64url P-256 private key. Secret.</summary>
    public string VapidPrivateKey { get; set; } = string.Empty;
    /// <summary>VAPID contact ("mailto:" or https URL).</summary>
    public string Subject { get; set; } = DEFAULT_SUBJECT;
    /// <summary>Base path of the Conecta app used in the notification URLs.</summary>
    public string AppBasePath { get; set; } = DEFAULT_APP_BASE_PATH;
    public int TimeoutSeconds { get; set; } = 30;

    public bool Enabled => !string.IsNullOrWhiteSpace(VapidPublicKey) && !string.IsNullOrWhiteSpace(VapidPrivateKey);

    public string EffectiveSubject => string.IsNullOrWhiteSpace(Subject) ? DEFAULT_SUBJECT : Subject.Trim();

    /// <summary>"/app" without trailing slash ("" when configured as "/").</summary>
    public string EffectiveAppBasePath
    {
        get
        {
            var path = string.IsNullOrWhiteSpace(AppBasePath) ? DEFAULT_APP_BASE_PATH : AppBasePath.Trim();
            path = path.TrimEnd('/');
            return path.Length == 0 || path.StartsWith('/') ? path : "/" + path;
        }
    }
}
