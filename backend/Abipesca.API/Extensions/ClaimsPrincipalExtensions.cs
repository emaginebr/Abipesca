using System.Security.Claims;
using Abipesca.Domain.Exceptions;

namespace Abipesca.API.Extensions;

public static class ClaimsPrincipalExtensions
{
    /// <summary>Logged user id from the token ("sub", falling back to "userId"). Never from body/query.</summary>
    public static long GetUserId(this ClaimsPrincipal principal)
    {
        var value = principal.FindFirstValue("sub") ?? principal.FindFirstValue("userId");
        if (string.IsNullOrEmpty(value) || !long.TryParse(value, out var userId))
            throw new UnauthorizedException();
        return userId;
    }

    public static string? GetEmail(this ClaimsPrincipal principal) => principal.FindFirstValue("email");

    public static bool IsAdmin(this ClaimsPrincipal principal) =>
        string.Equals(principal.FindFirstValue("isAdmin"), "true", StringComparison.OrdinalIgnoreCase);
}
