namespace Abipesca.DTO.Settings;

/// <summary>
/// AI provider settings (section "Ai"): Qwen on Alibaba (Token Plan by default). Text goes through the
/// OpenAI-compatible API (BaseUrl); images through Alibaba's native multimodal API (ImageBaseUrl).
/// Empty ApiKey = AI disabled. ApiKey is a secret: only in .env / environment, never logged or returned.
/// </summary>
public class AiSettings
{
    public const string SECTION = "Ai";
    public const string DEFAULT_BASE_URL = "https://token-plan.maas.qwencloudapi.com/compatible-mode/v1";
    private const string COMPATIBLE_SUFFIX = "/compatible-mode/v1";
    private const string NATIVE_SUFFIX = "/api/v1";

    public string BaseUrl { get; set; } = DEFAULT_BASE_URL;
    /// <summary>Native API root for image generation (".../api/v1"). Empty = derived from BaseUrl.</summary>
    public string ImageBaseUrl { get; set; } = string.Empty;
    public string ApiKey { get; set; } = string.Empty;
    public string TextModel { get; set; } = "qwen3.7-plus";
    public string ImageModel { get; set; } = "qwen-image-3.0-pro";
    /// <summary>Optional image "size" as "W*H", e.g. "1664*928" (empty = provider default).</summary>
    public string ImageSize { get; set; } = string.Empty;
    public int DailyTextLimit { get; set; } = 20;
    public int DailyImageLimit { get; set; } = 20;
    public int TextTimeoutSeconds { get; set; } = 60;
    public int ImageTimeoutSeconds { get; set; } = 120;

    public bool IsEnabled => !string.IsNullOrWhiteSpace(ApiKey);
    public string EffectiveImageBaseUrl
    {
        get
        {
            if (!string.IsNullOrWhiteSpace(ImageBaseUrl)) return ImageBaseUrl.Trim();
            var root = (BaseUrl ?? string.Empty).Trim().TrimEnd('/');
            return root.EndsWith(COMPATIBLE_SUFFIX, StringComparison.OrdinalIgnoreCase)
                ? root[..^COMPATIBLE_SUFFIX.Length] + NATIVE_SUFFIX
                : root;
        }
    }
}
