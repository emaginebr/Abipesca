using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Abipesca.DTO.Settings;
using Abipesca.Infra.AppServices;
using FluentAssertions;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

namespace Abipesca.Tests.Infra;

public class JwtTokenAppServiceTests
{
    private const string SECRET = "abipesca-test-secret-0123456789-abcdefghijklmnopqrstuvwxyz-ABCDEFGH";

    private static JwtTokenAppService CreateSut(JwtSettings? settings = null) =>
        new(Options.Create(settings ?? new JwtSettings { Secret = SECRET }));

    /// <summary>Same parameters as NAuth/NAuth/ACL/NAuthHandler.cs (read-only submodule).</summary>
    private static TokenValidationParameters NAuthHandlerParameters(string secret) => new()
    {
        ValidateIssuerSigningKey = true,
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.ASCII.GetBytes(secret)),
        ValidateIssuer = true,
        ValidIssuer = "NAuth",
        ValidateAudience = true,
        ValidAudience = "NAuth.API",
        ValidateLifetime = true,
        ClockSkew = TimeSpan.Zero
    };

    private static ClaimsPrincipal ValidateLikeNAuthHandler(string token, string secret, out JwtSecurityToken jwt)
    {
        var handler = new JwtSecurityTokenHandler();
        var principal = handler.ValidateToken(token, NAuthHandlerParameters(secret), out var validated);
        jwt = (JwtSecurityToken)validated;
        return principal;
    }

    [Fact]
    public void Generate_ShouldBeAcceptedByNAuthHandlerParameters_WhenUsingDefaultIssuerAndAudience()
    {
        var (token, _) = CreateSut().Generate(42, "admin@abipesca.org", "Admin", true, new[] { "editor", "manager" });

        var principal = ValidateLikeNAuthHandler(token, SECRET, out var jwt);

        jwt.Header.Alg.Should().Be(SecurityAlgorithms.HmacSha256);
        // NAuthHandler reads "userId" first, then ClaimTypes.NameIdentifier.
        (principal.FindFirst("userId") ?? principal.FindFirst(ClaimTypes.NameIdentifier))!.Value.Should().Be("42");
    }

    [Fact]
    public void Generate_ShouldContainNAuthCompatibleClaims_WhenUserIsAdminWithRoles()
    {
        var (token, _) = CreateSut().Generate(42, "admin@abipesca.org", "Admin", true, new[] { "editor", "manager" });

        // Inspect the raw payload (no inbound claim mapping), as the submodules' UserClient reads it.
        var jwt = new JwtSecurityTokenHandler().ReadJwtToken(token);
        string Claim(string type) => jwt.Claims.Single(c => c.Type == type).Value;

        Claim("sub").Should().Be("42");
        Claim("userId").Should().Be("42");
        Claim(ClaimTypes.NameIdentifier).Should().Be("42");
        Claim("email").Should().Be("admin@abipesca.org");
        Claim(ClaimTypes.Email).Should().Be("admin@abipesca.org");
        Claim("name").Should().Be("Admin");
        Claim(ClaimTypes.Name).Should().Be("Admin");
        Claim("isAdmin").Should().Be("true");
        jwt.Claims.Should().Contain(c => c.Type == "jti");
        jwt.Claims.Where(c => c.Type == ClaimTypes.Role).Select(c => c.Value)
            .Should().BeEquivalentTo(new[] { "editor", "manager" });

        // Single-organization install: the token carries only these claim types, nothing else.
        jwt.Claims.Select(c => c.Type).Distinct().Should().BeEquivalentTo(new[]
        {
            "sub", "jti", "email", "name", "userId", "isAdmin",
            ClaimTypes.NameIdentifier, ClaimTypes.Name, ClaimTypes.Email, ClaimTypes.Role,
            "nbf", "exp", "iss", "aud"
        });
    }

    [Fact]
    public void Generate_ShouldWriteIsAdminFalse_WhenUserIsNotAdmin()
    {
        var (token, _) = CreateSut().Generate(7, "user@abipesca.org", "User", false);

        var jwt = new JwtSecurityTokenHandler().ReadJwtToken(token);

        jwt.Claims.Single(c => c.Type == "isAdmin").Value.Should().Be("false");
        jwt.Claims.Should().NotContain(c => c.Type == ClaimTypes.Role);
    }

    [Fact]
    public void Generate_ShouldExpireIn90Days_WhenExpirationIsDefault()
    {
        var before = DateTime.UtcNow;

        var (token, expiresAt) = CreateSut().Generate(1, "a@b.c", "A", false);

        var jwt = new JwtSecurityTokenHandler().ReadJwtToken(token);
        jwt.ValidTo.Should().Be(expiresAt);
        expiresAt.Should().BeCloseTo(before.AddDays(90), TimeSpan.FromSeconds(5));
    }

    [Fact]
    public void Generate_ShouldRespectConfiguredExpirationDays()
    {
        var sut = CreateSut(new JwtSettings { Secret = SECRET, ExpirationDays = 1 });

        var (_, expiresAt) = sut.Generate(1, "a@b.c", "A", false);

        expiresAt.Should().BeCloseTo(DateTime.UtcNow.AddDays(1), TimeSpan.FromSeconds(5));
    }

    [Fact]
    public void Generate_ShouldBeRejectedByNAuthHandlerParameters_WhenSecretDiffers()
    {
        var (token, _) = CreateSut().Generate(1, "a@b.c", "A", false);

        var act = () => ValidateLikeNAuthHandler(token, SECRET + "-other", out _);

        act.Should().Throw<SecurityTokenInvalidSignatureException>();
    }
}
