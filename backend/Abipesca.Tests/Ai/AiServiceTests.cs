using Abipesca.Domain.Ai;
using Abipesca.Domain.Ai.Services;
using Abipesca.Domain.Exceptions;
using Abipesca.Domain.News;
using Abipesca.Domain.News.Services;
using Abipesca.DTO.Ai;
using Abipesca.DTO.News;
using Abipesca.DTO.Settings;
using Abipesca.Infra.Interfaces.AppServices;
using Abipesca.Infra.Interfaces.Repositories;
using FluentAssertions;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Moq;

namespace Abipesca.Tests.Ai;

public class AiServiceTests
{
    private const long USER_ID = 7;

    private readonly Mock<IAiAppService> _ai = new();
    private readonly Mock<IAiGenerationRepository<AiGeneration>> _generations = new();
    private readonly Mock<INewsCategoryRepository<Category>> _categories = new();
    private readonly Mock<IArticleService> _articles = new();
    private readonly Mock<INewsImageService> _images = new();
    private readonly Mock<IHtmlSanitizerAppService> _sanitizer = new();
    private readonly List<AiGeneration> _recorded = new();
    private int _usedToday;

    public AiServiceTests()
    {
        _generations.Setup(g => g.CountSinceAsync(USER_ID, It.IsAny<IReadOnlyCollection<int>>(), It.IsAny<DateTime>()))
            .ReturnsAsync(() => _usedToday);
        _generations.Setup(g => g.InsertAsync(It.IsAny<AiGeneration>()))
            .ReturnsAsync((AiGeneration g) => { _recorded.Add(g); return g; });
        _categories.Setup(c => c.ListAsync()).ReturnsAsync(new List<Category>
        {
            new() { CategoryId = 3, Title = "Mercado" },
            new() { CategoryId = 5, Title = "Eventos" }
        });
        _sanitizer.Setup(s => s.Sanitize(It.IsAny<string?>())).Returns((string? h) => (h ?? string.Empty).Replace("<script>x</script>", ""));
        _sanitizer.Setup(s => s.ToPlainText(It.IsAny<string?>())).Returns((string? h) => h ?? string.Empty);
        _articles.Setup(a => a.InsertAsync(It.IsAny<ArticleInsertInfo>(), USER_ID))
            .ReturnsAsync((ArticleInsertInfo i, long _) => new ArticleInfo
            {
                ArticleId = 99, Title = i.Title, Content = i.Content, Summary = i.Summary,
                Category = new ArticleCategoryRef { CategoryId = i.CategoryId },
                Tags = i.Tags.Select(t => new ArticleTagRef { Title = t }).ToList()
            });
    }

    private AiService CreateSut(string apiKey = "sk-test", bool withS3 = true) => new(
        _ai.Object, _generations.Object, _categories.Object, _articles.Object, _images.Object, _sanitizer.Object,
        withS3 ? new[] { new Mock<IS3AppService>().Object } : Array.Empty<IS3AppService>(),
        Options.Create(new AiSettings { ApiKey = apiKey, DailyTextLimit = 20, DailyImageLimit = 20 }),
        TimeProvider.System, NullLogger<AiService>.Instance);

    private void ReturnsJson(string json) =>
        _ai.Setup(a => a.CompleteJsonAsync(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<CancellationToken>())).ReturnsAsync(json);

    [Fact]
    public async Task GenerateArticle_WithoutApiKey_ShouldThrowServiceUnavailable_AndNotCallProvider()
    {
        var act = () => CreateSut(apiKey: "").GenerateArticleAsync(new AiArticleRequest { Prompt = "Feira de pesca" }, USER_ID);

        await act.Should().ThrowAsync<ServiceUnavailableException>();
        _ai.VerifyNoOtherCalls();
    }

    [Fact]
    public async Task GenerateArticle_ShouldCreateDraft_WithValidCategoryAndNormalizedTags()
    {
        ReturnsJson("""{"title":"Feira 2027","summary":"Resumo","content":"<p>Texto</p>","categoryId":5,"tags":["Pesca","pesca","x"]}""");

        var result = await CreateSut().GenerateArticleAsync(new AiArticleRequest { Prompt = "Feira de pesca" }, USER_ID);

        result.Article.ArticleId.Should().Be(99);
        result.Warnings.Should().BeEmpty();
        _articles.Verify(a => a.InsertAsync(It.Is<ArticleInsertInfo>(i =>
            i.CategoryId == 5 && i.Tags.Count == 1 && i.Tags[0] == "Pesca" && i.ContentType == (int)ContentType.Html), USER_ID));
        _recorded.Should().ContainSingle(g => g.Kind == AiGenerationKind.Article && g.Success && g.ArticleId == 99);
    }

    [Fact]
    public async Task GenerateArticle_WithUnknownCategory_ShouldFallBackToFirstCategory()
    {
        ReturnsJson("```json\n{\"title\":\"Feira\",\"content\":\"<p>Texto</p>\",\"categoryId\":1234}\n```");

        await CreateSut().GenerateArticleAsync(new AiArticleRequest { Prompt = "Feira de pesca" }, USER_ID);

        _articles.Verify(a => a.InsertAsync(It.Is<ArticleInsertInfo>(i => i.CategoryId == 3), USER_ID));
    }

    [Fact]
    public async Task GenerateArticle_WithInvalidJson_ShouldThrowExternal_AndRecordFailure()
    {
        ReturnsJson("isto não é json");

        var act = () => CreateSut().GenerateArticleAsync(new AiArticleRequest { Prompt = "Feira de pesca" }, USER_ID);

        await act.Should().ThrowAsync<ExternalServiceException>();
        _articles.Verify(a => a.InsertAsync(It.IsAny<ArticleInsertInfo>(), It.IsAny<long>()), Times.Never);
        _recorded.Should().ContainSingle(g => !g.Success);
    }

    [Fact]
    public async Task GenerateArticle_WhenQuotaExhausted_ShouldThrowTooManyRequests()
    {
        _usedToday = 20;

        var act = () => CreateSut().GenerateArticleAsync(new AiArticleRequest { Prompt = "Feira de pesca" }, USER_ID);

        await act.Should().ThrowAsync<TooManyRequestsException>();
        _ai.VerifyNoOtherCalls();
    }

    [Fact]
    public async Task GenerateArticle_WhenProviderFails_ShouldThrowExternal()
    {
        _ai.Setup(a => a.CompleteJsonAsync(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<CancellationToken>()))
            .ThrowsAsync(new AiProviderException("Tempo esgotado aguardando o provedor de IA."));

        var act = () => CreateSut().GenerateArticleAsync(new AiArticleRequest { Prompt = "Feira de pesca" }, USER_ID);

        await act.Should().ThrowAsync<ExternalServiceException>().WithMessage("Tempo esgotado*");
    }

    [Theory]
    [InlineData("")]
    [InlineData("ab")]
    public async Task GenerateArticle_WithShortPrompt_ShouldThrowValidation(string prompt)
    {
        var act = () => CreateSut().GenerateArticleAsync(new AiArticleRequest { Prompt = prompt }, USER_ID);

        await act.Should().ThrowAsync<ValidationException>();
    }

    [Fact]
    public async Task GenerateArticle_WithCover_WhenImageFails_ShouldKeepDraftAndWarn()
    {
        ReturnsJson("""{"title":"Feira","content":"<p>Texto</p>","categoryId":3}""");
        _ai.Setup(a => a.GenerateImageAsync(It.IsAny<string>(), It.IsAny<CancellationToken>()))
            .ThrowsAsync(new AiProviderException("O provedor de IA respondeu 500."));

        var result = await CreateSut().GenerateArticleAsync(new AiArticleRequest { Prompt = "Feira de pesca", WithCover = true }, USER_ID);

        result.Article.ArticleId.Should().Be(99);
        result.Warnings.Should().ContainSingle().Which.Should().StartWith(AiService.COVER_FAILED);
        _articles.Verify(a => a.UpdateAsync(It.IsAny<long>(), It.IsAny<ArticleUpdateInfo>()), Times.Never);
    }

    [Fact]
    public async Task GenerateArticle_WithCover_ShouldSetCoverKey()
    {
        ReturnsJson("""{"title":"Feira","content":"<p>Texto</p>","categoryId":3}""");
        _ai.Setup(a => a.GenerateImageAsync(It.IsAny<string>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new AiImageData { Bytes = new byte[] { 1 }, ContentType = "image/png" });
        _images.Setup(i => i.UploadAsync(It.IsAny<Stream>(), "image/png", It.IsAny<string?>(), "cover", It.IsAny<CancellationToken>()))
            .ReturnsAsync(new NewsImageResult { Key = "abipesca/news/k.png", Url = "https://cdn/k.png" });
        _articles.Setup(a => a.UpdateAsync(99, It.IsAny<ArticleUpdateInfo>()))
            .ReturnsAsync(new ArticleInfo { ArticleId = 99, CoverImageKey = "abipesca/news/k.png" });

        var result = await CreateSut().GenerateArticleAsync(new AiArticleRequest { Prompt = "Feira de pesca", WithCover = true }, USER_ID);

        result.Article.CoverImageKey.Should().Be("abipesca/news/k.png");
        _articles.Verify(a => a.UpdateAsync(99, It.Is<ArticleUpdateInfo>(u => u.CoverImageKey == "abipesca/news/k.png")));
    }

    [Fact]
    public async Task GenerateImage_WithoutStorage_ShouldThrowServiceUnavailable()
    {
        var act = () => CreateSut(withS3: false).GenerateImageAsync(new AiImageRequest { Prompt = "Barco", Usage = "cover" }, USER_ID);

        await act.Should().ThrowAsync<ServiceUnavailableException>();
        _ai.VerifyNoOtherCalls();
    }

    [Fact]
    public async Task GenerateImage_WithInvalidUsage_ShouldThrowValidation()
    {
        var act = () => CreateSut().GenerateImageAsync(new AiImageRequest { Prompt = "Barco", Usage = "avatar" }, USER_ID);

        await act.Should().ThrowAsync<ValidationException>();
    }

    [Fact]
    public async Task GenerateImage_ShouldStoreThroughNewsImageService_AndRecord()
    {
        _ai.Setup(a => a.GenerateImageAsync("Barco de pesca", It.IsAny<CancellationToken>()))
            .ReturnsAsync(new AiImageData { Bytes = new byte[] { 1, 2 }, ContentType = "image/jpeg" });
        _images.Setup(i => i.UploadAsync(It.IsAny<Stream>(), "image/jpeg", "ia.jpg", "content", It.IsAny<CancellationToken>()))
            .ReturnsAsync(new NewsImageResult { Key = "k", Url = "https://cdn/k" });

        var result = await CreateSut().GenerateImageAsync(new AiImageRequest { Prompt = "Barco de pesca", Usage = "Content" }, USER_ID);

        result.Url.Should().Be("https://cdn/k");
        _recorded.Should().ContainSingle(g => g.Kind == AiGenerationKind.Image && g.Success && g.ImageKey == "k");
    }

    [Fact]
    public async Task Review_ShouldReturnSanitizedProposal_WithoutSaving()
    {
        _articles.Setup(a => a.GetByIdAsync(99)).ReturnsAsync(new ArticleInfo { ArticleId = 99, Title = "Titlo", Content = "<p>Txto</p>" });
        ReturnsJson("""{"title":"Título","summary":"Resumo","content":"<p>Texto</p><script>x</script>"}""");

        var result = await CreateSut().ReviewArticleAsync(99, new AiReviewRequest(), USER_ID);

        result.Title.Should().Be("Título");
        result.Content.Should().Be("<p>Texto</p>");
        _articles.Verify(a => a.UpdateAsync(It.IsAny<long>(), It.IsAny<ArticleUpdateInfo>()), Times.Never);
        _recorded.Should().ContainSingle(g => g.Kind == AiGenerationKind.Review && g.Success && g.ArticleId == 99);
    }

    [Fact]
    public async Task Status_ShouldReportDisabledImages_WhenStorageIsOff()
    {
        _usedToday = 5;

        var status = await CreateSut(withS3: false).GetStatusAsync(USER_ID);

        status.TextEnabled.Should().BeTrue();
        status.ImageEnabled.Should().BeFalse();
        status.TextRemaining.Should().Be(15);
        status.ImageRemaining.Should().Be(0);
    }
}
