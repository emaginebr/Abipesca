using Abipesca.Domain.Ai.Services;
using Abipesca.Application;
using Abipesca.DTO.Ai;
using Abipesca.DTO.Common;
using Abipesca.DTO.News;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Abipesca.API.Controllers;

/// <summary>
/// AI for news editors (policy NewsEditor): draft article, image (S3) and review proposal.
/// 503 when AI (or storage, for images) is not configured; 429 when the daily quota is exhausted; 502 on provider failure.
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

    /// <summary>Generates a Draft article from a prompt (optionally with a generated cover).</summary>
    [HttpPost("articles")]
    [ProducesResponseType(typeof(AiArticleResult), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status429TooManyRequests)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status502BadGateway)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status503ServiceUnavailable)]
    public Task<IActionResult> GenerateArticle([FromBody] AiArticleRequest request, CancellationToken cancellationToken) =>
        Execute(async () => StatusCode(StatusCodes.Status201Created,
            await _aiService.GenerateArticleAsync(request, CurrentUserId, cancellationToken)));

    /// <summary>Generates an image and stores it (usage "cover" → use key; "content" → use url).</summary>
    [HttpPost("images")]
    [ProducesResponseType(typeof(NewsImageResult), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status429TooManyRequests)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status502BadGateway)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status503ServiceUnavailable)]
    public Task<IActionResult> GenerateImage([FromBody] AiImageRequest request, CancellationToken cancellationToken) =>
        Execute(async () => StatusCode(StatusCodes.Status201Created,
            await _aiService.GenerateImageAsync(request, CurrentUserId, cancellationToken)));

    /// <summary>Review proposal for an article; nothing is saved.</summary>
    [HttpPost("articles/{articleId:long}/review")]
    [ProducesResponseType(typeof(AiReviewResult), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status429TooManyRequests)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status502BadGateway)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status503ServiceUnavailable)]
    public Task<IActionResult> Review(long articleId, [FromBody] AiReviewRequest? request, CancellationToken cancellationToken) =>
        Execute(async () => Ok(await _aiService.ReviewArticleAsync(articleId, request ?? new AiReviewRequest(), CurrentUserId, cancellationToken)));
}
