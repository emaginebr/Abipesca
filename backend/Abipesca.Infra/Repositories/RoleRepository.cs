using Abipesca.Domain.Models;
using Abipesca.Infra.Context;
using Abipesca.Infra.Interfaces.Repositories;
using Microsoft.EntityFrameworkCore;

namespace Abipesca.Infra.Repositories;

public class RoleRepository : IRoleRepository<Role>
{
    private readonly AbipescaContext _context;

    public RoleRepository(AbipescaContext context)
    {
        _context = context;
    }

    public Task<List<Role>> ListAsync() =>
        _context.Roles.AsNoTracking().OrderBy(r => r.Name).ToListAsync();

    public Task<Role?> GetByIdAsync(long roleId) =>
        _context.Roles.FirstOrDefaultAsync(r => r.RoleId == roleId);

    public Task<List<Role>> ListBySlugsAsync(IEnumerable<string> slugs)
    {
        var list = slugs.ToList();
        return _context.Roles.Where(r => list.Contains(r.Slug)).ToListAsync();
    }

    public Task<bool> ExistsSlugAsync(string slug, long? exceptRoleId = null) =>
        _context.Roles.AnyAsync(r => r.Slug == slug && (exceptRoleId == null || r.RoleId != exceptRoleId));

    public async Task<Role> InsertAsync(Role role)
    {
        _context.Roles.Add(role);
        await _context.SaveChangesAsync();
        return role;
    }

    public async Task<Role> UpdateAsync(Role role)
    {
        if (_context.Entry(role).State == EntityState.Detached)
            _context.Roles.Update(role);
        await _context.SaveChangesAsync();
        return role;
    }

    public async Task DeleteAsync(long roleId)
    {
        await using var transaction = await _context.Database.BeginTransactionAsync();
        await _context.UserRoles.Where(ur => ur.RoleId == roleId).ExecuteDeleteAsync();
        await _context.Roles.Where(r => r.RoleId == roleId).ExecuteDeleteAsync();
        await transaction.CommitAsync();
    }
}
