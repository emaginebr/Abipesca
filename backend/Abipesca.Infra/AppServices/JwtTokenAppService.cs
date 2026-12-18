using System.Globalization;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Abipesca.DTO.Settings;
using Abipesca.Infra.Interfaces.AppServices;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

namespace Abipesca.Infra.AppServices;

/// <summary>
/// Issues the session JWT. The format is the one accepted by the NAuthHandler of the read-only
/// submodules (NNews, Bazzuca): HS256, ASCII key, iss "NAuth", aud "NAuth.API", claims "userId",
/// "isAdmin", ClaimTypes.Name/Email/Role/NameIdentifier and "tenant_id".
/// </summary>
public class JwtTokenAppService : IJwtTokenAppService
{
    public const string CLAIM_USER_ID = "userId";
    public const string CLAIM_IS_ADMIN = "isAdmin";
    public const string CLAIM_TENANT_ID = "tenant_id";

    private readonly JwtSettings _settings;

    public JwtTokenAppService(IOptions<JwtSettings> settings)
    {
        _settings = settings.Value;
    }

    public (string Token, DateTime ExpiresAt) Generate(long userId, string email, string name, bool isAdmin, IEnumerable<string>? roles = null)
    {
        var id = userId.ToString(CultureInfo.InvariantCulture);
        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, id),
            new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString("N")),
            new(JwtRegisteredClaimNames.Email, email),
            new(JwtRegisteredClaimNames.Name, name),
            new(CLAIM_USER_ID, id),
            new(ClaimTypes.NameIdentifier, id),
            new(ClaimTypes.Name, name),
            new(ClaimTypes.Email, email),
            new(CLAIM_IS_ADMIN, isAdmin ? "true" : "false"),
            new(CLAIM_TENANT_ID, _settings.TenantId ?? string.Empty)
        };
        if (roles != null)
            claims.AddRange(roles.Distinct().Select(role => new Claim(ClaimTypes.Role, role)));

        var now = DateTime.UtcNow;
        // "exp" has seconds granularity: truncating keeps expiresAt == exp.
        var expiresAt = TruncateToSeconds(now.AddDays(_settings.ExpirationDays));

        // Same bytes as NAuthHandler (Encoding.ASCII); startup guarantees the secret is ASCII.
        var credentials = new SigningCredentials(
            new SymmetricSecurityKey(Encoding.ASCII.GetBytes(_settings.Secret)),
            SecurityAlgorithms.HmacSha256);

        var token = new JwtSecurityToken(
            issuer: _settings.Issuer,
            audience: _settings.Audience,
            claims: claims,
            notBefore: TruncateToSeconds(now),
            expires: expiresAt,
            signingCredentials: credentials);

        // JwtSecurityToken(claims) writes the claim types as given (no outbound short-name mapping),
        // so the long ClaimTypes URIs reach the submodules unchanged.
        return (new JwtSecurityTokenHandler().WriteToken(token), expiresAt);
    }

    private static DateTime TruncateToSeconds(DateTime value) =>
        new(value.Ticks - (value.Ticks % TimeSpan.TicksPerSecond), value.Kind);
}
