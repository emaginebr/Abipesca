using Abipesca.Domain.Ai.Services;
using Abipesca.Application;
using Abipesca.DTO.Ai;
using Abipesca.DTO.Common;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Abipesca.API.Controllers;

/// <summary>
/// AI for news editors (policy NewsEditor): article proposal (text + optional cover stored in S3), never saved as an article.
/// 503 when AI is not configured; 429 when the daily quota is exhausted; 502 on provider failure.
/// </summary>
[ApiController]
[Route("ai")]
[Authorize(Policy = NewsAuthorization.NEWS_EDITOR_POLICY)]
[Produces("application/json")]
public class AiController : AbipescaControllerBase
{
    private readonly IAiService _aiService;

    public AiController(IAiService aiService)
    {
        _aiService = aiService;
    }

    /// <summary>What is enabled and how many generations the user has left today.</summary>
    [HttpGet("status")]
    [ProducesResponseType(typeof(AiStatusInfo), StatusCodes.Status200OK)]
    public Task<IActionResult> Status() =>
        Execute(async () => Ok(await _aiService.GetStatusAsync(CurrentUserId)));

    /// <summary>
    /// Generates an article proposal from a prompt: title, suggested slug, summary, sanitized HTML content, category,
    /// tags and, when <c>withCover</c> is true, a generated cover already stored (key + url). Nothing is saved as an
    /// article: the editor reviews the proposal in the form and saves it normally. A cover failure (storage off, image
    /// quota, provider error) does not fail the request; it is reported in <c>warnings</c>.
    /// </summary>
    [HttpPost("articles")]
    [ProducesResponseType(typeof(AiArticleResult), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status429TooManyRequests)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status502BadGateway)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status503ServiceUnavailable)]
    public Task<IActionResult> GenerateArticle([FromBody] AiArticleRequest request, CancellationToken cancellationToken) =>
        Execute(async () => Ok(await _aiService.GenerateArticleAsync(request, CurrentUserId, cancellationToken)));
}
