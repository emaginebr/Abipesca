using Abipesca.Domain.Models;
using Abipesca.Infra.Context;
using Abipesca.Infra.Interfaces.Repositories;
using Microsoft.EntityFrameworkCore;

namespace Abipesca.Infra.Repositories;

public class UserRepository : IUserRepository<User>
{
    private readonly AbipescaContext _context;

    public UserRepository(AbipescaContext context)
    {
        _context = context;
    }

    private IQueryable<User> WithRoles() =>
        _context.Users.Include(u => u.UserRoles).ThenInclude(ur => ur.Role);

    public Task<User?> GetByIdAsync(long userId) =>
        WithRoles().FirstOrDefaultAsync(u => u.UserId == userId);

    public Task<User?> GetByEmailAsync(string email) =>
        WithRoles().FirstOrDefaultAsync(u => u.Email == email);

    public Task<bool> ExistsEmailAsync(string email, long? exceptUserId = null) =>
        _context.Users.AnyAsync(u => u.Email == email && (exceptUserId == null || u.UserId != exceptUserId));

    public async Task<(List<User> Items, int Total)> SearchAsync(string? search, int page, int pageSize)
    {
        var query = _context.Users.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(search))
        {
            var pattern = $"%{EscapeLike(search.Trim())}%";
            query = query.Where(u => EF.Functions.ILike(u.Name, pattern, "\\") || EF.Functions.ILike(u.Email, pattern, "\\"));
        }

        var total = await query.CountAsync();
        var items = await query
            .Include(u => u.UserRoles).ThenInclude(ur => ur.Role)
            .OrderBy(u => u.Name).ThenBy(u => u.UserId)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .AsSplitQuery()
            .ToListAsync();
        return (items, total);
    }

    public async Task<User> InsertAsync(User user)
    {
        _context.Users.Add(user);
        await _context.SaveChangesAsync();
        return user;
    }

    public async Task<User> UpdateAsync(User user)
    {
        if (_context.Entry(user).State == EntityState.Detached)
            _context.Users.Update(user);
        await _context.SaveChangesAsync();
        return user;
    }

    private static string EscapeLike(string value) =>
        value.Replace("\\", "\\\\").Replace("%", "\\%").Replace("_", "\\_");
}
