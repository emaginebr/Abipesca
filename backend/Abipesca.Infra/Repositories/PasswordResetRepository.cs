using Abipesca.Domain.Models;
using Abipesca.Infra.Context;
using Abipesca.Infra.Interfaces.Repositories;
using Microsoft.EntityFrameworkCore;

namespace Abipesca.Infra.Repositories;

public class PasswordResetRepository : IPasswordResetRepository<PasswordReset>
{
    private readonly AbipescaContext _context;

    public PasswordResetRepository(AbipescaContext context)
    {
        _context = context;
    }

    public async Task<PasswordReset> InsertAsync(PasswordReset reset)
    {
        _context.PasswordResets.Add(reset);
        await _context.SaveChangesAsync();
        return reset;
    }

    public Task<PasswordReset?> GetByTokenHashAsync(string tokenHash) =>
        _context.PasswordResets.AsNoTracking().FirstOrDefaultAsync(r => r.TokenHash == tokenHash);

    public Task MarkAllPendingAsUsedAsync(long userId, DateTime usedAt) =>
        _context.PasswordResets
            .Where(r => r.UserId == userId && r.UsedAt == null)
            .ExecuteUpdateAsync(s => s.SetProperty(r => r.UsedAt, usedAt));
}
