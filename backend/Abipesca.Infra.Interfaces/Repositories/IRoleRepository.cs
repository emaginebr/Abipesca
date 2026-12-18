namespace Abipesca.Infra.Interfaces.Repositories;

public interface IRoleRepository<TModel> where TModel : class
{
    Task<List<TModel>> ListAsync();
    Task<TModel?> GetByIdAsync(long roleId);
    Task<List<TModel>> ListBySlugsAsync(IEnumerable<string> slugs);
    Task<bool> ExistsSlugAsync(string slug, long? exceptRoleId = null);
    Task<TModel> InsertAsync(TModel role);
    Task<TModel> UpdateAsync(TModel role);
    /// <summary>Removes the user links of the role and then the role (no cascade in the database).</summary>
    Task DeleteAsync(long roleId);
}
