using Abipesca.Domain.Exceptions;
using Abipesca.Domain.Interfaces;
using Abipesca.Domain.Models;
using Abipesca.DTO.Common;
using Abipesca.DTO.Users;
using Abipesca.Infra.Interfaces.AppServices;
using Abipesca.Infra.Interfaces.Repositories;
using FluentValidation;

namespace Abipesca.Domain.Services;

public class UserService : IUserService
{
    public const int MAX_PAGE_SIZE = 100;
    public const string USER_NOT_FOUND = "Usuário não encontrado.";

    private readonly IUserRepository<User> _userRepository;
    private readonly IRoleRepository<Role> _roleRepository;
    private readonly IPasswordHashAppService _passwordHash;
    private readonly IValidator<UserCreateInfo> _createValidator;
    private readonly IValidator<UserUpdateInfo> _updateValidator;
    private readonly TimeProvider _timeProvider;

    public UserService(IUserRepository<User> userRepository, IRoleRepository<Role> roleRepository,
        IPasswordHashAppService passwordHash, IValidator<UserCreateInfo> createValidator,
        IValidator<UserUpdateInfo> updateValidator, TimeProvider timeProvider)
    {
        _userRepository = userRepository;
        _roleRepository = roleRepository;
        _passwordHash = passwordHash;
        _createValidator = createValidator;
        _updateValidator = updateValidator;
        _timeProvider = timeProvider;
    }

    public async Task<PagedResult<UserInfo>> SearchAsync(string? search, int page, int pageSize)
    {
        page = Math.Max(page, 1);
        pageSize = Math.Clamp(pageSize <= 0 ? 20 : pageSize, 1, MAX_PAGE_SIZE);
        var (items, total) = await _userRepository.SearchAsync(search?.Trim(), page, pageSize);
        return new PagedResult<UserInfo>
        {
            Items = items.Select(u => u.ToInfo()).ToList(),
            Page = page,
            PageSize = pageSize,
            Total = total
        };
    }

    public async Task<UserInfo> GetByIdAsync(long userId)
    {
        var user = await _userRepository.GetByIdAsync(userId) ?? throw new NotFoundException(USER_NOT_FOUND);
        return user.ToInfo();
    }

    /// <summary>Creates an account (admin only — there is no self sign-up). The admin sets the initial password.</summary>
    public async Task<UserInfo> CreateAsync(UserCreateInfo info)
    {
        ArgumentNullException.ThrowIfNull(info);
        await _createValidator.ValidateAndThrowAsync(info);

        var email = User.NormalizeEmail(info.Email);
        if (await _userRepository.ExistsEmailAsync(email))
            throw new ConflictException(AuthService.EMAIL_IN_USE);

        var roles = await ResolveRolesAsync(info.Roles);
        var now = _timeProvider.GetUtcNow().UtcDateTime;
        var user = new User
        {
            Name = info.Name.Trim(),
            Email = email,
            PasswordHash = _passwordHash.Hash(info.Password),
            IsAdmin = info.IsAdmin,
            IsActive = info.IsActive,
            CreatedAt = now,
            UpdatedAt = now
        };
        user.SetRoles(roles);
        user = await _userRepository.InsertAsync(user);
        return user.ToInfo();
    }

    public async Task<UserInfo> UpdateAsync(long currentUserId, long userId, UserUpdateInfo info)
    {
        ArgumentNullException.ThrowIfNull(info);
        await _updateValidator.ValidateAndThrowAsync(info);

        var user = await _userRepository.GetByIdAsync(userId) ?? throw new NotFoundException(USER_NOT_FOUND);

        if (currentUserId == userId && !info.IsAdmin)
            throw new Exceptions.ValidationException("Você não pode remover o seu próprio acesso de administrador.");
        if (currentUserId == userId && !info.IsActive)
            throw new Exceptions.ValidationException("Você não pode desativar o seu próprio usuário.");

        var email = User.NormalizeEmail(info.Email);
        if (await _userRepository.ExistsEmailAsync(email, userId))
            throw new ConflictException(AuthService.EMAIL_IN_USE);

        var roles = await ResolveRolesAsync(info.Roles);

        user.Name = info.Name.Trim();
        user.Email = email;
        user.IsAdmin = info.IsAdmin;
        user.IsActive = info.IsActive;
        user.SetRoles(roles);
        user.UpdatedAt = _timeProvider.GetUtcNow().UtcDateTime;
        user = await _userRepository.UpdateAsync(user);
        return user.ToInfo();
    }

    private async Task<List<Role>> ResolveRolesAsync(IEnumerable<string>? requested)
    {
        var slugs = (requested ?? Enumerable.Empty<string>()).Select(Role.NormalizeSlug).Where(s => s.Length > 0).Distinct().ToList();
        var roles = slugs.Count == 0 ? new List<Role>() : await _roleRepository.ListBySlugsAsync(slugs);
        var unknown = slugs.Except(roles.Select(r => r.Slug)).ToList();
        if (unknown.Count > 0)
            throw new Exceptions.ValidationException("Papel inexistente.", unknown.Select(s => $"Papel não encontrado: {s}"));
        return roles;
    }
}
