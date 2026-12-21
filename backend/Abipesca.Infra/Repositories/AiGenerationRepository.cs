using Abipesca.Domain.Ai;
using Abipesca.Infra.Context;
using Abipesca.Infra.Interfaces.Repositories;
using Microsoft.EntityFrameworkCore;

namespace Abipesca.Infra.Repositories;

public class AiGenerationRepository : IAiGenerationRepository<AiGeneration>
{
    private readonly AbipescaContext _context;

    public AiGenerationRepository(AbipescaContext context)
    {
        _context = context;
    }

    public async Task<AiGeneration> InsertAsync(AiGeneration generation)
    {
        _context.AiGenerations.Add(generation);
        await _context.SaveChangesAsync();
        return generation;
    }

    public Task<int> CountSinceAsync(long userId, IReadOnlyCollection<int> kinds, DateTime since)
    {
        var kindValues = kinds.Select(k => (AiGenerationKind)k).ToList();
        return _context.AiGenerations.CountAsync(g => g.UserId == userId && kindValues.Contains(g.Kind) && g.CreatedAt >= since);
    }
}
