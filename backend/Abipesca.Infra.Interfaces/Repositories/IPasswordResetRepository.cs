namespace Abipesca.Infra.Interfaces.Repositories;

public interface IPasswordResetRepository<TModel> where TModel : class
{
    Task<TModel> InsertAsync(TModel reset);
    /// <summary>Token hash is the SHA-256 hex of the token sent by e-mail.</summary>
    Task<TModel?> GetByTokenHashAsync(string tokenHash);
    /// <summary>Marks every pending (unused) reset of the user as used.</summary>
    Task MarkAllPendingAsUsedAsync(long userId, DateTime usedAt);
}
