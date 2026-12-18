namespace Abipesca.Infra.Interfaces.AppServices;

public interface IJwtTokenAppService
{
    /// <summary>Issues an HS256 JWT compatible with the NAuthHandler used by NNews/Bazzuca.</summary>
    (string Token, DateTime ExpiresAt) Generate(long userId, string email, string name, bool isAdmin, IEnumerable<string>? roles = null);
}
