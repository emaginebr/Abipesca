using System.Net;
using System.Security.Cryptography;
using Abipesca.Domain.Alerts.Services;
using Abipesca.DTO.Alerts;
using Abipesca.DTO.Settings;
using Abipesca.Infra.AppServices;
using Abipesca.Infra.Interfaces.AppServices;
using Abipesca.Infra.Interfaces.Repositories;
using Abipesca.Domain.Alerts;
using Abipesca.Tests.News;
using FluentAssertions;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Moq;
using Xunit;
using static Abipesca.Tests.News.NewsTestData;

namespace Abipesca.Tests.Alerts;

public class WebPushAppServiceTests
{
    private sealed class StubHandler : HttpMessageHandler
    {
        private readonly HttpStatusCode _status;
        public int Calls { get; private set; }
        public HttpRequestMessage? LastRequest { get; private set; }
        public StubHandler(HttpStatusCode status) => _status = status;

        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            Calls++;
            LastRequest = request;
            return Task.FromResult(new HttpResponseMessage(_status) { RequestMessage = request });
        }
    }

    private sealed class StubFactory : IHttpClientFactory
    {
        private readonly HttpMessageHandler _handler;
        public StubFactory(HttpMessageHandler handler) => _handler = handler;
        public HttpClient CreateClient(string name) => new(_handler, disposeHandler: false);
    }

    private static string B64Url(byte[] bytes) =>
        Convert.ToBase64String(bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_');

    /// <summary>(public uncompressed 65 bytes, private 32 bytes) as base64url, like web-push key pairs.</summary>
    private static (string Public, string Private) NewP256KeyPair()
    {
        using var ecdh = ECDiffieHellman.Create(ECCurve.NamedCurves.nistP256);
        var p = ecdh.ExportParameters(true);
        var publicKey = new byte[65];
        publicKey[0] = 0x04;
        p.Q.X!.CopyTo(publicKey, 1);
        p.Q.Y!.CopyTo(publicKey, 33);
        return (B64Url(publicKey), B64Url(p.D!));
    }

    private static WebPushTarget Target()
    {
        var (clientPublic, _) = NewP256KeyPair();
        return new WebPushTarget("https://push.example.com/send/device-1", clientPublic, B64Url(RandomNumberGenerator.GetBytes(16)));
    }

    private static PushNotificationPayload Payload() => new()
    {
        Title = "ABIPESCA", Body = "Mensagem", Url = "/app/alerts", AlertId = 1, Tag = "alert-1"
    };

    private static (WebPushAppService Service, StubHandler Handler) Build(HttpStatusCode status, string? publicKey, string? privateKey)
    {
        var handler = new StubHandler(status);
        var settings = new PushSettings
        {
            VapidPublicKey = publicKey ?? string.Empty,
            VapidPrivateKey = privateKey ?? string.Empty,
            Subject = "mailto:contato@abipesca.com.br"
        };
        return (new WebPushAppService(Options.Create(settings), new StubFactory(handler), NullLogger<WebPushAppService>.Instance), handler);
    }

    [Theory]
    [InlineData(null, "priv")]
    [InlineData("pub", null)]
    [InlineData("", "")]
    public async Task MissingKey_ShouldBeDisabledAndSendNothing(string? publicKey, string? privateKey)
    {
        var (sut, handler) = Build(HttpStatusCode.Created, publicKey, privateKey);

        sut.IsEnabled.Should().BeFalse();
        sut.PublicKey.Should().BeNull();
        (await sut.SendAsync(Target(), Payload())).Should().Be(WebPushResult.Disabled);
        handler.Calls.Should().Be(0);
    }

    [Fact]
    public void MissingPrivateKey_PushConfig_ShouldReportDisabled()
    {
        var (sut, _) = Build(HttpStatusCode.Created, "BPublic", null);
        var service = new PushSubscriptionService(Mock.Of<IPushSubscriptionRepository<PushSubscription>>(), sut,
            new Abipesca.Application.Validators.Alerts.PushSubscriptionInfoValidator(), new FixedTimeProvider(NOW));

        var config = service.GetConfig();

        config.Enabled.Should().BeFalse();
        config.VapidPublicKey.Should().BeNull();
    }

    [Fact]
    public async Task Created_ShouldReturnSentWithVapidHeader()
    {
        var (publicKey, privateKey) = NewP256KeyPair();
        var (sut, handler) = Build(HttpStatusCode.Created, publicKey, privateKey);

        sut.PublicKey.Should().Be(publicKey);
        (await sut.SendAsync(Target(), Payload())).Should().Be(WebPushResult.Sent);
        handler.Calls.Should().Be(1);
        handler.LastRequest!.Headers.Authorization!.Scheme.Should().Be("vapid");
        handler.LastRequest.Content!.Headers.ContentEncoding.Should().Contain("aes128gcm");
    }

    [Theory]
    [InlineData(HttpStatusCode.Gone)]
    [InlineData(HttpStatusCode.NotFound)]
    public async Task GoneOrNotFound_ShouldReturnGone(HttpStatusCode status)
    {
        var (publicKey, privateKey) = NewP256KeyPair();
        var (sut, _) = Build(status, publicKey, privateKey);

        (await sut.SendAsync(Target(), Payload())).Should().Be(WebPushResult.Gone);
    }

    [Theory]
    [InlineData(HttpStatusCode.BadRequest)]
    [InlineData(HttpStatusCode.TooManyRequests)]
    [InlineData(HttpStatusCode.InternalServerError)]
    public async Task OtherFailures_ShouldReturnFailedWithoutThrowing(HttpStatusCode status)
    {
        var (publicKey, privateKey) = NewP256KeyPair();
        var (sut, _) = Build(status, publicKey, privateKey);

        (await sut.SendAsync(Target(), Payload())).Should().Be(WebPushResult.Failed);
    }

    [Fact]
    public async Task InvalidSubscriptionKeys_ShouldReturnFailed()
    {
        var (publicKey, privateKey) = NewP256KeyPair();
        var (sut, handler) = Build(HttpStatusCode.Created, publicKey, privateKey);

        (await sut.SendAsync(new WebPushTarget("https://push.example.com/x", "not-a-key", "x"), Payload()))
            .Should().Be(WebPushResult.Failed);
        handler.Calls.Should().Be(0);
    }

    [Fact]
    public async Task Subscribe_ShouldUpsertByEndpointForCurrentUser()
    {
        var repository = new Mock<IPushSubscriptionRepository<PushSubscription>>();
        var service = new PushSubscriptionService(repository.Object, Mock.Of<IWebPushAppService>(),
            new Abipesca.Application.Validators.Alerts.PushSubscriptionInfoValidator(), new FixedTimeProvider(NOW));

        await service.SubscribeAsync(42, new PushSubscriptionInfo
        {
            Endpoint = " https://fcm.googleapis.com/fcm/send/abc ",
            Keys = new PushSubscriptionKeys { P256dh = "BKey", Auth = "auth" }
        }, "Mozilla/5.0");

        repository.Verify(r => r.UpsertAsync(It.Is<PushSubscription>(s =>
            s.UserId == 42 && s.Endpoint == "https://fcm.googleapis.com/fcm/send/abc" && s.P256dh == "BKey" && s.CreatedAt == NOW)), Times.Once);
    }

    [Fact]
    public async Task Unsubscribe_EmptyEndpoint_ShouldBeNoOp()
    {
        var repository = new Mock<IPushSubscriptionRepository<PushSubscription>>();
        var service = new PushSubscriptionService(repository.Object, Mock.Of<IWebPushAppService>(),
            new Abipesca.Application.Validators.Alerts.PushSubscriptionInfoValidator(), new FixedTimeProvider(NOW));

        await service.UnsubscribeAsync(42, new PushUnsubscribeInfo { Endpoint = " " });

        repository.Verify(r => r.DeleteAsync(It.IsAny<long>(), It.IsAny<string>()), Times.Never);
    }
}
