using System.Security.Claims;
using Abipesca.Application;

namespace Abipesca.API.Extensions;

public static class NewsClaimsExtensions
{
    /// <summary>Reader roles for the news visibility rule (null = anonymous).</summary>
    public static IReadOnlyCollection<string>? GetNewsRoles(this ClaimsPrincipal principal) =>
        NewsAuthorization.GetRoles(principal);
}
