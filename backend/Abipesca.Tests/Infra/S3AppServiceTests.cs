using System.Net;
using Abipesca.DTO.Settings;
using Abipesca.DTO.Storage;
using Abipesca.Infra.AppServices;
using Amazon.S3;
using Amazon.S3.Model;
using FluentAssertions;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Moq;

namespace Abipesca.Tests.Infra;

public class S3AppServiceTests
{
    private const string BUCKET = "bucket";
    private const string FOLDER = "abipesca";
    private static readonly DateTimeOffset NOW = new(2026, 3, 7, 12, 0, 0, TimeSpan.Zero);

    private readonly Mock<IAmazonS3> _s3 = new(MockBehavior.Strict);

    private sealed class FixedTimeProvider : TimeProvider
    {
        public override DateTimeOffset GetUtcNow() => NOW;
    }

    private S3AppService CreateSut(Action<S3Settings>? configure = null)
    {
        var settings = new S3Settings
        {
            ServiceUrl = "https://nyc3.digitaloceanspaces.com",
            BucketName = BUCKET,
            Folder = FOLDER,
            PublicBaseUrl = "https://cdn.example.com",
            AccessKey = "ak",
            SecretKey = "sk"
        };
        configure?.Invoke(settings);
        return new S3AppService(_s3.Object, Options.Create(settings), new FixedTimeProvider(),
            NullLogger<S3AppService>.Instance);
    }

    private static S3ImageUploadInfo Image(string contentType = "image/png", int size = 100,
        string prefix = "avatars", string? fileName = "photo.png") => new()
    {
        Content = new MemoryStream(new byte[size]),
        ContentType = contentType,
        Prefix = prefix,
        FileName = fileName
    };

    // ---------- upload ----------

    [Theory]
    [InlineData("image/svg+xml")]
    [InlineData("application/pdf")]
    [InlineData("text/html")]
    [InlineData("")]
    public async Task UploadImageAsync_ShouldReject_WhenContentTypeIsNotAllowed_WithoutCallingS3(string contentType)
    {
        var sut = CreateSut();

        var act = () => sut.UploadImageAsync(Image(contentType));

        await act.Should().ThrowAsync<ArgumentException>();
        _s3.VerifyNoOtherCalls();
    }

    [Theory]
    [InlineData(0)]
    [InlineData(5 * 1024 * 1024 + 1)]
    public async Task UploadImageAsync_ShouldReject_WhenSizeIsOutOfRange_WithoutCallingS3(int size)
    {
        var sut = CreateSut();

        var act = () => sut.UploadImageAsync(Image(size: size));

        await act.Should().ThrowAsync<ArgumentException>();
        _s3.VerifyNoOtherCalls();
    }

    [Fact]
    public async Task UploadImageAsync_ShouldReject_WhenNonSeekableStreamExceedsLimit_WithoutCallingS3()
    {
        var sut = CreateSut();
        var upload = new S3ImageUploadInfo
        {
            Content = new NonSeekableStream(new byte[5 * 1024 * 1024 + 10]),
            ContentType = "image/jpeg",
            Prefix = "avatars"
        };

        var act = () => sut.UploadImageAsync(upload);

        await act.Should().ThrowAsync<ArgumentException>();
        _s3.VerifyNoOtherCalls();
    }

    [Theory]
    [InlineData("")]
    [InlineData("..")]
    [InlineData("avatars/../../etc")]
    [InlineData("./avatars")]
    public async Task UploadImageAsync_ShouldReject_WhenPrefixIsInvalid_WithoutCallingS3(string prefix)
    {
        var sut = CreateSut();

        var act = () => sut.UploadImageAsync(Image(prefix: prefix));

        await act.Should().ThrowAsync<ArgumentException>();
        _s3.VerifyNoOtherCalls();
    }

    [Fact]
    public async Task UploadImageAsync_ShouldPutObject_WithExpectedBucketKeyAndContentType()
    {
        PutObjectRequest? request = null;
        _s3.Setup(s => s.PutObjectAsync(It.IsAny<PutObjectRequest>(), It.IsAny<CancellationToken>()))
            .Callback<PutObjectRequest, CancellationToken>((r, _) => request = r)
            .ReturnsAsync(new PutObjectResponse { ETag = "\"etag\"" });
        var sut = CreateSut();

        var result = await sut.UploadImageAsync(Image("image/png", 1234, "avatars"));

        request.Should().NotBeNull();
        request!.BucketName.Should().Be(BUCKET);
        request.ContentType.Should().Be("image/png");
        request.Key.Should().MatchRegex(@"^abipesca/avatars/2026/03/[0-9a-f]{32}\.png$");
        result.Key.Should().Be(request.Key);
        result.Size.Should().Be(1234);
        result.ContentType.Should().Be("image/png");
        result.Url.Should().Be($"https://cdn.example.com/{request.Key}");
        _s3.Verify(s => s.PutObjectAsync(It.IsAny<PutObjectRequest>(), It.IsAny<CancellationToken>()), Times.Once);
    }

    [Theory]
    [InlineData("image/jpeg", ".jpg")]
    [InlineData("image/webp", ".webp")]
    [InlineData("image/gif", ".gif")]
    [InlineData("IMAGE/PNG", ".png")]
    public async Task UploadImageAsync_ShouldDeriveExtensionFromContentType(string contentType, string extension)
    {
        PutObjectRequest? request = null;
        _s3.Setup(s => s.PutObjectAsync(It.IsAny<PutObjectRequest>(), It.IsAny<CancellationToken>()))
            .Callback<PutObjectRequest, CancellationToken>((r, _) => request = r)
            .ReturnsAsync(new PutObjectResponse());

        await CreateSut().UploadImageAsync(Image(contentType, fileName: "file.exe"));

        request!.Key.Should().EndWith(extension);
    }

    [Theory]
    [InlineData("../../../etc/passwd.png")]
    [InlineData("..\\..\\outro-projeto\\x.png")]
    [InlineData("/abs/path/evil.php%00.png")]
    [InlineData("shell.php")]
    public async Task UploadImageAsync_ShouldIgnoreMaliciousFileName(string fileName)
    {
        PutObjectRequest? request = null;
        _s3.Setup(s => s.PutObjectAsync(It.IsAny<PutObjectRequest>(), It.IsAny<CancellationToken>()))
            .Callback<PutObjectRequest, CancellationToken>((r, _) => request = r)
            .ReturnsAsync(new PutObjectResponse());

        await CreateSut().UploadImageAsync(Image("image/jpeg", fileName: fileName));

        request!.Key.Should().MatchRegex(@"^abipesca/avatars/2026/03/[0-9a-f]{32}\.jpg$");
        request.Key.Should().NotContain("..").And.NotContain("etc").And.NotContain("php").And.NotContain("passwd");
    }

    [Theory]
    [InlineData("/abipesca/")]
    [InlineData(" abipesca ")]
    public async Task UploadImageAsync_ShouldKeepKeyUnderFolder_WithoutDoubleOrLeadingSlash(string folder)
    {
        PutObjectRequest? request = null;
        _s3.Setup(s => s.PutObjectAsync(It.IsAny<PutObjectRequest>(), It.IsAny<CancellationToken>()))
            .Callback<PutObjectRequest, CancellationToken>((r, _) => request = r)
            .ReturnsAsync(new PutObjectResponse());

        await CreateSut(s => s.Folder = folder).UploadImageAsync(Image(prefix: "/articles//covers/"));

        request!.Key.Should().StartWith("abipesca/articles/covers/2026/03/");
        request.Key.Should().NotContain("//");
    }

    [Fact]
    public async Task UploadImageAsync_ShouldMapProviderErrors_ToS3StorageException()
    {
        _s3.Setup(s => s.PutObjectAsync(It.IsAny<PutObjectRequest>(), It.IsAny<CancellationToken>()))
            .ThrowsAsync(new AmazonS3Exception("denied") { ErrorCode = "AccessDenied", StatusCode = HttpStatusCode.Forbidden });

        var act = () => CreateSut().UploadImageAsync(Image());

        (await act.Should().ThrowAsync<S3StorageException>()).Which.ErrorCode.Should().Be("AccessDenied");
    }

    // ---------- keys received by the service ----------

    public static TheoryData<string> InvalidKeys => new()
    {
        "",
        "   ",
        "abipesca/../outro-projeto/x.png",
        "abipesca/avatars/../../x.png",
        "abipesca\\..\\x.png",
        "abipesca/./x.png",
        "outro-projeto/avatars/x.png",
        "abipesca",
        "abipesca-other/x.png",
        "../abipesca/x.png"
    };

    [Theory]
    [MemberData(nameof(InvalidKeys))]
    public async Task KeyOperations_ShouldReject_KeysOutsideFolder_WithoutCallingS3(string key)
    {
        var sut = CreateSut();

        await sut.Invoking(s => s.DownloadAsync(key)).Should().ThrowAsync<ArgumentException>();
        await sut.Invoking(s => s.ExistsAsync(key)).Should().ThrowAsync<ArgumentException>();
        await sut.Invoking(s => s.DeleteAsync(key)).Should().ThrowAsync<ArgumentException>();
        await sut.Invoking(s => s.GetUrlAsync(key)).Should().ThrowAsync<ArgumentException>();
        _s3.VerifyNoOtherCalls();
    }

    [Fact]
    public async Task DeleteAsync_ShouldNormalizeKey_AndCallS3()
    {
        DeleteObjectRequest? request = null;
        _s3.Setup(s => s.DeleteObjectAsync(It.IsAny<DeleteObjectRequest>(), It.IsAny<CancellationToken>()))
            .Callback<DeleteObjectRequest, CancellationToken>((r, _) => request = r)
            .ReturnsAsync(new DeleteObjectResponse());

        await CreateSut().DeleteAsync("/abipesca//avatars/2026/03/a.png");

        request!.BucketName.Should().Be(BUCKET);
        request.Key.Should().Be("abipesca/avatars/2026/03/a.png");
    }

    [Fact]
    public async Task ExistsAsync_ShouldReturnFalse_WhenNotFound()
    {
        _s3.Setup(s => s.GetObjectMetadataAsync(It.IsAny<GetObjectMetadataRequest>(), It.IsAny<CancellationToken>()))
            .ThrowsAsync(new AmazonS3Exception("not found") { StatusCode = HttpStatusCode.NotFound });

        (await CreateSut().ExistsAsync("abipesca/avatars/x.png")).Should().BeFalse();
    }

    [Fact]
    public async Task DownloadAsync_ShouldReturnNull_WhenNotFound()
    {
        _s3.Setup(s => s.GetObjectAsync(It.IsAny<GetObjectRequest>(), It.IsAny<CancellationToken>()))
            .ThrowsAsync(new AmazonS3Exception("not found") { StatusCode = HttpStatusCode.NotFound, ErrorCode = "NoSuchKey" });

        (await CreateSut().DownloadAsync("abipesca/avatars/x.png")).Should().BeNull();
    }

    [Fact]
    public async Task GetUrlAsync_ShouldUsePresignedUrl_WhenPublicBaseUrlIsEmpty()
    {
        GetPreSignedUrlRequest? request = null;
        _s3.Setup(s => s.GetPreSignedURLAsync(It.IsAny<GetPreSignedUrlRequest>()))
            .Callback<GetPreSignedUrlRequest>(r => request = r)
            .ReturnsAsync("https://signed.example/x");

        var url = await CreateSut(s => s.PublicBaseUrl = "").GetUrlAsync("abipesca/avatars/x.png");

        url.Should().Be("https://signed.example/x");
        request!.Verb.Should().Be(HttpVerb.GET);
        request.Key.Should().Be("abipesca/avatars/x.png");
        request.Expires.Should().Be(NOW.UtcDateTime.AddMinutes(60));
    }

    // ---------- settings ----------

    [Fact]
    public void S3Settings_Defaults_ShouldBeDisabledWithAbipescaFolder()
    {
        var settings = new S3Settings();

        settings.IsEnabled.Should().BeFalse();
        settings.Folder.Should().Be("abipesca");
    }

    private sealed class NonSeekableStream : MemoryStream
    {
        public NonSeekableStream(byte[] buffer) : base(buffer) { }
        public override bool CanSeek => false;
    }
}
