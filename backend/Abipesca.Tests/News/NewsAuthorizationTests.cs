using System.Security.Claims;
using Abipesca.Application;
using FluentAssertions;
using Microsoft.AspNetCore.Authorization;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Abipesca.Tests.News;

/// <summary>NewsEditor policy (403 for authenticated users without "editor" role nor isAdmin).</summary>
public class NewsAuthorizationTests
{
    private static ClaimsPrincipal User(bool isAdmin = false, params string[] roles)
    {
        var claims = new List<Claim> { new("userId", "1"), new("isAdmin", isAdmin ? "true" : "false") };
        claims.AddRange(roles.Select(r => new Claim(ClaimTypes.Role, r)));
        return new ClaimsPrincipal(new ClaimsIdentity(claims, "Bearer"));
    }

    private static readonly ClaimsPrincipal ANONYMOUS = new(new ClaimsIdentity());

    private static async Task<bool> AuthorizeAsync(ClaimsPrincipal user)
    {
        var configuration = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["Jwt:Secret"] = new string('x', 64),
            ["Jwt:Issuer"] = "NAuth",
            ["Jwt:Audience"] = "NAuth.API"
        }).Build();
        var services = new ServiceCollection().AddLogging();
        services.AddAbipescaAuthentication(configuration);
        var authorization = services.BuildServiceProvider().GetRequiredService<IAuthorizationService>();
        return (await authorization.AuthorizeAsync(user, NewsAuthorization.NEWS_EDITOR_POLICY)).Succeeded;
    }

    [Fact]
    public async Task Policy_ShouldAllowEditorRole() => (await AuthorizeAsync(User(roles: "editor"))).Should().BeTrue();

    [Fact]
    public async Task Policy_ShouldAllowAdmin() => (await AuthorizeAsync(User(isAdmin: true))).Should().BeTrue();

    [Fact]
    public async Task Policy_ShouldDenyUserWithoutEditorRole() =>
        (await AuthorizeAsync(User(roles: "associado"))).Should().BeFalse();

    [Fact]
    public async Task Policy_ShouldDenyAnonymous() => (await AuthorizeAsync(ANONYMOUS)).Should().BeFalse();

    [Fact]
    public void GetRoles_ShouldReturnNull_ForAnonymous_AndNormalizedRoles_ForAuthenticated()
    {
        NewsAuthorization.GetRoles(ANONYMOUS).Should().BeNull();
        NewsAuthorization.GetRoles(User(roles: new[] { "Associado", "associado" })).Should().Equal("associado");
    }
}
