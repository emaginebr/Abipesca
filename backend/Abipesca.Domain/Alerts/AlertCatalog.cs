namespace Abipesca.Domain.Alerts;

/// <summary>
/// Fixed icon and color keys (research D6). The backend stores only the key; each front-end maps it
/// to a lucide-react icon and to a palette color. Renaming a key here breaks stored data and the front-ends.
/// </summary>
public static class AlertCatalog
{
    public const int MESSAGE_MAX_LENGTH = 140;
    public const int EXTERNAL_URL_MAX_LENGTH = 2048;
    public const int ICON_MAX_LENGTH = 32;
    public const int COLOR_MAX_LENGTH = 16;

    public static readonly IReadOnlyList<string> ICONS = new[]
    {
        "trending-up", "trending-down", "flag", "scale", "calendar", "alert-triangle",
        "info", "fish", "ship", "file-text", "megaphone", "bell"
    };

    public static readonly IReadOnlyList<string> COLORS = new[]
    {
        "green", "red", "navy", "blue", "yellow", "gray"
    };

    public static bool IsIcon(string? key) => key != null && ICONS.Contains(key.Trim().ToLowerInvariant());
    public static bool IsColor(string? key) => key != null && COLORS.Contains(key.Trim().ToLowerInvariant());

    public static string NormalizeKey(string? key) => (key ?? string.Empty).Trim().ToLowerInvariant();

    /// <summary>Trims and collapses internal whitespace (the validator already rejects line breaks).</summary>
    public static string NormalizeMessage(string? message) =>
        string.Join(' ', (message ?? string.Empty).Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries));

    /// <summary>Absolute https URL with a host.</summary>
    public static bool IsHttpsUrl(string? value) =>
        !string.IsNullOrWhiteSpace(value) &&
        Uri.TryCreate(value.Trim(), UriKind.Absolute, out var uri) &&
        uri.Scheme == Uri.UriSchemeHttps &&
        !string.IsNullOrEmpty(uri.Host);
}
