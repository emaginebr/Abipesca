namespace Abipesca.DTO.Settings;

/// <summary>Application settings (section "App").</summary>
public class AppSettings
{
    public const string SECTION = "App";

    /// <summary>Public URL of the admin frontend (e.g. http://localhost/admin). Used in e-mail links.</summary>
    public string FrontendUrl { get; set; } = string.Empty;
}
