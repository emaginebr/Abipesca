using Abipesca.DTO.Storage;

namespace Abipesca.Infra.Interfaces.AppServices;

/// <summary>
/// File storage in S3 (or compatible). Registered only when S3:BucketName is configured.
/// Every key received or returned is the full key and must stay under {S3:Folder}/;
/// keys outside it (or with "." / "..") throw <see cref="ArgumentException"/> without calling S3.
/// Provider failures throw <see cref="S3StorageException"/>.
/// </summary>
public interface IS3AppService
{
    /// <summary>
    /// Uploads an image (JPEG/PNG/WebP/GIF, 1 byte to 5 MB) to {Folder}/{prefix}/{yyyy}/{MM}/{guid}{ext}.
    /// The extension comes from the content type; the client file name is ignored.
    /// Invalid type/size/prefix throws <see cref="ArgumentException"/> before calling S3.
    /// </summary>
    Task<S3UploadResult> UploadImageAsync(S3ImageUploadInfo upload, CancellationToken cancellationToken = default);

    /// <summary>null when the key does not exist.</summary>
    Task<S3DownloadResult?> DownloadAsync(string key, CancellationToken cancellationToken = default);

    Task<bool> ExistsAsync(string key, CancellationToken cancellationToken = default);

    Task DeleteAsync(string key, CancellationToken cancellationToken = default);

    /// <summary>Lists the files under {Folder}/{prefix}/ (or the whole folder when prefix is empty).</summary>
    Task<IReadOnlyList<S3FileInfo>> ListAsync(string? prefix = null, CancellationToken cancellationToken = default);

    /// <summary>Public URL (S3:PublicBaseUrl) or a presigned GET URL. Generate on read; never persist it.</summary>
    Task<string> GetUrlAsync(string key, CancellationToken cancellationToken = default);
}
