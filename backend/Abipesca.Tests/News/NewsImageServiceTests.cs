using Abipesca.Domain.Exceptions;
using Abipesca.Domain.News.Services;
using Abipesca.DTO.Settings;
using Abipesca.DTO.Storage;
using Abipesca.Infra.Interfaces.AppServices;
using FluentAssertions;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Moq;

namespace Abipesca.Tests.News;

public class NewsImageServiceTests
{
    private static readonly byte[] PNG = { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0x0D };
    private static readonly byte[] JPEG = { 0xFF, 0xD8, 0xFF, 0xE0, 0, 0x10 };

    private readonly Mock<IS3AppService> _s3 = new();

    public NewsImageServiceTests()
    {
        _s3.Setup(s => s.UploadImageAsync(It.IsAny<S3ImageUploadInfo>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new S3UploadResult { Key = "abipesca/news/2026/12/a.png", Url = "https://cdn/abipesca/news/2026/12/a.png" });
    }

    private NewsImageService CreateSut(bool withS3 = true, string? publicBaseUrl = "https://cdn") =>
        new(withS3 ? new[] { _s3.Object } : Array.Empty<IS3AppService>(),
            Options.Create(new S3Settings { PublicBaseUrl = publicBaseUrl ?? string.Empty }),
            NullLogger<NewsImageService>.Instance);

    private void VerifyS3NotCalled() =>
        _s3.Verify(s => s.UploadImageAsync(It.IsAny<S3ImageUploadInfo>(), It.IsAny<CancellationToken>()), Times.Never);

    [Fact]
    public async Task UploadAsync_ShouldUploadValidPng_UnderNewsPrefix()
    {
        S3ImageUploadInfo? sent = null;
        _s3.Setup(s => s.UploadImageAsync(It.IsAny<S3ImageUploadInfo>(), It.IsAny<CancellationToken>()))
            .Callback<S3ImageUploadInfo, CancellationToken>((u, _) => sent = u)
            .ReturnsAsync(new S3UploadResult { Key = "k", Url = "https://cdn/k" });

        var result = await CreateSut().UploadAsync(new MemoryStream(PNG), "image/png", "a.png", "cover");

        result.Key.Should().Be("k");
        result.Url.Should().Be("https://cdn/k");
        sent!.Prefix.Should().Be(NewsImageService.S3_PREFIX);
        sent.ContentType.Should().Be("image/png");
    }

    [Theory]
    [InlineData("image/svg+xml")]
    [InlineData("text/html")]
    [InlineData("")]
    public async Task UploadAsync_ShouldRejectInvalidType_WithoutCallingS3(string contentType)
    {
        var act = () => CreateSut().UploadAsync(new MemoryStream(PNG), contentType, "a.png", "cover");

        await act.Should().ThrowAsync<ValidationException>();
        VerifyS3NotCalled();
    }

    [Fact]
    public async Task UploadAsync_ShouldRejectBytesThatDoNotMatchTheType_WithoutCallingS3()
    {
        var act = () => CreateSut().UploadAsync(new MemoryStream(JPEG), "image/png", "a.png", "cover");

        await act.Should().ThrowAsync<ValidationException>();
        VerifyS3NotCalled();
    }

    [Fact]
    public async Task UploadAsync_ShouldRejectHtmlDisguisedAsImage_WithoutCallingS3()
    {
        var act = () => CreateSut().UploadAsync(new MemoryStream("<script>x</script>"u8.ToArray()), "image/gif", "a.gif", "content");

        await act.Should().ThrowAsync<ValidationException>();
        VerifyS3NotCalled();
    }

    [Fact]
    public async Task UploadAsync_ShouldRejectFilesOverFiveMegabytes_WithoutCallingS3()
    {
        var big = new byte[NewsImageService.MAX_BYTES + 1];
        PNG.CopyTo(big, 0);

        var act = () => CreateSut().UploadAsync(new MemoryStream(big), "image/png", "a.png", "cover");

        await act.Should().ThrowAsync<ValidationException>();
        VerifyS3NotCalled();
    }

    [Fact]
    public async Task UploadAsync_ShouldRejectEmptyFile_WithoutCallingS3()
    {
        var act = () => CreateSut().UploadAsync(new MemoryStream(), "image/png", "a.png", "cover");

        await act.Should().ThrowAsync<ValidationException>();
        VerifyS3NotCalled();
    }

    [Theory]
    [InlineData(null)]
    [InlineData("avatar")]
    public async Task UploadAsync_ShouldRejectInvalidUsage(string? usage)
    {
        var act = () => CreateSut().UploadAsync(new MemoryStream(PNG), "image/png", "a.png", usage);

        await act.Should().ThrowAsync<ValidationException>();
        VerifyS3NotCalled();
    }

    [Fact]
    public async Task UploadAsync_ShouldReturn503_WhenStorageIsNotConfigured()
    {
        var act = () => CreateSut(withS3: false).UploadAsync(new MemoryStream(PNG), "image/png", "a.png", "cover");

        await act.Should().ThrowAsync<ServiceUnavailableException>();
    }

    [Fact]
    public async Task UploadAsync_ShouldReturn503_ForContentImages_WithoutPublicBaseUrl()
    {
        var sut = CreateSut(publicBaseUrl: "");

        var act = () => sut.UploadAsync(new MemoryStream(PNG), "image/png", "a.png", "content");

        await act.Should().ThrowAsync<ServiceUnavailableException>();
        VerifyS3NotCalled();
        (await sut.UploadAsync(new MemoryStream(PNG), "image/png", "a.png", "cover")).Key.Should().NotBeEmpty();
    }

    [Theory]
    [InlineData("image/jpeg", new byte[] { 0xFF, 0xD8, 0xFF, 0xDB })]
    [InlineData("image/gif", new byte[] { 0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0 })]
    [InlineData("image/webp", new byte[] { 0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x45, 0x42, 0x50 })]
    public void ImageSignatures_ShouldRecognizeAllowedFormats(string type, byte[] header) =>
        ImageSignatures.Matches(type, header).Should().BeTrue();

    [Fact]
    public async Task GetUrlAsync_ShouldReturnNull_WhenStorageIsOff_OrKeyIsEmpty()
    {
        (await CreateSut(withS3: false).GetUrlAsync("k")).Should().BeNull();
        (await CreateSut().GetUrlAsync(null)).Should().BeNull();
    }
}
