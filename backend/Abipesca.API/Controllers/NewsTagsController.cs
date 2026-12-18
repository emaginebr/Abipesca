using Abipesca.Application;
using Abipesca.Domain.News.Services;
using Abipesca.DTO.Common;
using Abipesca.DTO.News;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Abipesca.API.Controllers;

/// <summary>News tags administration. Policy NewsEditor.</summary>
[ApiController]
[Route("news/tags")]
[Authorize(Policy = NewsAuthorization.NEWS_EDITOR_POLICY)]
[Produces("application/json")]
public class NewsTagsController : AbipescaControllerBase
{
    private readonly ITagService _tagService;

    public NewsTagsController(ITagService tagService)
    {
        _tagService = tagService;
    }

    [HttpGet]
    [ProducesResponseType(typeof(PagedResult<TagInfo>), StatusCodes.Status200OK)]
    public Task<IActionResult> Search([FromQuery] string? q, [FromQuery] int page = 1, [FromQuery] int pageSize = NewsSettings.DEFAULT_PAGE_SIZE) =>
        Execute(async () => Ok(await _tagService.SearchAsync(new TagQuery { Q = q, Page = page, PageSize = pageSize })));

    [HttpPost]
    [ProducesResponseType(typeof(TagInfo), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status409Conflict)]
    public Task<IActionResult> Insert([FromBody] TagInsertInfo info) =>
        Execute(async () => StatusCode(StatusCodes.Status201Created, await _tagService.InsertAsync(info)));

    [HttpPut("{id:long}")]
    [ProducesResponseType(typeof(TagInfo), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status409Conflict)]
    public Task<IActionResult> Update(long id, [FromBody] TagUpdateInfo info) =>
        Execute(async () => Ok(await _tagService.UpdateAsync(id, info)));

    [HttpDelete("{id:long}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status404NotFound)]
    public Task<IActionResult> Delete(long id) =>
        Execute(async () =>
        {
            await _tagService.DeleteAsync(id);
            return NoContent();
        });

    /// <summary>Moves the articles of tag {id} to {targetId} without duplicating and removes {id}.</summary>
    [HttpPost("{id:long}/merge/{targetId:long}")]
    [ProducesResponseType(typeof(TagInfo), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status404NotFound)]
    public Task<IActionResult> Merge(long id, long targetId) =>
        Execute(async () => Ok(await _tagService.MergeAsync(id, targetId)));
}
