namespace Abipesca.Infra.Interfaces.Repositories;

public interface IAiGenerationRepository<TModel> where TModel : class
{
    Task<TModel> InsertAsync(TModel generation);
    /// <summary>Counts the user's generations of the given kinds (int values) created at or after <paramref name="since"/>.</summary>
    Task<int> CountSinceAsync(long userId, IReadOnlyCollection<int> kinds, DateTime since);
}
