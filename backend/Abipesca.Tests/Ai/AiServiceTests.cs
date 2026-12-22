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
    }

    private AiService CreateSut(string apiKey = "sk-test", bool withS3 = true) => new(
        _ai.Object, _generations.Object, _categories.Object, _images.Object, _sanitizer.Object,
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
    public void AiService_ShouldNotDependOnArticleService()
    {
        typeof(AiService).GetConstructors().SelectMany(c => c.GetParameters())
            .Should().NotContain(p => p.ParameterType == typeof(IArticleService));
    }

    [Fact]
    public async Task GenerateArticle_ShouldReturnProposal_WithSanitizedContentSlugCategoryAndNormalizedTags()
    {
        ReturnsJson("""{"title":"Feira de Pesca 2027","summary":"Resumo","content":"<p>Texto</p><script>x</script>","categoryId":5,"tags":["Pesca","pesca","x"]}""");

        var result = await CreateSut().GenerateArticleAsync(new AiArticleRequest { Prompt = "Feira de pesca" }, USER_ID);

        var proposal = result.Proposal;
        proposal.Title.Should().Be("Feira de Pesca 2027");
        proposal.Slug.Should().Be(SlugGenerator.Normalize("Feira de Pesca 2027", SlugGenerator.ARTICLE_MAX_LENGTH));
        proposal.Slug.Should().Be("feira-de-pesca-2027");
        proposal.Summary.Should().Be("Resumo");
        proposal.Content.Should().Be("<p>Texto</p>");
        proposal.CategoryId.Should().Be(5);
        proposal.Tags.Should().Equal("Pesca");
        proposal.CoverImageKey.Should().BeNull();
        proposal.CoverImageUrl.Should().BeNull();
        result.Warnings.Should().BeEmpty();
        _ai.Verify(a => a.GenerateImageAsync(It.IsAny<string>(), It.IsAny<CancellationToken>()), Times.Never);
        _recorded.Should().ContainSingle(g => g.Kind == AiGenerationKind.Article && g.Success && g.ArticleId == null);
    }

    [Fact]
    public async Task GenerateArticle_WithUnknownCategory_ShouldFallBackToFirstCategory()
    {
        ReturnsJson("```json\n{\"title\":\"Feira\",\"content\":\"<p>Texto</p>\",\"categoryId\":1234}\n```");

        var result = await CreateSut().GenerateArticleAsync(new AiArticleRequest { Prompt = "Feira de pesca" }, USER_ID);

        result.Proposal.CategoryId.Should().Be(3);
        result.Proposal.Summary.Should().BeNull();
    }

    [Fact]
    public async Task GenerateArticle_WithMoreTagsThanAllowed_ShouldLimitTags()
    {
        var tags = string.Join(",", Enumerable.Range(1, Tag.MAX_PER_ARTICLE + 5).Select(i => $"\"Tag {i}\""));
        ReturnsJson($$"""{"title":"Feira","content":"<p>Texto</p>","categoryId":3,"tags":[{{tags}}]}""");

        var result = await CreateSut().GenerateArticleAsync(new AiArticleRequest { Prompt = "Feira de pesca" }, USER_ID);

        result.Proposal.Tags.Should().HaveCount(Tag.MAX_PER_ARTICLE);
    }

    [Fact]
    public async Task GenerateArticle_WithTitleWithoutSlugChars_ShouldUseFallbackSlug()
    {
        ReturnsJson("""{"title":"!!!","content":"<p>Texto</p>","categoryId":3}""");

        var result = await CreateSut().GenerateArticleAsync(new AiArticleRequest { Prompt = "Feira de pesca" }, USER_ID);

        result.Proposal.Slug.Should().Be(ArticleService.FALLBACK_SLUG);
    }

    [Fact]
    public async Task GenerateArticle_WithInvalidJson_ShouldThrowExternal_AndRecordFailure()
    {
        ReturnsJson("isto não é json");

        var act = () => CreateSut().GenerateArticleAsync(new AiArticleRequest { Prompt = "Feira de pesca" }, USER_ID);

        await act.Should().ThrowAsync<ExternalServiceException>();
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
    public async Task GenerateArticle_WithCover_WhenImageFails_ShouldKeepProposalAndWarn()
    {
        ReturnsJson("""{"title":"Feira","content":"<p>Texto</p>","categoryId":3}""");
        _ai.Setup(a => a.GenerateImageAsync(It.IsAny<string>(), It.IsAny<CancellationToken>()))
            .ThrowsAsync(new AiProviderException("O provedor de IA respondeu 500."));

        var result = await CreateSut().GenerateArticleAsync(new AiArticleRequest { Prompt = "Feira de pesca", WithCover = true }, USER_ID);

        result.Proposal.Title.Should().Be("Feira");
        result.Proposal.CoverImageKey.Should().BeNull();
        result.Warnings.Should().ContainSingle().Which.Should().StartWith(AiService.COVER_FAILED);
        _recorded.Should().Contain(g => g.Kind == AiGenerationKind.Image && !g.Success);
    }

    [Fact]
    public async Task GenerateArticle_WithCover_WithoutStorage_ShouldWarnWithoutCallingImageProvider()
    {
        ReturnsJson("""{"title":"Feira","content":"<p>Texto</p>","categoryId":3}""");

        var result = await CreateSut(withS3: false).GenerateArticleAsync(new AiArticleRequest { Prompt = "Feira de pesca", WithCover = true }, USER_ID);

        result.Proposal.CoverImageKey.Should().BeNull();
        result.Warnings.Should().ContainSingle().Which.Should().Be(AiService.COVER_FAILED + " " + AiService.STORAGE_DISABLED);
        _ai.Verify(a => a.GenerateImageAsync(It.IsAny<string>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task GenerateArticle_WithCover_ShouldFillCoverKeyAndUrl()
    {
        ReturnsJson("""{"title":"Feira","content":"<p>Texto</p>","categoryId":3}""");
        _ai.Setup(a => a.GenerateImageAsync(It.IsAny<string>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new AiImageData { Bytes = new byte[] { 1 }, ContentType = "image/png" });
        _images.Setup(i => i.UploadAsync(It.IsAny<Stream>(), "image/png", "ia.png", INewsImageService.USAGE_COVER, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new NewsImageResult { Key = "abipesca/news/k.png", Url = "https://cdn/k.png" });

        var result = await CreateSut().GenerateArticleAsync(new AiArticleRequest { Prompt = "Feira de pesca", WithCover = true }, USER_ID);

        result.Proposal.CoverImageKey.Should().Be("abipesca/news/k.png");
        result.Proposal.CoverImageUrl.Should().Be("https://cdn/k.png");
        result.Warnings.Should().BeEmpty();
        _recorded.Should().ContainSingle(g => g.Kind == AiGenerationKind.Image && g.Success && g.ImageKey == "abipesca/news/k.png");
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
