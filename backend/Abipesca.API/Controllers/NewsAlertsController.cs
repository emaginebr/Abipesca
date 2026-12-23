using Abipesca.Application;
using Abipesca.Domain.Alerts.Services;
using Abipesca.DTO.Alerts;
using Abipesca.DTO.Common;
using Abipesca.DTO.Settings;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Abipesca.API.Controllers;

/// <summary>
/// Alerts administration (policy NewsEditor: role "editor" or admin). A manual alert is published at once and its
/// push is sent in the background by the AlertsWorker (the request never waits on push).
/// </summary>
[ApiController]
[Route("news/alerts")]
[Authorize(Policy = NewsAuthorization.NEWS_EDITOR_POLICY)]
[Produces("application/json")]
public class NewsAlertsController : AbipescaControllerBase
{
    private readonly IAlertService _alertService;

    public NewsAlertsController(IAlertService alertService)
    {
        _alertService = alertService;
    }

    /// <summary>Paged list, newest first, including the pending article alerts.</summary>
    [HttpGet]
    [ProducesResponseType(typeof(PagedResult<AlertInfo>), StatusCodes.Status200OK)]
    public Task<IActionResult> Search([FromQuery] int page = 1, [FromQuery] int pageSize = AlertsSettings.DEFAULT_PAGE_SIZE,
        [FromQuery] long? categoryId = null) =>
        Execute(async () => Ok(await _alertService.SearchAsync(page, pageSize, categoryId)));

    [HttpGet("{id:long}")]
    [ProducesResponseType(typeof(AlertInfo), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status404NotFound)]
    public Task<IActionResult> GetById(long id) =>
        Execute(async () => Ok(await _alertService.GetByIdAsync(id)));

    /// <summary>Creates and publishes an alert (kind 1 standalone, 2 article — must be published, 3 external https URL).</summary>
    [HttpPost]
    [ProducesResponseType(typeof(AlertInfo), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status400BadRequest)]
    public Task<IActionResult> Insert([FromBody] AlertInsertInfo info) =>
        Execute(async () =>
        {
            var alert = await _alertService.InsertAsync(info, CurrentUserId);
            return CreatedAtAction(nameof(GetById), new { id = alert.AlertId }, alert);
        });

    /// <summary>Edits message/icon/color/target. Never resends the notification.</summary>
    [HttpPut("{id:long}")]
    [ProducesResponseType(typeof(AlertInfo), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status404NotFound)]
    public Task<IActionResult> Update(long id, [FromBody] AlertInsertInfo info) =>
        Execute(async () => Ok(await _alertService.UpdateAsync(id, info)));

    /// <summary>Removes the alert from the app (notifications already delivered stay on the devices).</summary>
    [HttpDelete("{id:long}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status404NotFound)]
    public Task<IActionResult> Delete(long id) =>
        Execute(async () =>
        {
            await _alertService.DeleteAsync(id);
            return NoContent();
        });
}
