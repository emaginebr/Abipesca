namespace Abipesca.DTO.Settings;

/// <summary>
/// JWT settings (section "Jwt"). Issuer/Audience keep the legacy NAuth values so tokens already
/// issued stay valid (no other service validates them any more).
/// </summary>
public class JwtSettings
{
    public const string SECTION = "Jwt";
    public const int DEFAULT_EXPIRATION_DAYS = 90;
    public const int MIN_SECRET_BYTES = 32;
    public const string DEFAULT_ISSUER = "NAuth";
    public const string DEFAULT_AUDIENCE = "NAuth.API";

    public string Secret { get; set; } = string.Empty;
    public string Issuer { get; set; } = DEFAULT_ISSUER;
    public string Audience { get; set; } = DEFAULT_AUDIENCE;
    public int ExpirationDays { get; set; } = DEFAULT_EXPIRATION_DAYS;
}
