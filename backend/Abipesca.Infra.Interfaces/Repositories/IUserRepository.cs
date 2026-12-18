namespace Abipesca.Infra.Interfaces.Repositories;

/// <summary>Users persistence. Entities returned are tracked: call <see cref="UpdateAsync"/> to persist changes.</summary>
public interface IUserRepository<TModel> where TModel : class
{
    Task<TModel?> GetByIdAsync(long userId);
    /// <summary>Email must already be normalized (trim + lower).</summary>
    Task<TModel?> GetByEmailAsync(string email);
    Task<bool> ExistsEmailAsync(string email, long? exceptUserId = null);
    Task<(List<TModel> Items, int Total)> SearchAsync(string? search, int page, int pageSize);
    Task<TModel> InsertAsync(TModel user);
    Task<TModel> UpdateAsync(TModel user);
}
