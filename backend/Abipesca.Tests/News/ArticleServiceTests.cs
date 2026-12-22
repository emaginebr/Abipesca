using Abipesca.Application.Validators.News;
using Abipesca.Domain.Alerts.Services;
using Abipesca.Domain.Exceptions;
using Abipesca.Domain.Models;
using Abipesca.Domain.News;
using Abipesca.Domain.News.Services;
using Abipesca.DTO.News;
using Abipesca.Infra.Interfaces.AppServices;
using Abipesca.Infra.Interfaces.Repositories;
using FluentAssertions;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using static Abipesca.Tests.News.NewsTestData;

namespace Abipesca.Tests.News;

public class ArticleServiceTests
{
    private readonly Mock<INewsArticleRepository<Article>> _articles = new();
    private readonly Mock<INewsCategoryRepository<Category>> _categories = new();
    private readonly Mock<IRoleRepository<Role>> _roles = new();
    private readonly Mock<ITagService> _tags = new();
    private readonly Mock<ICategoryService> _categoryService = new();
    private readonly Mock<INewsImageService> _images = new();
    private readonly Mock<IHtmlSanitizerAppService> _sanitizer = new();
    private readonly Mock<IAlertService> _alerts = new();
    private readonly ArticleService _sut;
    private Article? _saved;

    public ArticleServiceTests()
    {
        _categories.Setup(c => c.ExistsAsync(1)).ReturnsAsync(true);
        _tags.Setup(t => t.ResolveAsync(It.IsAny<IEnumerable<string>?>())).ReturnsAsync(new List<Tag>());
        _sanitizer.Setup(s => s.Sanitize(It.IsAny<string?>())).Returns((string? h) => (h ?? "").Replace("<script>x</script>", ""));
        _sanitizer.Setup(s => s.ToPlainText(It.IsAny<string?>())).Returns((string? h) => (h ?? "").Replace("<p>", "").Replace("</p>", ""));
        _articles.Setup(a => a.ListSlugsWithPrefixAsync(It.IsAny<string>(), It.IsAny<long?>())).ReturnsAsync(new List<string>());
        _articles.Setup(a => a.InsertAsync(It.IsAny<Article>())).ReturnsAsync((Article a) =>
        {
            a.ArticleId = 99;
            _saved = a;
            return a;
        });
        _articles.Setup(a => a.UpdateAsync(It.IsAny<Article>())).ReturnsAsync((Article a) => a);
        _articles.Setup(a => a.GetByIdAsync(99)).ReturnsAsync(() => _saved);

        _sut = new ArticleService(_articles.Object, _categories.Object, _roles.Object, _tags.Object, _categoryService.Object,
            _images.Object, _sanitizer.Object, _alerts.Object, new ArticleInsertInfoValidator(), new ArticleUpdateInfoValidator(),
            new ArticleQueryValidator(), new PublicArticleQueryValidator(), new FixedTimeProvider(NOW),
            NullLogger<ArticleService>.Instance);
    }

    private static ArticleInsertInfo ValidInsert() => new()
    {
        Title = "Pesca no Rio",
        Content = "<p>Texto</p><script>x</script>",
        ContentType = (int)ContentType.Html,
        CategoryId = 1
    };

    [Fact]
    public async Task InsertAsync_ShouldCreateDraft_WithSessionAuthor_AndSanitizedContent()
    {
        var result = await _sut.InsertAsync(ValidInsert(), authorId: 7);

        result.Status.Should().Be((int)ArticleStatus.Draft);
        _saved!.AuthorId.Should().Be(7);
        _saved.Content.Should().Be("<p>Texto</p>");
        _saved.Slug.Should().Be("pesca-no-rio");
        _saved.Summary.Should().Be("Texto");
        _sanitizer.Verify(s => s.Sanitize(It.IsAny<string?>()), Times.Once);
    }

    [Fact]
    public async Task InsertAsync_ShouldAppendSuffix_WhenSlugIsTaken()
    {
        _articles.Setup(a => a.ListSlugsWithPrefixAsync("pesca-no-rio", null))
            .ReturnsAsync(new List<string> { "pesca-no-rio", "pesca-no-rio-2" });

        await _sut.InsertAsync(ValidInsert(), 7);

        _saved!.Slug.Should().Be("pesca-no-rio-3");
    }

    [Fact]
    public async Task InsertAsync_ShouldNotSanitizeMarkdown()
    {
        var info = ValidInsert();
        info.ContentType = (int)ContentType.Markdown;
        info.Content = "# Título\n\ntexto";

        await _sut.InsertAsync(info, 7);

        _saved!.Content.Should().Be("# Título\n\ntexto");
        _sanitizer.Verify(s => s.Sanitize(It.IsAny<string?>()), Times.Never);
    }

    [Fact]
    public async Task InsertAsync_ShouldRejectUnknownCategory()
    {
        var info = ValidInsert();
        info.CategoryId = 5;

        var act = () => _sut.InsertAsync(info, 7);

        await act.Should().ThrowAsync<ValidationException>();
        _articles.Verify(a => a.InsertAsync(It.IsAny<Article>()), Times.Never);
    }

    [Fact]
    public async Task InsertAsync_ShouldRejectUnknownRoles()
    {
        _roles.Setup(r => r.ListBySlugsAsync(It.IsAny<IEnumerable<string>>()))
            .ReturnsAsync(new List<Role> { new() { Slug = "associado" } });
        var info = ValidInsert();
        info.Roles = new List<string> { "associado", "fantasma" };

        var act = () => _sut.InsertAsync(info, 7);

        (await act.Should().ThrowAsync<ValidationException>()).Which.Errors.Should().Contain(e => e.Contains("fantasma"));
    }

    [Theory]
    [InlineData(0)]
    [InlineData(3)]
    public async Task InsertAsync_ShouldRejectInvalidContentType(int contentType)
    {
        var info = ValidInsert();
        info.ContentType = contentType;

        var act = () => _sut.InsertAsync(info, 7);

        await act.Should().ThrowAsync<FluentValidation.ValidationException>();
    }

    [Fact]
    public async Task InsertAsync_ShouldRejectMoreThanTenTags()
    {
        var info = ValidInsert();
        info.Tags = Enumerable.Range(1, 11).Select(i => $"tag {i}").ToList();

        var act = () => _sut.InsertAsync(info, 7);

        await act.Should().ThrowAsync<FluentValidation.ValidationException>();
    }

    [Fact]
    public async Task UpdateAsync_ShouldRejectSlugChange_AfterPublication()
    {
        var article = Article(5);
        _articles.Setup(a => a.GetByIdAsync(5)).ReturnsAsync(article);
        var info = new ArticleUpdateInfo
        {
            Title = "Novo", Slug = "outro-slug", Content = "<p>x</p>", ContentType = 1, CategoryId = 1
        };

        var act = () => _sut.UpdateAsync(5, info);

        await act.Should().ThrowAsync<ValidationException>();
        _articles.Verify(a => a.UpdateAsync(It.IsAny<Article>()), Times.Never);
    }

    [Fact]
    public async Task UpdateAsync_ShouldAllowSlugChange_WhileDraft()
    {
        var article = Article(5, ArticleStatus.Draft);
        _articles.Setup(a => a.GetByIdAsync(5)).ReturnsAsync(article);

        await _sut.UpdateAsync(5, new ArticleUpdateInfo
        {
            Title = "Novo", Slug = "Outro Slug", Content = "<p>x</p>", ContentType = 1, CategoryId = 1
        });

        article.Slug.Should().Be("outro-slug");
        article.Status.Should().Be(ArticleStatus.Draft);
    }

    [Fact]
    public async Task PublishAsync_ShouldScheduleFutureDate_AndRejectPastDate()
    {
        var draft = Article(5, ArticleStatus.Draft);
        _articles.Setup(a => a.GetByIdAsync(5)).ReturnsAsync(draft);

        var scheduled = await _sut.PublishAsync(5, NOW.AddDays(1));
        scheduled.Status.Should().Be((int)ArticleStatus.Scheduled);

        var past = Article(6, ArticleStatus.Draft);
        _articles.Setup(a => a.GetByIdAsync(6)).ReturnsAsync(past);
        var act = () => _sut.PublishAsync(6, NOW.AddDays(-1));
        await act.Should().ThrowAsync<ValidationException>();
    }

    [Theory]
    [InlineData(ArticleStatus.Published)]
    [InlineData(ArticleStatus.Archived)]
    [InlineData(ArticleStatus.Scheduled)]
    public async Task DeleteAsync_ShouldBeBlocked_UnlessDraftOrReview(ArticleStatus status)
    {
        _articles.Setup(a => a.GetByIdAsync(5)).ReturnsAsync(Article(5, status, NOW.AddDays(1)));

        var act = () => _sut.DeleteAsync(5);

        await act.Should().ThrowAsync<ConflictException>();
        _articles.Verify(a => a.DeleteAsync(It.IsAny<Article>()), Times.Never);
    }

    [Fact]
    public async Task GetPublicBySlugAsync_ShouldReturn404_WhenNotVisible()
    {
        _articles.Setup(a => a.GetVisibleBySlugAsync("restrito", null, NOW)).ReturnsAsync((Article?)null);

        var act = () => _sut.GetPublicBySlugAsync("restrito", null);

        await act.Should().ThrowAsync<NotFoundException>();
    }

    [Fact]
    public async Task GetPublicBySlugAsync_ShouldPassReaderRoles_ToTheVisibilityQuery()
    {
        var roles = new[] { "associado" };
        _articles.Setup(a => a.GetVisibleBySlugAsync("artigo-5", roles, NOW)).ReturnsAsync(Article(5));
        _images.Setup(i => i.GetUrlAsync(It.IsAny<string?>(), It.IsAny<CancellationToken>())).ReturnsAsync((string?)null);

        var result = await _sut.GetPublicBySlugAsync(" Artigo-5 ", roles);

        result.ArticleId.Should().Be(5);
    }

    [Fact]
    public async Task SearchPublicAsync_ShouldClampPaging_AndExpandCategory()
    {
        _categoryService.Setup(c => c.ExpandBySlugAsync("pesca")).ReturnsAsync(new long[] { 1, 2 });
        ArticleFilter? used = null;
        _articles.Setup(a => a.SearchVisibleAsync(It.IsAny<ArticleFilter>(), null, NOW))
            .Callback<ArticleFilter, IReadOnlyCollection<string>?, DateTime>((f, _, _) => used = f)
            .ReturnsAsync((new List<Article>(), 0));

        var result = await _sut.SearchPublicAsync(new PublicArticleQuery { Category = "pesca", Tag = "Rio", Page = 0, PageSize = 500 }, null);

        result.Page.Should().Be(1);
        result.PageSize.Should().Be(NewsSettings.MAX_PAGE_SIZE);
        used!.CategoryIds.Should().BeEquivalentTo(new[] { 1L, 2L });
        used.TagSlug.Should().Be("rio");
    }

    [Fact]
    public async Task SearchPublicAsync_ShouldRejectSearchTermShorterThanTwoChars()
    {
        var act = () => _sut.SearchPublicAsync(new PublicArticleQuery { Q = "a" }, null);

        await act.Should().ThrowAsync<FluentValidation.ValidationException>();
    }

    [Fact]
    public async Task PublishDueAsync_ShouldDelegateTheSingleUpdate_WithCurrentTime()
    {
        _articles.Setup(a => a.PublishDueAsync(NOW, It.IsAny<CancellationToken>())).ReturnsAsync(2);

        (await _sut.PublishDueAsync()).Should().Be(2);
    }
}
