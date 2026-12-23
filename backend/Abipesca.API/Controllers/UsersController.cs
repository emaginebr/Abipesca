using Abipesca.Application;
using Abipesca.Domain.Interfaces;
using Abipesca.DTO.Common;
using Abipesca.DTO.Users;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Abipesca.API.Controllers;

/// <summary>User administration (Admin policy: claim isAdmin = "true").</summary>
[ApiController]
[Route("users")]
[Authorize(Policy = Startup.ADMIN_POLICY)]
[Produces("application/json")]
public class UsersController : AbipescaControllerBase
{
    private readonly IUserService _userService;

    public UsersController(IUserService userService)
    {
        _userService = userService;
    }

    /// <summary>Paged search by name or e-mail.</summary>
    [HttpGet]
    [ProducesResponseType(typeof(PagedResult<UserInfo>), StatusCodes.Status200OK)]
    public Task<IActionResult> Search([FromQuery] string? search, [FromQuery] int page = 1, [FromQuery] int pageSize = 20) =>
        Execute(async () => Ok(await _userService.SearchAsync(search, page, pageSize)));

    [HttpGet("{id:long}")]
    [ProducesResponseType(typeof(UserInfo), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status404NotFound)]
    public Task<IActionResult> GetById(long id) =>
        Execute(async () => Ok(await _userService.GetByIdAsync(id)));

    /// <summary>Creates a user with an initial password, admin/active flags and roles (admin only).</summary>
    [HttpPost]
    [ProducesResponseType(typeof(UserInfo), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status409Conflict)]
    public Task<IActionResult> Create([FromBody] UserCreateInfo info) =>
        Execute(async () => StatusCode(StatusCodes.Status201Created, await _userService.CreateAsync(info)));

    /// <summary>Edits name, e-mail, admin flag, active flag and roles (slugs).</summary>
    [HttpPut("{id:long}")]
    [ProducesResponseType(typeof(UserInfo), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status409Conflict)]
    public Task<IActionResult> Update(long id, [FromBody] UserUpdateInfo info) =>
        Execute(async () => Ok(await _userService.UpdateAsync(CurrentUserId, id, info)));
}
