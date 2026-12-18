using Abipesca.Application;
using Abipesca.Domain.Interfaces;
using Abipesca.DTO.Common;
using Abipesca.DTO.Roles;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Abipesca.API.Controllers;

/// <summary>Roles: listing for any logged user, changes for administrators.</summary>
[ApiController]
[Route("roles")]
[Authorize]
[Produces("application/json")]
public class RolesController : AbipescaControllerBase
{
    private readonly IRoleService _roleService;

    public RolesController(IRoleService roleService)
    {
        _roleService = roleService;
    }

    [HttpGet]
    [ProducesResponseType(typeof(List<RoleInfo>), StatusCodes.Status200OK)]
    public Task<IActionResult> List() =>
        Execute(async () => Ok(await _roleService.ListAsync()));

    [HttpPost]
    [Authorize(Policy = Startup.ADMIN_POLICY)]
    [ProducesResponseType(typeof(RoleInfo), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status409Conflict)]
    public Task<IActionResult> Insert([FromBody] RoleInsertInfo info) =>
        Execute(async () => StatusCode(StatusCodes.Status201Created, await _roleService.InsertAsync(info)));

    [HttpPut("{id:long}")]
    [Authorize(Policy = Startup.ADMIN_POLICY)]
    [ProducesResponseType(typeof(RoleInfo), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status409Conflict)]
    public Task<IActionResult> Update(long id, [FromBody] RoleInsertInfo info) =>
        Execute(async () => Ok(await _roleService.UpdateAsync(id, info)));

    /// <summary>Deletes the role and its user links.</summary>
    [HttpDelete("{id:long}")]
    [Authorize(Policy = Startup.ADMIN_POLICY)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status404NotFound)]
    public Task<IActionResult> Delete(long id) =>
        Execute(async () =>
        {
            await _roleService.DeleteAsync(id);
            return NoContent();
        });
}
