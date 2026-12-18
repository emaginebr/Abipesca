using Abipesca.Application;
using Abipesca.Domain.Interfaces;
using Abipesca.DTO.Auth;
using Abipesca.DTO.Common;
using Abipesca.DTO.Users;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Abipesca.API.Controllers;

/// <summary>Registration, login, profile and password management.</summary>
[ApiController]
[Route("auth")]
[Authorize]
[Produces("application/json")]
public class AuthController : AbipescaControllerBase
{
    private readonly IAuthService _authService;

    public AuthController(IAuthService authService)
    {
        _authService = authService;
    }

    /// <summary>Creates a (non-admin) account and returns the session.</summary>
    [HttpPost("register")]
    [AllowAnonymous]
    [EnableRateLimiting(Startup.AUTH_RATE_LIMIT_POLICY)]
    [ProducesResponseType(typeof(AuthResult), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status409Conflict)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status429TooManyRequests)]
    public Task<IActionResult> Register([FromBody] RegisterInfo info) =>
        Execute(async () => StatusCode(StatusCodes.Status201Created, await _authService.RegisterAsync(info)));

    /// <summary>Authenticates with e-mail and password.</summary>
    [HttpPost("login")]
    [AllowAnonymous]
    [EnableRateLimiting(Startup.AUTH_RATE_LIMIT_POLICY)]
    [ProducesResponseType(typeof(AuthResult), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status429TooManyRequests)]
    public Task<IActionResult> Login([FromBody] LoginInfo info) =>
        Execute(async () => Ok(await _authService.LoginAsync(info)));

    /// <summary>Logged user.</summary>
    [HttpGet("me")]
    [ProducesResponseType(typeof(UserInfo), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public Task<IActionResult> Me() =>
        Execute(async () => Ok(await _authService.GetMeAsync(CurrentUserId)));

    /// <summary>Updates the logged user's name.</summary>
    [HttpPut("me")]
    [ProducesResponseType(typeof(UserInfo), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status400BadRequest)]
    public Task<IActionResult> UpdateMe([FromBody] UpdateMeInfo info) =>
        Execute(async () => Ok(await _authService.UpdateMeAsync(CurrentUserId, info)));

    /// <summary>Changes the password (requires the current one).</summary>
    [HttpPost("change-password")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status400BadRequest)]
    public Task<IActionResult> ChangePassword([FromBody] ChangePasswordInfo info) =>
        Execute(async () =>
        {
            await _authService.ChangePasswordAsync(CurrentUserId, info);
            return NoContent();
        });

    /// <summary>Sends a reset link when the e-mail exists. Always 204.</summary>
    [HttpPost("forgot-password")]
    [AllowAnonymous]
    [EnableRateLimiting(Startup.AUTH_RATE_LIMIT_POLICY)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status429TooManyRequests)]
    public async Task<IActionResult> ForgotPassword([FromBody] ForgotPasswordInfo info, CancellationToken cancellationToken)
    {
        await _authService.ForgotPasswordAsync(info, cancellationToken);
        return NoContent();
    }

    /// <summary>Sets a new password with the token received by e-mail (1 h, single use).</summary>
    [HttpPost("reset-password")]
    [AllowAnonymous]
    [EnableRateLimiting(Startup.AUTH_RATE_LIMIT_POLICY)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status429TooManyRequests)]
    public Task<IActionResult> ResetPassword([FromBody] ResetPasswordInfo info) =>
        Execute(async () =>
        {
            await _authService.ResetPasswordAsync(info);
            return NoContent();
        });
}
