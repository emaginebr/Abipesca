namespace Abipesca.DTO.Settings;

/// <summary>
/// S3 (or compatible: DigitalOcean Spaces, MinIO, R2) settings, section "S3".
/// Empty BucketName = storage disabled (IS3AppService is not registered).
/// AccessKey/SecretKey are secrets: only via environment (S3__AccessKey / S3__SecretKey), never in appsettings.
/// </summary>
public class S3Settings
{
    public const string SECTION = "S3";
    public const string DEFAULT_FOLDER = "abipesca";
    public const string DEFAULT_REGION = "us-east-1";

    /// <summary>S3/compatible endpoint (absolute http/https URL).</summary>
    public string ServiceUrl { get; set; } = string.Empty;
    /// <summary>Signing region (us-east-1, nyc3, auto...).</summary>
    public string Region { get; set; } = DEFAULT_REGION;
    /// <summary>Bucket. Empty = storage disabled.</summary>
    public string BucketName { get; set; } = string.Empty;
    /// <summary>Project folder (prefix) inside the bucket. Every object lives under it.</summary>
    public string Folder { get; set; } = DEFAULT_FOLDER;
    /// <summary>true for MinIO (http://host/bucket/key instead of http://bucket.host/key).</summary>
    public bool ForcePathStyle { get; set; }
    /// <summary>Optional public base (CDN/public domain). Empty = presigned URLs.</summary>
    public string PublicBaseUrl { get; set; } = string.Empty;
    /// <summary>Upload with ACL public-read (Spaces/MinIO/AWS with ACL enabled only; never on R2).</summary>
    public bool PublicRead { get; set; }
    public int PresignedUrlExpirationMinutes { get; set; } = 60;
    public int TimeoutSeconds { get; set; } = 100;

    /// <summary>SECRET: environment only (S3__AccessKey). Never in appsettings or Git.</summary>
    public string AccessKey { get; set; } = string.Empty;
    /// <summary>SECRET: environment only (S3__SecretKey). Never in appsettings or Git.</summary>
    public string SecretKey { get; set; } = string.Empty;

    /// <summary>True when a bucket is configured (storage enabled).</summary>
    public bool IsEnabled => !string.IsNullOrWhiteSpace(BucketName);

    /// <summary>Folder without surrounding slashes/whitespace.</summary>
    public string NormalizedFolder => (Folder ?? string.Empty).Replace('\\', '/').Trim().Trim('/');

    /// <summary>Lists every configuration problem. Never includes secret values.</summary>
    public IEnumerable<string> Validate()
    {
        if (!Uri.TryCreate(ServiceUrl?.Trim(), UriKind.Absolute, out var uri) ||
            (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps))
            yield return "S3:ServiceUrl é obrigatório e deve ser uma URL http(s) absoluta (variável S3__ServiceUrl).";
        if (string.IsNullOrWhiteSpace(BucketName))
            yield return "S3:BucketName é obrigatório (variável S3__BucketName).";

        var folder = (Folder ?? string.Empty).Trim();
        if (folder.Length == 0 || NormalizedFolder.Length == 0)
            yield return "S3:Folder é obrigatório (variável S3__Folder).";
        else if (folder.StartsWith('/') || folder.StartsWith('\\'))
            yield return "S3:Folder não pode começar com barra.";
        if (NormalizedFolder.Replace('\\', '/').Split('/').Any(s => s.Trim() is "." or ".."))
            yield return "S3:Folder não pode conter '.' ou '..'.";

        if (!string.IsNullOrWhiteSpace(PublicBaseUrl) &&
            (!Uri.TryCreate(PublicBaseUrl.Trim(), UriKind.Absolute, out var publicUri) ||
             (publicUri.Scheme != Uri.UriSchemeHttp && publicUri.Scheme != Uri.UriSchemeHttps)))
            yield return "S3:PublicBaseUrl deve ser uma URL http(s) absoluta.";
        if (string.IsNullOrWhiteSpace(AccessKey))
            yield return "S3:AccessKey é obrigatório (defina a variável de ambiente S3__AccessKey no .env).";
        if (string.IsNullOrWhiteSpace(SecretKey))
            yield return "S3:SecretKey é obrigatório (defina a variável de ambiente S3__SecretKey no .env).";
        if (PresignedUrlExpirationMinutes is < 1 or > 10080)
            yield return "S3:PresignedUrlExpirationMinutes deve estar entre 1 e 10080 (7 dias).";
        if (TimeoutSeconds <= 0)
            yield return "S3:TimeoutSeconds deve ser maior que zero.";
    }
}
