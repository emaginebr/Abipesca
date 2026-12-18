using Abipesca.Application;
using Abipesca.Domain.News.Services;
using Abipesca.DTO.Common;
using Abipesca.DTO.News;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Abipesca.API.Controllers;

/// <summary>News categories administration (tree via parentId). Policy NewsEditor.</summary>
[ApiController]
[Route("news/categories")]
[Authorize(Policy = NewsAuthorization.NEWS_EDITOR_POLICY)]
[Produces("application/json")]
public class NewsCategoriesController : AbipescaControllerBase
{
    private readonly ICategoryService _categoryService;

    public NewsCategoriesController(ICategoryService categoryService)
    {
        _categoryService = categoryService;
    }

    /// <summary>Every category (flat list with parentId) and its number of articles (any status).</summary>
    [HttpGet]
    [ProducesResponseType(typeof(List<CategoryInfo>), StatusCodes.Status200OK)]
    public Task<IActionResult> List() => Execute(async () => Ok(await _categoryService.ListAsync()));

    [HttpPost]
    [ProducesResponseType(typeof(CategoryInfo), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status409Conflict)]
    public Task<IActionResult> Insert([FromBody] CategoryInsertInfo info) =>
        Execute(async () => StatusCode(StatusCodes.Status201Created, await _categoryService.InsertAsync(info)));

    /// <summary>Changes title, parent (cycles rejected at any depth) and order. The slug stays stable.</summary>
    [HttpPut("{id:long}")]
    [ProducesResponseType(typeof(CategoryInfo), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status409Conflict)]
    public Task<IActionResult> Update(long id, [FromBody] CategoryUpdateInfo info) =>
        Execute(async () => Ok(await _categoryService.UpdateAsync(id, info)));

    /// <summary>409 when the category has subcategories or articles.</summary>
    [HttpDelete("{id:long}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status409Conflict)]
    public Task<IActionResult> Delete(long id) =>
        Execute(async () =>
        {
            await _categoryService.DeleteAsync(id);
            return NoContent();
        });
}
