using Abipesca.Domain.Exceptions;
using Abipesca.Domain.Interfaces;
using Abipesca.Domain.Models;
using Abipesca.DTO.Roles;
using Abipesca.Infra.Interfaces.Repositories;
using FluentValidation;

namespace Abipesca.Domain.Services;

public class RoleService : IRoleService
{
    public const string ROLE_NOT_FOUND = "Papel não encontrado.";
    public const string SLUG_IN_USE = "Este slug já está em uso.";

    private readonly IRoleRepository<Role> _roleRepository;
    private readonly IValidator<RoleInsertInfo> _validator;

    public RoleService(IRoleRepository<Role> roleRepository, IValidator<RoleInsertInfo> validator)
    {
        _roleRepository = roleRepository;
        _validator = validator;
    }

    public async Task<List<RoleInfo>> ListAsync()
    {
        var roles = await _roleRepository.ListAsync();
        return roles.Select(r => r.ToInfo()).ToList();
    }

    public async Task<RoleInfo> InsertAsync(RoleInsertInfo info)
    {
        ArgumentNullException.ThrowIfNull(info);
        Normalize(info);
        await _validator.ValidateAndThrowAsync(info);
        if (await _roleRepository.ExistsSlugAsync(info.Slug))
            throw new ConflictException(SLUG_IN_USE);

        var role = await _roleRepository.InsertAsync(new Role { Slug = info.Slug, Name = info.Name });
        return role.ToInfo();
    }

    public async Task<RoleInfo> UpdateAsync(long roleId, RoleInsertInfo info)
    {
        ArgumentNullException.ThrowIfNull(info);
        Normalize(info);
        await _validator.ValidateAndThrowAsync(info);

        var role = await _roleRepository.GetByIdAsync(roleId) ?? throw new NotFoundException(ROLE_NOT_FOUND);
        if (await _roleRepository.ExistsSlugAsync(info.Slug, roleId))
            throw new ConflictException(SLUG_IN_USE);

        role.Slug = info.Slug;
        role.Name = info.Name;
        role = await _roleRepository.UpdateAsync(role);
        return role.ToInfo();
    }

    public async Task DeleteAsync(long roleId)
    {
        _ = await _roleRepository.GetByIdAsync(roleId) ?? throw new NotFoundException(ROLE_NOT_FOUND);
        await _roleRepository.DeleteAsync(roleId);
    }

    private static void Normalize(RoleInsertInfo info)
    {
        info.Slug = Role.NormalizeSlug(info.Slug);
        info.Name = (info.Name ?? string.Empty).Trim();
    }
}
