namespace Abipesca.DTO.Settings;

/// <summary>First administrator bootstrap (section "Bootstrap"). Ignored when email or password is empty.</summary>
public class BootstrapSettings
{
    public const string SECTION = "Bootstrap";

    public string AdminEmail { get; set; } = string.Empty;
    public string AdminPassword { get; set; } = string.Empty;
    public string AdminName { get; set; } = "Administrador";
}
