using Abipesca.API.Extensions;
using Abipesca.Domain.News.Services;
using Abipesca.DTO.Common;
using Abipesca.DTO.News;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Abipesca.API.Controllers;

/// <summary>
/// Public news reading. Anonymous allowed; a valid token adds the reader's roles. Every query applies the
/// single visibility rule (Published, due, and public or matching role). Not visible = 404.
/// </summary>
[ApiController]
[Route("news")]
[AllowAnonymous]
[Produces("application/json")]
public class NewsController : AbipescaControllerBase
{
    private readonly IArticleService _articleService;
    private readonly ICategoryService _categoryService;
    private readonly ITagService _tagService;

    public NewsController(IArticleService articleService, ICategoryService categoryService, ITagService tagService)
    {
        _articleService = articleService;
        _categoryService = categoryService;
        _tagService = tagService;
    }

    /// <summary>Visible articles, newest first. Filters (combinable): category slug (incl. subcategories), tag slug, q.</summary>
    [HttpGet]
    [ProducesResponseType(typeof(PagedResult<ArticleSummaryInfo>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status400BadRequest)]
    public Task<IActionResult> Search([FromQuery] string? category, [FromQuery] string? tag, [FromQuery] string? q,
        [FromQuery] int page = 1, [FromQuery] int pageSize = NewsSettings.DEFAULT_PAGE_SIZE) =>
        Execute(async () => Ok(await _articleService.SearchPublicAsync(
            new PublicArticleQuery { Category = category, Tag = tag, Q = q, Page = page, PageSize = pageSize },
            User.GetNewsRoles())));

    /// <summary>Categories with at least one visible article (count includes subcategories).</summary>
    [HttpGet("categories/tree")]
    [ProducesResponseType(typeof(List<CategoryInfo>), StatusCodes.Status200OK)]
    public Task<IActionResult> CategoryTree() =>
        Execute(async () => Ok(await _categoryService.GetPublicTreeAsync(User.GetNewsRoles())));

    /// <summary>Most used tags among the visible articles.</summary>
    [HttpGet("tags/popular")]
    [ProducesResponseType(typeof(List<TagInfo>), StatusCodes.Status200OK)]
    public Task<IActionResult> PopularTags([FromQuery] int take = TagService.POPULAR_DEFAULT) =>
        Execute(async () => Ok(await _tagService.GetPopularAsync(User.GetNewsRoles(), take)));

    /// <summary>One visible article by slug; 404 when missing or not visible to the reader.</summary>
    [HttpGet("{slug}")]
    [ProducesResponseType(typeof(ArticleInfo), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status404NotFound)]
    public Task<IActionResult> GetBySlug(string slug) =>
        Execute(async () => Ok(await _articleService.GetPublicBySlugAsync(slug, User.GetNewsRoles())));
}
