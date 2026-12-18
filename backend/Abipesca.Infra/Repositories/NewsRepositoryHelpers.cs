using Abipesca.Domain.Exceptions;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Abipesca.Infra.Repositories;

internal static class NewsRepositoryHelpers
{
    public const string LIKE_ESCAPE = "\\";
    private const string UNIQUE_VIOLATION = "23505";

    /// <summary>SaveChanges translating a unique violation (e.g. concurrent slug) into ConflictException (409).</summary>
    public static async Task SaveWithConflictAsync(this DbContext context, string conflictMessage)
    {
        try
        {
            await context.SaveChangesAsync();
        }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: UNIQUE_VIOLATION })
        {
            throw new ConflictException(conflictMessage);
        }
    }
}
