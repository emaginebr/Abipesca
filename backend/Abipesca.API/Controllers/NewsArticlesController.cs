using Abipesca.Application;
using Abipesca.Domain.News.Services;
using Abipesca.DTO.Common;
using Abipesca.DTO.News;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Abipesca.API.Controllers;

/// <summary>News articles administration (policy NewsEditor: role "editor" or admin). Any status.</summary>
[ApiController]
[Route("news/articles")]
[Authorize(Policy = NewsAuthorization.NEWS_EDITOR_POLICY)]
[Produces("application/json")]
public class NewsArticlesController : AbipescaControllerBase
{
    private readonly IArticleService _articleService;

    public NewsArticlesController(IArticleService articleService)
    {
        _articleService = articleService;
    }

    /// <summary>Paged list with combinable filters (status, categoryId incl. descendants, tag slug, authorId, q).</summary>
    [HttpGet]
    [ProducesResponseType(typeof(PagedResult<ArticleSummaryInfo>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status400BadRequest)]
    public Task<IActionResult> Search([FromQuery] int? status, [FromQuery] long? categoryId, [FromQuery] string? tag,
        [FromQuery] long? authorId, [FromQuery] string? q, [FromQuery] int page = 1, [FromQuery] int pageSize = NewsSettings.DEFAULT_PAGE_SIZE) =>
        Execute(async () => Ok(await _articleService.SearchAsync(new ArticleQuery
        {
            Status = status, CategoryId = categoryId, Tag = tag, AuthorId = authorId, Q = q, Page = page, PageSize = pageSize
        })));

    [HttpGet("{id:long}")]
    [ProducesResponseType(typeof(ArticleInfo), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status404NotFound)]
    public Task<IActionResult> GetById(long id) =>
        Execute(async () => Ok(await _articleService.GetByIdAsync(id)));

    /// <summary>Creates a Draft. The author is the logged-in user; tags are created on the fly; HTML is sanitized.</summary>
    [HttpPost]
    [ProducesResponseType(typeof(ArticleInfo), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status400BadRequest)]
    public Task<IActionResult> Insert([FromBody] ArticleInsertInfo info) =>
        Execute(async () =>
        {
            var article = await _articleService.InsertAsync(info, CurrentUserId);
            return CreatedAtAction(nameof(GetById), new { id = article.ArticleId }, article);
        });

    /// <summary>Edits the content. The status changes only through the actions; the slug is frozen after the first publication.</summary>
    [HttpPut("{id:long}")]
    [ProducesResponseType(typeof(ArticleInfo), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status404NotFound)]
    public Task<IActionResult> Update(long id, [FromBody] ArticleUpdateInfo info) =>
        Execute(async () => Ok(await _articleService.UpdateAsync(id, info)));

    /// <summary>Publishes now (no date) or schedules (future publishedAt).</summary>
    [HttpPost("{id:long}/publish")]
    [ProducesResponseType(typeof(ArticleInfo), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status404NotFound)]
    public Task<IActionResult> Publish(long id, [FromBody] ArticlePublishInfo? info) =>
        Execute(async () => Ok(await _articleService.PublishAsync(id, info?.PublishedAt)));

    /// <summary>Published → Draft, or Scheduled → Draft (unschedule).</summary>
    [HttpPost("{id:long}/unpublish")]
    [ProducesResponseType(typeof(ArticleInfo), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status400BadRequest)]
    public Task<IActionResult> Unpublish(long id) => Execute(async () => Ok(await _articleService.UnpublishAsync(id)));

    [HttpPost("{id:long}/archive")]
    [ProducesResponseType(typeof(ArticleInfo), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status400BadRequest)]
    public Task<IActionResult> Archive(long id) => Execute(async () => Ok(await _articleService.ArchiveAsync(id)));

    [HttpPost("{id:long}/restore")]
    [ProducesResponseType(typeof(ArticleInfo), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status400BadRequest)]
    public Task<IActionResult> Restore(long id) => Execute(async () => Ok(await _articleService.RestoreAsync(id)));

    [HttpPost("{id:long}/submit")]
    [ProducesResponseType(typeof(ArticleInfo), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status400BadRequest)]
    public Task<IActionResult> Submit(long id) => Execute(async () => Ok(await _articleService.SubmitAsync(id)));

    [HttpPost("{id:long}/reject")]
    [ProducesResponseType(typeof(ArticleInfo), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status400BadRequest)]
    public Task<IActionResult> Reject(long id) => Execute(async () => Ok(await _articleService.RejectAsync(id)));

    /// <summary>Only Draft/Review are deleted (409 otherwise: archive instead).</summary>
    [HttpDelete("{id:long}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status409Conflict)]
    public Task<IActionResult> Delete(long id) =>
        Execute(async () =>
        {
            await _articleService.DeleteAsync(id);
            return NoContent();
        });
}
