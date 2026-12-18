using Abipesca.Application;
using Abipesca.Domain.News.Services;
using Abipesca.DTO.Common;
using Abipesca.DTO.News;
using Abipesca.DTO.Storage;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Abipesca.API.Controllers;

/// <summary>Image upload for news (cover or content). Policy NewsEditor.</summary>
[ApiController]
[Route("news/images")]
[Authorize(Policy = NewsAuthorization.NEWS_EDITOR_POLICY)]
[Produces("application/json")]
public class NewsImagesController : AbipescaControllerBase
{
    /// <summary>5 MB file + multipart overhead.</summary>
    public const long REQUEST_LIMIT = NewsImageService.MAX_BYTES + 64 * 1024;

    private readonly INewsImageService _imageService;
    private readonly ILogger<NewsImagesController> _logger;

    public NewsImagesController(INewsImageService imageService, ILogger<NewsImagesController> logger)
    {
        _imageService = imageService;
        _logger = logger;
    }

    /// <summary>
    /// multipart/form-data field "file". usage=cover → store the returned key in coverImageKey;
    /// usage=content → insert the returned url in the content. Type, signature and size (≤ 5 MB) are checked
    /// before S3. 503 when storage is not configured (or usage=content without S3:PublicBaseUrl).
    /// </summary>
    [HttpPost]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(REQUEST_LIMIT)]
    [RequestFormLimits(MultipartBodyLengthLimit = REQUEST_LIMIT)]
    [ProducesResponseType(typeof(NewsImageResult), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status502BadGateway)]
    [ProducesResponseType(typeof(ErrorResult), StatusCodes.Status503ServiceUnavailable)]
    public Task<IActionResult> Upload([FromQuery] string? usage, IFormFile? file, CancellationToken cancellationToken) =>
        Execute(async () =>
        {
            if (file == null)
                return BadRequest(ErrorResult.Of("Envie a imagem no campo 'file'."));
            if (file.Length > NewsImageService.MAX_BYTES)
                return BadRequest(ErrorResult.Of("A imagem deve ter no máximo 5 MB."));
            try
            {
                await using var stream = file.OpenReadStream();
                var result = await _imageService.UploadAsync(stream, file.ContentType, file.FileName, usage, cancellationToken);
                return StatusCode(StatusCodes.Status201Created, result);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ErrorResult.Of(ex.Message));
            }
            catch (S3StorageException ex)
            {
                _logger.LogError(ex, "News image upload failed in S3");
                return StatusCode(StatusCodes.Status502BadGateway, ErrorResult.Of("Falha ao enviar a imagem ao armazenamento."));
            }
        });
}
