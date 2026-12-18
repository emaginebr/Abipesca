namespace Abipesca.DTO.Settings;

/// <summary>
/// JWT settings (section "Jwt"). Issuer/Audience default to the values accepted by the
/// NAuthHandler used by NNews and Bazzuca (read-only submodules).
/// </summary>
public class JwtSettings
{
    public const string SECTION = "Jwt";
    public const int DEFAULT_EXPIRATION_DAYS = 90;
    public const int MIN_SECRET_BYTES = 32;
    public const string DEFAULT_ISSUER = "NAuth";
    public const string DEFAULT_AUDIENCE = "NAuth.API";
    public const string DEFAULT_TENANT_ID = "default-tenant";

    public string Secret { get; set; } = string.Empty;
    public string Issuer { get; set; } = DEFAULT_ISSUER;
    public string Audience { get; set; } = DEFAULT_AUDIENCE;
    public string TenantId { get; set; } = DEFAULT_TENANT_ID;
    public int ExpirationDays { get; set; } = DEFAULT_EXPIRATION_DAYS;
}
