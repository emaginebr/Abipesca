namespace Abipesca.DTO.Settings;

/// <summary>
/// AI provider settings (section "Ai"): OpenAI-compatible API (Qwen on Alibaba Model Studio by default).
/// Empty ApiKey = AI disabled. ApiKey is a secret: only in .env / environment, never logged or returned.
/// </summary>
public class AiSettings
{
    public const string SECTION = "Ai";
    public const string DEFAULT_BASE_URL = "https://dashscope-intl.aliyuncs.com/compatible-mode/v1";

    public string BaseUrl { get; set; } = DEFAULT_BASE_URL;
    /// <summary>Host for /images/generations (workspace-specific on Model Studio). Empty = BaseUrl.</summary>
    public string ImageBaseUrl { get; set; } = string.Empty;
    public string ApiKey { get; set; } = string.Empty;
    public string TextModel { get; set; } = "qwen-plus";
    public string ImageModel { get; set; } = "qwen-image";
    /// <summary>Optional "size" sent to /images/generations (empty = provider default).</summary>
    public string ImageSize { get; set; } = string.Empty;
    public int DailyTextLimit { get; set; } = 20;
    public int DailyImageLimit { get; set; } = 20;
    public int TextTimeoutSeconds { get; set; } = 60;
    public int ImageTimeoutSeconds { get; set; } = 120;

    public bool IsEnabled => !string.IsNullOrWhiteSpace(ApiKey);
    public string EffectiveImageBaseUrl => string.IsNullOrWhiteSpace(ImageBaseUrl) ? BaseUrl : ImageBaseUrl;
}
