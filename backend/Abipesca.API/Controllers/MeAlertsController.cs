using Abipesca.API.Extensions;
using Abipesca.Domain.Alerts.Services;
using Abipesca.DTO.Alerts;
using Abipesca.DTO.Common;
using Abipesca.DTO.Settings;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Abipesca.API.Controllers;

/// <summary>Alerts of the logged-in member (published, last 90 days) and the devices allowed to receive push.</summary>
[ApiController]
[Route("me")]
[Authorize]
[Produces("application/json")]
public class MeAlertsController : AbipescaControllerBase
{
    private readonly IAlertService _alertService;
    private readonly IPushSubscriptionService _pushSubscriptionService;

    public MeAlertsController(IAlertService alertService, IPushSubscriptionService pushSubscriptionService)
    {
        _alertService = alertService;
        _pushSubscriptionService = pushSubscriptionService;
    }

    /// <summary>
    /// Feed, newest first, with unreadCount, lastReadAt and isNew per item. Article alerts carry articleSlug only when
    /// the member can read the article (same role rules as /news); otherwise articleUnavailable = true.
    /// </summary>
    [HttpGet("alerts")]
    [ProducesResponseType(typeof(MemberAlertPage), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status401Unauthorized)]
    public Task<IActionResult> GetAlerts([FromQuery] int page = 1, [FromQuery] int pageSize = AlertsSettings.DEFAULT_PAGE_SIZE) =>
        Execute(async () => Ok(await _alertService.GetMemberFeedAsync(CurrentUserId, User.GetNewsRoles(), page, pageSize)));

    [HttpGet("alerts/unread-count")]
    [ProducesResponseType(typeof(UnreadCountInfo), StatusCodes.Status200OK)]
    public Task<IActionResult> GetUnreadCount() =>
        Execute(async () => Ok(await _alertService.GetUnreadCountAsync(CurrentUserId)));

    /// <summary>Marks every alert as read (last_read_at = now).</summary>
    [HttpPost("alerts/read")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public Task<IActionResult> MarkAllRead() =>
        Execute(async () =>
        {
            await _alertService.MarkAllReadAsync(CurrentUserId);
            return NoContent();
        });

    /// <summary>Registers this device for push (upsert by endpoint: an endpoint used by another user moves to this one).</summary>
    [HttpPost("push-subscriptions")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status400BadRequest)]
    public Task<IActionResult> Subscribe([FromBody] PushSubscriptionInfo info) =>
        Execute(async () =>
        {
            await _pushSubscriptionService.SubscribeAsync(CurrentUserId, info, Request.Headers.UserAgent.ToString());
            return NoContent();
        });

    /// <summary>Removes this device (idempotent).</summary>
    [HttpDelete("push-subscriptions")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public Task<IActionResult> Unsubscribe([FromBody] PushUnsubscribeInfo info) =>
        Execute(async () =>
        {
            await _pushSubscriptionService.UnsubscribeAsync(CurrentUserId, info);
            return NoContent();
        });
}
