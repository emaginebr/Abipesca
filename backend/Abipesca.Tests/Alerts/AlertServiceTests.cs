using Abipesca.Application.Validators.Alerts;
using Abipesca.Domain.Alerts;
using Abipesca.Domain.Alerts.Services;
using Abipesca.Domain.Exceptions;
using Abipesca.Domain.News;
using Abipesca.DTO.Alerts;
using Abipesca.DTO.Settings;
using Abipesca.Infra.Interfaces.AppServices;
using Abipesca.Infra.Interfaces.Repositories;
using Abipesca.Tests.News;
using FluentAssertions;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Moq;
using Xunit;
using static Abipesca.Tests.News.NewsTestData;

namespace Abipesca.Tests.Alerts;

public class AlertServiceTests
{
    private readonly Mock<IAlertRepository<Alert>> _alerts = new();
    private readonly Mock<IAlertReadRepository> _reads = new();
    private readonly Mock<IPushSubscriptionRepository<PushSubscription>> _subscriptions = new();
    private readonly Mock<INewsArticleRepository<Article>> _articles = new();
    private readonly Mock<INewsCategoryRepository<Category>> _categories = new();
    private readonly Mock<IWebPushAppService> _webPush = new();
    private readonly AlertService _sut;

    public AlertServiceTests()
    {
        _alerts.Setup(a => a.InsertAsync(It.IsAny<Alert>())).ReturnsAsync((Alert a) => { a.AlertId = 50; return a; });
        _alerts.Setup(a => a.UpdateAsync(It.IsAny<Alert>())).ReturnsAsync((Alert a) => a);
        _alerts.Setup(a => a.GetByIdAsync(50)).ReturnsAsync(() => new Alert { AlertId = 50, Status = AlertStatus.Published });
        _webPush.SetupGet(w => w.IsEnabled).Returns(true);
        _categories.Setup(c => c.ExistsAsync(4)).ReturnsAsync(true);
        _subscriptions.Setup(s => s.ListAsync(It.IsAny<long>(), It.IsAny<int>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<PushSubscription>());

        _sut = new AlertService(_alerts.Object, _reads.Object, _subscriptions.Object, _articles.Object, _categories.Object, _webPush.Object,
            new AlertInsertInfoValidator(), new ArticleAlertInsertInfoValidator(),
            Options.Create(new AlertsSettings()), Options.Create(new PushSettings()),
            new FixedTimeProvider(NOW), NullLogger<AlertService>.Instance);
    }

    private static ArticleAlertInsertInfo FormAlert() => new() { Message = "Nova portaria", Icon = "flag", Color = "navy" };

    private static Alert PendingArticleAlert(long articleId) => new()
    {
        AlertId = 7,
        Kind = AlertKind.Article,
        Source = AlertSource.Article,
        ArticleId = articleId,
        Message = "Nova portaria",
        Icon = "flag",
        Color = "navy",
        Status = AlertStatus.Pending
    };

    // ---------- category ----------

    [Fact]
    public async Task Insert_WithExistingCategory_ShouldStoreIt()
    {
        Alert? saved = null;
        _alerts.Setup(a => a.InsertAsync(It.IsAny<Alert>())).Callback((Alert a) => { a.AlertId = 50; saved = a; }).ReturnsAsync((Alert a) => a);

        await _sut.InsertAsync(new AlertInsertInfo { Kind = 1, Message = "Defeso", Icon = "calendar", Color = "yellow", CategoryId = 4 }, 3);

        saved!.CategoryId.Should().Be(4);
    }

    [Fact]
    public async Task Insert_WithUnknownCategory_ShouldThrowAndNotSave()
    {
        var act = () => _sut.InsertAsync(new AlertInsertInfo { Kind = 1, Message = "Defeso", Icon = "calendar", Color = "yellow", CategoryId = 99 }, 3);

        (await act.Should().ThrowAsync<ValidationException>()).WithMessage(AlertService.CATEGORY_NOT_FOUND);
        _alerts.Verify(a => a.InsertAsync(It.IsAny<Alert>()), Times.Never);
    }

    [Fact]
    public async Task Update_ShouldClearCategoryWhenNull()
    {
        var alert = new Alert { AlertId = 50, Kind = AlertKind.Standalone, Source = AlertSource.Manual, Status = AlertStatus.Published, CategoryId = 4 };
        _alerts.Setup(a => a.GetByIdAsync(50)).ReturnsAsync(alert);

        await _sut.UpdateAsync(50, new AlertInsertInfo { Kind = 1, Message = "Defeso", Icon = "calendar", Color = "yellow", CategoryId = null });

        alert.CategoryId.Should().BeNull();
    }

    [Fact]
    public async Task Update_ArticleFormAlert_ShouldChangeCategory()
    {
        var alert = PendingArticleAlert(11);
        alert.AlertId = 50;
        _alerts.Setup(a => a.GetByIdAsync(50)).ReturnsAsync(alert);

        await _sut.UpdateAsync(50, new AlertInsertInfo { Kind = 2, Message = "Nova portaria", Icon = "flag", Color = "navy", CategoryId = 4 });

        alert.CategoryId.Should().Be(4);
    }

    [Fact]
    public async Task UpsertForArticle_ShouldStoreCategory()
    {
        Alert? saved = null;
        _alerts.Setup(a => a.InsertAsync(It.IsAny<Alert>())).Callback((Alert a) => saved = a).ReturnsAsync((Alert a) => a);
        var info = FormAlert();
        info.CategoryId = 4;

        var result = await _sut.UpsertForArticleAsync(11, info, 3);

        saved!.CategoryId.Should().Be(4);
        result!.CategoryId.Should().Be(4);
    }

    [Fact]
    public async Task UpsertForArticle_WithUnknownCategory_ShouldThrow()
    {
        var info = FormAlert();
        info.CategoryId = 99;

        var act = () => _sut.UpsertForArticleAsync(11, info, 3);

        (await act.Should().ThrowAsync<ValidationException>()).WithMessage(AlertService.CATEGORY_NOT_FOUND);
    }

    [Fact]
    public async Task Search_ShouldPassCategoryFilter()
    {
        _alerts.Setup(a => a.SearchAsync(1, 20, 4)).ReturnsAsync((new List<Alert>(), 0));

        await _sut.SearchAsync(1, 20, 4);

        _alerts.Verify(a => a.SearchAsync(1, 20, 4), Times.Once);
    }

    [Fact]
    public void ToMemberInfo_ShouldExposeCategory()
    {
        var alert = new Alert
        {
            AlertId = 1, Kind = AlertKind.Standalone, Status = AlertStatus.Published, PublishedAt = NOW, CreatedAt = NOW,
            CategoryId = 4, Category = new Category { CategoryId = 4, Title = "Mercado" }
        };

        var info = alert.ToMemberInfo(null, null, NOW);

        info.Category!.Title.Should().Be("Mercado");
        info.Category.CategoryId.Should().Be(4);
        new Alert { CreatedAt = NOW }.ToMemberInfo(null, null, NOW).Category.Should().BeNull();
    }

    // ---------- manual create ----------

    [Fact]
    public async Task Insert_Standalone_ShouldBePublishedImmediately()
    {
        Alert? saved = null;
        _alerts.Setup(a => a.InsertAsync(It.IsAny<Alert>())).Callback((Alert a) => { a.AlertId = 50; saved = a; }).ReturnsAsync((Alert a) => a);

        await _sut.InsertAsync(new AlertInsertInfo { Kind = 1, Message = " Defeso começa ", Icon = "Calendar", Color = "yellow" }, 3);

        saved!.Status.Should().Be(AlertStatus.Published);
        saved.PublishedAt.Should().Be(NOW);
        saved.Source.Should().Be(AlertSource.Manual);
        saved.Message.Should().Be("Defeso começa");
        saved.Icon.Should().Be("calendar");
        saved.PushSentAt.Should().BeNull();
        saved.ArticleId.Should().BeNull();
    }

    [Theory]
    [InlineData(ArticleStatus.Draft)]
    [InlineData(ArticleStatus.Review)]
    [InlineData(ArticleStatus.Scheduled)]
    [InlineData(ArticleStatus.Archived)]
    public async Task Insert_ArticleKind_WithUnpublishedArticle_ShouldBeRejected(ArticleStatus status)
    {
        _articles.Setup(a => a.GetByIdAsync(12)).ReturnsAsync(Article(12, status, NOW.AddDays(1)));

        var act = () => _sut.InsertAsync(new AlertInsertInfo { Kind = 2, Message = "x", Icon = "info", Color = "blue", ArticleId = 12 }, 3);

        await act.Should().ThrowAsync<ValidationException>().WithMessage(AlertService.ARTICLE_NOT_PUBLISHED);
        _alerts.Verify(a => a.InsertAsync(It.IsAny<Alert>()), Times.Never);
    }

    [Fact]
    public async Task Insert_ArticleKind_WithMissingArticle_ShouldBeRejected()
    {
        var act = () => _sut.InsertAsync(new AlertInsertInfo { Kind = 2, Message = "x", Icon = "info", Color = "blue", ArticleId = 99 }, 3);
        await act.Should().ThrowAsync<ValidationException>().WithMessage(AlertService.ARTICLE_NOT_FOUND);
    }

    [Fact]
    public async Task Insert_ArticleKind_WithPublishedArticle_ShouldKeepTarget()
    {
        _articles.Setup(a => a.GetByIdAsync(12)).ReturnsAsync(Article(12));
        Alert? saved = null;
        _alerts.Setup(a => a.InsertAsync(It.IsAny<Alert>())).Callback((Alert a) => { a.AlertId = 50; saved = a; }).ReturnsAsync((Alert a) => a);

        await _sut.InsertAsync(new AlertInsertInfo
        {
            Kind = 2, Message = "x", Icon = "info", Color = "blue", ArticleId = 12, ExternalUrl = "https://ignorado.com"
        }, 3);

        saved!.ArticleId.Should().Be(12);
        saved.ExternalUrl.Should().BeNull();
    }

    [Fact]
    public async Task Insert_External_InvalidUrl_ShouldBeRejected()
    {
        var act = () => _sut.InsertAsync(new AlertInsertInfo { Kind = 3, Message = "x", Icon = "info", Color = "blue", ExternalUrl = "ftp://x" }, 3);
        await act.Should().ThrowAsync<FluentValidation.ValidationException>();
    }

    // ---------- edit / delete ----------

    [Fact]
    public async Task Update_PublishedAlert_ShouldNotResendNorChangePublication()
    {
        var sentAt = NOW.AddHours(-1);
        var alert = new Alert
        {
            AlertId = 50, Kind = AlertKind.Standalone, Source = AlertSource.Manual, Message = "old", Icon = "bell", Color = "gray",
            Status = AlertStatus.Published, PublishedAt = sentAt, PushSentAt = sentAt
        };
        _alerts.Setup(a => a.GetByIdAsync(50)).ReturnsAsync(alert);

        await _sut.UpdateAsync(50, new AlertInsertInfo { Kind = 3, Message = "novo", Icon = "info", Color = "blue", ExternalUrl = "https://gov.br" });

        alert.Message.Should().Be("novo");
        alert.Kind.Should().Be(AlertKind.External);
        alert.ExternalUrl.Should().Be("https://gov.br");
        alert.PublishedAt.Should().Be(sentAt);
        alert.PushSentAt.Should().Be(sentAt, "editing never re-sends the push");
    }

    [Fact]
    public async Task Update_ArticleSourceAlert_ShouldKeepKindAndArticle()
    {
        var alert = PendingArticleAlert(12);
        alert.AlertId = 50;
        _alerts.Setup(a => a.GetByIdAsync(50)).ReturnsAsync(alert);

        await _sut.UpdateAsync(50, new AlertInsertInfo { Kind = 1, Message = "ajustado", Icon = "megaphone", Color = "red" });

        alert.Kind.Should().Be(AlertKind.Article);
        alert.ArticleId.Should().Be(12);
        alert.Message.Should().Be("ajustado");
    }

    [Fact]
    public async Task Delete_Missing_ShouldThrowNotFound()
    {
        var act = () => _sut.DeleteAsync(404);
        await act.Should().ThrowAsync<NotFoundException>();
    }

    // ---------- article form ----------

    [Fact]
    public async Task UpsertForArticle_DraftArticle_ShouldCreatePendingAlert()
    {
        _articles.Setup(a => a.GetByIdAsync(12)).ReturnsAsync(Article(12, ArticleStatus.Draft));
        Alert? saved = null;
        _alerts.Setup(a => a.InsertAsync(It.IsAny<Alert>())).Callback((Alert a) => { a.AlertId = 50; saved = a; }).ReturnsAsync((Alert a) => a);

        var result = await _sut.UpsertForArticleAsync(12, FormAlert(), 3);

        saved!.Status.Should().Be(AlertStatus.Pending);
        saved.Source.Should().Be(AlertSource.Article);
        saved.Kind.Should().Be(AlertKind.Article);
        saved.PublishedAt.Should().BeNull();
        result!.Status.Should().Be((int)AlertStatus.Pending);
    }

    [Fact]
    public async Task UpsertForArticle_AlreadyPublishedArticle_ShouldPublishAtOnce()
    {
        _articles.Setup(a => a.GetByIdAsync(12)).ReturnsAsync(Article(12));
        Alert? saved = null;
        _alerts.Setup(a => a.InsertAsync(It.IsAny<Alert>())).Callback((Alert a) => { a.AlertId = 50; saved = a; }).ReturnsAsync((Alert a) => a);

        await _sut.UpsertForArticleAsync(12, FormAlert(), 3);

        saved!.Status.Should().Be(AlertStatus.Published);
        saved.PublishedAt.Should().Be(NOW);
    }

    [Fact]
    public async Task UpsertForArticle_ExistingPending_ShouldUpdateInsteadOfDuplicating()
    {
        var existing = PendingArticleAlert(12);
        _alerts.Setup(a => a.GetByArticleAsync(12)).ReturnsAsync(existing);
        _articles.Setup(a => a.GetByIdAsync(12)).ReturnsAsync(Article(12, ArticleStatus.Draft));

        await _sut.UpsertForArticleAsync(12, new ArticleAlertInsertInfo { Message = "Texto novo", Icon = "bell", Color = "red" }, 3);

        _alerts.Verify(a => a.InsertAsync(It.IsAny<Alert>()), Times.Never);
        _alerts.Verify(a => a.UpdateAsync(existing), Times.Once);
        existing.Message.Should().Be("Texto novo");
        existing.Status.Should().Be(AlertStatus.Pending);
    }

    [Fact]
    public async Task UpsertForArticle_AlreadyPublishedAlert_ReSave_ShouldNotCreateNorChange()
    {
        var existing = PendingArticleAlert(12);
        existing.Status = AlertStatus.Published;
        existing.PublishedAt = NOW.AddHours(-2);
        existing.PushSentAt = NOW.AddHours(-2);
        _alerts.Setup(a => a.GetByArticleAsync(12)).ReturnsAsync(existing);

        var result = await _sut.UpsertForArticleAsync(12, new ArticleAlertInsertInfo { Message = "Outro", Icon = "bell", Color = "red" }, 3);

        _alerts.Verify(a => a.InsertAsync(It.IsAny<Alert>()), Times.Never);
        _alerts.Verify(a => a.UpdateAsync(It.IsAny<Alert>()), Times.Never);
        existing.Message.Should().Be("Nova portaria");
        result!.Status.Should().Be((int)AlertStatus.Published);
    }

    [Fact]
    public async Task UpsertForArticle_Unchecked_ShouldRemovePendingAlert()
    {
        var existing = PendingArticleAlert(12);
        _alerts.Setup(a => a.GetByArticleAsync(12)).ReturnsAsync(existing);

        var result = await _sut.UpsertForArticleAsync(12, null, 3);

        result.Should().BeNull();
        _alerts.Verify(a => a.DeleteAsync(existing), Times.Once);
    }

    [Fact]
    public async Task UpsertForArticle_Unchecked_ShouldKeepPublishedAlert()
    {
        var existing = PendingArticleAlert(12);
        existing.Status = AlertStatus.Published;
        existing.PublishedAt = NOW;
        _alerts.Setup(a => a.GetByArticleAsync(12)).ReturnsAsync(existing);

        var result = await _sut.UpsertForArticleAsync(12, null, 3);

        result.Should().NotBeNull();
        _alerts.Verify(a => a.DeleteAsync(It.IsAny<Alert>()), Times.Never);
    }

    [Fact]
    public async Task UpsertForArticle_ConcurrentInsertConflict_ShouldReturnTheExistingOne()
    {
        var winner = PendingArticleAlert(12);
        _alerts.SetupSequence(a => a.GetByArticleAsync(12)).ReturnsAsync((Alert?)null).ReturnsAsync(winner);
        _alerts.Setup(a => a.InsertAsync(It.IsAny<Alert>())).ThrowsAsync(new ConflictException("dup"));

        var result = await _sut.UpsertForArticleAsync(12, FormAlert(), 3);

        result!.AlertId.Should().Be(7);
    }

    [Fact]
    public async Task ReleaseForArticle_WhenArticlePublished_ShouldPublishPendingAlert()
    {
        var existing = PendingArticleAlert(12);
        _alerts.Setup(a => a.GetByArticleAsync(12)).ReturnsAsync(existing);
        _articles.Setup(a => a.GetByIdAsync(12)).ReturnsAsync(Article(12, ArticleStatus.Published, NOW));

        await _sut.ReleaseForArticleAsync(12);

        existing.Status.Should().Be(AlertStatus.Published);
        existing.PublishedAt.Should().Be(NOW);
        existing.PushSentAt.Should().BeNull("the AlertsWorker sends the push");
        _alerts.Verify(a => a.UpdateAsync(existing), Times.Once);
    }

    [Fact]
    public async Task ReleaseForArticle_WhenArticleOnlyScheduled_ShouldKeepPending()
    {
        var existing = PendingArticleAlert(12);
        _alerts.Setup(a => a.GetByArticleAsync(12)).ReturnsAsync(existing);
        _articles.Setup(a => a.GetByIdAsync(12)).ReturnsAsync(Article(12, ArticleStatus.Scheduled, NOW.AddDays(1)));

        await _sut.ReleaseForArticleAsync(12);

        existing.Status.Should().Be(AlertStatus.Pending);
        _alerts.Verify(a => a.UpdateAsync(It.IsAny<Alert>()), Times.Never);
    }

    [Fact]
    public async Task ReleaseDue_ShouldDelegateToRepositoryWithNow()
    {
        _alerts.Setup(a => a.ReleaseDueAsync(NOW, It.IsAny<CancellationToken>())).ReturnsAsync(2);
        (await _sut.ReleaseDueAsync()).Should().Be(2);
    }

    // ---------- member feed ----------

    [Fact]
    public async Task MemberFeed_ShouldFlagNewAndUnavailableArticles()
    {
        var lastRead = NOW.AddHours(-3);
        var restricted = Article(20, ArticleStatus.Published, NOW.AddDays(-1), 1, "socio-ouro");
        var items = new List<Alert>
        {
            new() { AlertId = 3, Kind = AlertKind.Article, ArticleId = 20, Article = restricted, Message = "a", Icon = "info", Color = "blue",
                Status = AlertStatus.Published, PublishedAt = NOW.AddHours(-1) },
            new() { AlertId = 2, Kind = AlertKind.Article, ArticleId = 21, Article = Article(21, ArticleStatus.Draft), Message = "b", Icon = "info",
                Color = "blue", Status = AlertStatus.Published, PublishedAt = NOW.AddHours(-2) },
            new() { AlertId = 1, Kind = AlertKind.Standalone, Message = "c", Icon = "bell", Color = "gray",
                Status = AlertStatus.Published, PublishedAt = NOW.AddHours(-5) }
        };
        _reads.Setup(r => r.GetLastReadAtAsync(9)).ReturnsAsync(lastRead);
        _alerts.Setup(a => a.SearchPublishedAsync(NOW.AddDays(-90), NOW, 1, It.IsAny<int>())).ReturnsAsync((items, 3));
        _alerts.Setup(a => a.CountPublishedSinceAsync(NOW.AddDays(-90), lastRead, NOW)).ReturnsAsync(2);

        var page = await _sut.GetMemberFeedAsync(9, new[] { "associado" }, null, null);

        page.UnreadCount.Should().Be(2);
        page.LastReadAt.Should().Be(lastRead);
        page.Items.Select(i => i.IsNew).Should().Equal(true, true, false);
        page.Items[0].ArticleUnavailable.Should().BeTrue("role socio-ouro is required");
        page.Items[0].ArticleSlug.Should().BeNull();
        page.Items[1].ArticleUnavailable.Should().BeTrue("the article went back to draft");
        page.Items[2].ArticleUnavailable.Should().BeFalse();
    }

    [Fact]
    public async Task MemberFeed_ReaderWithRole_ShouldSeeArticleSlug()
    {
        var restricted = Article(20, ArticleStatus.Published, NOW.AddDays(-1), 1, "socio-ouro");
        var items = new List<Alert>
        {
            new() { AlertId = 3, Kind = AlertKind.Article, ArticleId = 20, Article = restricted, Message = "a", Icon = "info", Color = "blue",
                Status = AlertStatus.Published, PublishedAt = NOW.AddHours(-1) }
        };
        _alerts.Setup(a => a.SearchPublishedAsync(It.IsAny<DateTime>(), NOW, 1, It.IsAny<int>())).ReturnsAsync((items, 1));

        var page = await _sut.GetMemberFeedAsync(9, new[] { "socio-ouro" }, 1, 20);

        page.Items[0].ArticleUnavailable.Should().BeFalse();
        page.Items[0].ArticleSlug.Should().Be("artigo-20");
        page.Items[0].IsNew.Should().BeTrue("never read");
    }

    [Fact]
    public async Task MarkAllRead_ShouldStoreNow()
    {
        await _sut.MarkAllReadAsync(9);
        _reads.Verify(r => r.MarkReadAsync(9, NOW), Times.Once);
    }

    // ---------- push dispatch ----------

    private static PushSubscription Sub(long id) => new()
    {
        PushSubscriptionId = id, UserId = id, Endpoint = $"https://push.example/{id}", P256dh = "k", Auth = "a"
    };

    [Fact]
    public async Task Dispatch_ShouldSendOnlyWhenClaimWins()
    {
        _alerts.Setup(a => a.ListPushPendingIdsAsync(It.IsAny<int>(), It.IsAny<CancellationToken>())).ReturnsAsync(new List<long> { 1, 2 });
        _alerts.Setup(a => a.TryClaimPushAsync(1, NOW, It.IsAny<CancellationToken>())).ReturnsAsync(true);
        _alerts.Setup(a => a.TryClaimPushAsync(2, NOW, It.IsAny<CancellationToken>())).ReturnsAsync(false); // other replica won
        _alerts.Setup(a => a.GetForPushAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(new Alert
        {
            AlertId = 1, Kind = AlertKind.Standalone, Message = "m", Status = AlertStatus.Published, PublishedAt = NOW
        });
        _subscriptions.Setup(s => s.ListAsync(0, It.IsAny<int>(), It.IsAny<CancellationToken>())).ReturnsAsync(new List<PushSubscription> { Sub(10) });
        _webPush.Setup(w => w.SendAsync(It.IsAny<WebPushTarget>(), It.IsAny<PushNotificationPayload>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(WebPushResult.Sent);

        var dispatched = await _sut.DispatchPendingPushAsync();

        dispatched.Should().Be(1);
        _alerts.Verify(a => a.GetForPushAsync(2, It.IsAny<CancellationToken>()), Times.Never);
        _webPush.Verify(w => w.SendAsync(It.IsAny<WebPushTarget>(),
            It.Is<PushNotificationPayload>(p => p.AlertId == 1 && p.Url == "/app/alerts" && p.Tag == "alert-1" && p.Title == "ABIPESCA"),
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task Dispatch_GoneSubscription_ShouldBeRemoved()
    {
        _alerts.Setup(a => a.ListPushPendingIdsAsync(It.IsAny<int>(), It.IsAny<CancellationToken>())).ReturnsAsync(new List<long> { 1 });
        _alerts.Setup(a => a.TryClaimPushAsync(1, NOW, It.IsAny<CancellationToken>())).ReturnsAsync(true);
        _alerts.Setup(a => a.GetForPushAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(new Alert
        {
            AlertId = 1, Kind = AlertKind.External, ExternalUrl = "https://gov.br/x", Message = "m", Status = AlertStatus.Published, PublishedAt = NOW
        });
        _subscriptions.Setup(s => s.ListAsync(0, It.IsAny<int>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<PushSubscription> { Sub(10), Sub(11), Sub(12) });
        _webPush.Setup(w => w.SendAsync(It.Is<WebPushTarget>(t => t.Endpoint.EndsWith("/10")), It.IsAny<PushNotificationPayload>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(WebPushResult.Sent);
        _webPush.Setup(w => w.SendAsync(It.Is<WebPushTarget>(t => t.Endpoint.EndsWith("/11")), It.IsAny<PushNotificationPayload>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(WebPushResult.Gone);
        _webPush.Setup(w => w.SendAsync(It.Is<WebPushTarget>(t => t.Endpoint.EndsWith("/12")), It.IsAny<PushNotificationPayload>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(WebPushResult.Failed);

        await _sut.DispatchPendingPushAsync();

        _subscriptions.Verify(s => s.DeleteByIdsAsync(It.Is<IReadOnlyCollection<long>>(ids => ids.SequenceEqual(new long[] { 11 })),
            It.IsAny<CancellationToken>()), Times.Once);
        _subscriptions.Verify(s => s.MarkSuccessAsync(It.Is<IReadOnlyCollection<long>>(ids => ids.SequenceEqual(new long[] { 10 })),
            NOW, It.IsAny<CancellationToken>()), Times.Once);
        _webPush.Verify(w => w.SendAsync(It.IsAny<WebPushTarget>(),
            It.Is<PushNotificationPayload>(p => p.Url == "https://gov.br/x"), It.IsAny<CancellationToken>()), Times.Exactly(3));
    }

    [Fact]
    public async Task Dispatch_PushDisabled_ShouldNotClaimNorSend()
    {
        _webPush.SetupGet(w => w.IsEnabled).Returns(false);

        (await _sut.DispatchPendingPushAsync()).Should().Be(0);

        _alerts.Verify(a => a.ListPushPendingIdsAsync(It.IsAny<int>(), It.IsAny<CancellationToken>()), Times.Never);
        _alerts.Verify(a => a.TryClaimPushAsync(It.IsAny<long>(), It.IsAny<DateTime>(), It.IsAny<CancellationToken>()), Times.Never);
        _webPush.Verify(w => w.SendAsync(It.IsAny<WebPushTarget>(), It.IsAny<PushNotificationPayload>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task Dispatch_StaleAlert_ShouldBeClaimedButNotSent()
    {
        _alerts.Setup(a => a.ListPushPendingIdsAsync(It.IsAny<int>(), It.IsAny<CancellationToken>())).ReturnsAsync(new List<long> { 1 });
        _alerts.Setup(a => a.TryClaimPushAsync(1, NOW, It.IsAny<CancellationToken>())).ReturnsAsync(true);
        _alerts.Setup(a => a.GetForPushAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(new Alert
        {
            AlertId = 1, Kind = AlertKind.Standalone, Message = "m", Status = AlertStatus.Published, PublishedAt = NOW.AddDays(-3)
        });

        (await _sut.DispatchPendingPushAsync()).Should().Be(0);
        _webPush.Verify(w => w.SendAsync(It.IsAny<WebPushTarget>(), It.IsAny<PushNotificationPayload>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Theory]
    [InlineData(AlertKind.Article, "artigo-12", null, "/app/news/artigo-12")]
    [InlineData(AlertKind.Standalone, null, null, "/app/alerts")]
    [InlineData(AlertKind.External, null, "https://gov.br/mpa", "https://gov.br/mpa")]
    public void BuildTargetUrl_PerKind(AlertKind kind, string? slug, string? url, string expected)
    {
        var alert = new Alert
        {
            Kind = kind,
            ExternalUrl = url,
            Article = slug == null ? null : new Article { Slug = slug }
        };
        AlertService.BuildTargetUrl(alert, "/app").Should().Be(expected);
    }
}
