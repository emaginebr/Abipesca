using Abipesca.Domain.Exceptions;
using Abipesca.DTO.News;
using Abipesca.DTO.Settings;
using Abipesca.DTO.Storage;
using Abipesca.Infra.Interfaces.AppServices;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace Abipesca.Domain.News.Services;

public class NewsImageService : INewsImageService
{
    public const long MAX_BYTES = 5 * 1024 * 1024;
    public const string S3_PREFIX = "news";
    public const string STORAGE_DISABLED = "Armazenamento de imagens não configurado.";
    public const string PUBLIC_URL_REQUIRED = "Imagens no conteúdo exigem S3:PublicBaseUrl configurado.";

    private readonly IS3AppService? _s3;
    private readonly S3Settings _s3Settings;
    private readonly ILogger<NewsImageService> _logger;

    /// <param name="s3">Optional: IS3AppService is registered only when S3:BucketName is set (empty sequence otherwise).</param>
    public NewsImageService(IEnumerable<IS3AppService> s3, IOptions<S3Settings> s3Settings, ILogger<NewsImageService> logger)
    {
        _s3 = s3.FirstOrDefault();
        _s3Settings = s3Settings.Value;
        _logger = logger;
    }

    public async Task<NewsImageResult> UploadAsync(Stream content, string? contentType, string? fileName, string? usage,
        CancellationToken cancellationToken = default)
    {
        var normalizedUsage = (usage ?? string.Empty).Trim().ToLowerInvariant();
        if (normalizedUsage is not (INewsImageService.USAGE_COVER or INewsImageService.USAGE_CONTENT))
            throw new ValidationException("Parâmetro usage deve ser 'cover' ou 'content'.");
        if (_s3 == null)
            throw new ServiceUnavailableException(STORAGE_DISABLED);
        if (normalizedUsage == INewsImageService.USAGE_CONTENT && string.IsNullOrWhiteSpace(_s3Settings.PublicBaseUrl))
            throw new ServiceUnavailableException(PUBLIC_URL_REQUIRED);

        var type = (contentType ?? string.Empty).Split(';')[0].Trim().ToLowerInvariant();
        if (!ImageSignatures.IsAllowedContentType(type))
            throw new ValidationException("Tipo de imagem não permitido. Use JPEG, PNG, WebP ou GIF.");

        using var buffer = await ReadLimitedAsync(content, cancellationToken);
        if (buffer.Length == 0)
            throw new ValidationException("Arquivo vazio.");
        if (buffer.Length > MAX_BYTES)
            throw new ValidationException("A imagem deve ter no máximo 5 MB.");
        if (!ImageSignatures.Matches(type, buffer.GetBuffer().AsSpan(0, (int)Math.Min(buffer.Length, 16))))
            throw new ValidationException("O conteúdo do arquivo não corresponde ao tipo de imagem informado.");

        buffer.Position = 0;
        var result = await _s3.UploadImageAsync(new S3ImageUploadInfo
        {
            Content = buffer,
            ContentType = type,
            Prefix = S3_PREFIX,
            FileName = fileName
        }, cancellationToken);
        _logger.LogInformation("News image uploaded ({Usage}): {Key}", normalizedUsage, result.Key);

        var url = string.IsNullOrEmpty(result.Url) ? await _s3.GetUrlAsync(result.Key, cancellationToken) : result.Url;
        return new NewsImageResult { Key = result.Key, Url = url };
    }

    public async Task<string?> GetUrlAsync(string? key, CancellationToken cancellationToken = default)
    {
        if (_s3 == null || string.IsNullOrWhiteSpace(key))
            return null;
        try
        {
            return await _s3.GetUrlAsync(key, cancellationToken);
        }
        catch (Exception ex) when (ex is ArgumentException or S3StorageException)
        {
            _logger.LogWarning(ex, "Could not build the URL of news image {Key}", key);
            return null;
        }
    }

    /// <summary>Reads at most MAX_BYTES + 1 bytes (enough to detect an oversized file without trusting Content-Length).</summary>
    private static async Task<MemoryStream> ReadLimitedAsync(Stream content, CancellationToken cancellationToken)
    {
        var buffer = new MemoryStream();
        var chunk = new byte[81920];
        int read;
        while ((read = await content.ReadAsync(chunk, cancellationToken)) > 0)
        {
            buffer.Write(chunk, 0, read);
            if (buffer.Length > MAX_BYTES)
                break;
        }
        return buffer;
    }
}

/// <summary>Allowed image types and their magic bytes.</summary>
public static class ImageSignatures
{
    public static readonly IReadOnlySet<string> ALLOWED_CONTENT_TYPES =
        new HashSet<string>(StringComparer.OrdinalIgnoreCase) { "image/jpeg", "image/png", "image/webp", "image/gif" };

    public static bool IsAllowedContentType(string? contentType) =>
        contentType != null && ALLOWED_CONTENT_TYPES.Contains(contentType);

    public static bool Matches(string contentType, ReadOnlySpan<byte> header) => contentType.ToLowerInvariant() switch
    {
        "image/jpeg" => header.Length >= 3 && header[0] == 0xFF && header[1] == 0xD8 && header[2] == 0xFF,
        "image/png" => header.Length >= 8 && header[..8].SequenceEqual(new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A }),
        "image/gif" => header.Length >= 6 && (header[..6].SequenceEqual("GIF87a"u8) || header[..6].SequenceEqual("GIF89a"u8)),
        "image/webp" => header.Length >= 12 && header[..4].SequenceEqual("RIFF"u8) && header[8..12].SequenceEqual("WEBP"u8),
        _ => false
    };
}
