using Abipesca.Domain.Alerts.Services;
using Abipesca.DTO.Alerts;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Abipesca.API.Controllers;

/// <summary>Public Web Push configuration for the app.</summary>
[ApiController]
[Route("push")]
[AllowAnonymous]
[Produces("application/json")]
public class PushController : AbipescaControllerBase
{
    private readonly IPushSubscriptionService _pushSubscriptionService;

    public PushController(IPushSubscriptionService pushSubscriptionService)
    {
        _pushSubscriptionService = pushSubscriptionService;
    }

    /// <summary>enabled = false (and vapidPublicKey = null) when push is not configured; the app then hides the toggle.</summary>
    [HttpGet("config")]
    [ProducesResponseType(typeof(PushConfigInfo), StatusCodes.Status200OK)]
    public IActionResult GetConfig() => Ok(_pushSubscriptionService.GetConfig());
}
