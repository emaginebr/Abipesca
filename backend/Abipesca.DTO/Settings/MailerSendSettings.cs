namespace Abipesca.DTO.Settings;

/// <summary>MailerSend settings (section "MailerSend"). Empty ApiKey = sending is skipped with a warning.</summary>
public class MailerSendSettings
{
    public const string SECTION = "MailerSend";
    public const string DEFAULT_API_URL = "https://api.mailersend.com/v1/";

    public string ApiKey { get; set; } = string.Empty;
    public string ApiUrl { get; set; } = DEFAULT_API_URL;
    public string FromEmail { get; set; } = string.Empty;
    public string FromName { get; set; } = "Abipesca";
    public int TimeoutSeconds { get; set; } = 30;
}
