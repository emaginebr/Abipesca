using System.Security.Claims;
using Abipesca.Domain.News;
using Abipesca.Infra.AppServices;

namespace Abipesca.Application;

/// <summary>Claim rules of the news module (MapInboundClaims = false: claim types arrive exactly as issued).</summary>
public static class NewsAuthorization
{
    public const string NEWS_EDITOR_POLICY = "NewsEditor";

    public static bool IsAdmin(ClaimsPrincipal user) =>
        user.HasClaim(c => c.Type == JwtTokenAppService.CLAIM_IS_ADMIN &&
                           string.Equals(c.Value, "true", StringComparison.OrdinalIgnoreCase));

    /// <summary>NewsEditor policy: authenticated AND (role "editor" OR isAdmin == "true").</summary>
    public static bool IsNewsEditor(ClaimsPrincipal user) =>
        user.Identity?.IsAuthenticated == true &&
        (IsAdmin(user) || GetRoles(user)!.Contains(NewsRoles.EDITOR));

    /// <summary>Reader roles for the visibility rule: null for anonymous readers.</summary>
    public static IReadOnlyCollection<string>? GetRoles(ClaimsPrincipal user)
    {
        if (user.Identity?.IsAuthenticated != true)
            return null;
        return user.FindAll(ClaimTypes.Role)
            .Select(c => c.Value.Trim().ToLowerInvariant())
            .Where(v => v.Length > 0)
            .Distinct()
            .ToList();
    }
}
