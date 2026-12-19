namespace Abipesca.Infra.Interfaces.AppServices;

public interface IJwtTokenAppService
{
    /// <summary>Issues an HS256 JWT in the legacy NAuth format (kept so existing sessions stay valid).</summary>
    (string Token, DateTime ExpiresAt) Generate(long userId, string email, string name, bool isAdmin, IEnumerable<string>? roles = null);
}
