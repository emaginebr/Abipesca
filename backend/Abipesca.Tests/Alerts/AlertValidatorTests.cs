using Abipesca.Application.Validators.Alerts;
using Abipesca.Domain.Alerts;
using Abipesca.DTO.Alerts;
using FluentAssertions;
using Xunit;

namespace Abipesca.Tests.Alerts;

public class AlertValidatorTests
{
    private readonly AlertInsertInfoValidator _validator = new();

    private static AlertInsertInfo Valid(AlertKind kind) => new()
    {
        Kind = (int)kind,
        Message = "Preço da tilápia subiu 4%",
        Icon = "trending-up",
        Color = "green",
        ArticleId = kind == AlertKind.Article ? 12 : null,
        ExternalUrl = kind == AlertKind.External ? "https://www.gov.br/mpa" : null
    };

    [Theory]
    [InlineData(AlertKind.Standalone)]
    [InlineData(AlertKind.Article)]
    [InlineData(AlertKind.External)]
    public void Valid_PerKind_ShouldPass(AlertKind kind) =>
        _validator.Validate(Valid(kind)).IsValid.Should().BeTrue();

    [Fact]
    public void Article_WithoutArticleId_ShouldFail()
    {
        var info = Valid(AlertKind.Article);
        info.ArticleId = null;
        _validator.Validate(info).Errors.Should().Contain(e => e.ErrorMessage == AlertInsertInfoValidator.ARTICLE_REQUIRED);
    }

    [Theory]
    [InlineData(null, AlertInsertInfoValidator.URL_REQUIRED)]
    [InlineData("http://inseguro.com", AlertInsertInfoValidator.URL_INVALID)]
    [InlineData("www.semprotocolo.com", AlertInsertInfoValidator.URL_INVALID)]
    [InlineData("javascript:alert(1)", AlertInsertInfoValidator.URL_INVALID)]
    public void External_WithInvalidUrl_ShouldFail(string? url, string expected)
    {
        var info = Valid(AlertKind.External);
        info.ExternalUrl = url;
        _validator.Validate(info).Errors.Should().Contain(e => e.ErrorMessage == expected);
    }

    [Fact]
    public void Standalone_IgnoresTargets_ShouldPass()
    {
        var info = Valid(AlertKind.Standalone);
        info.ExternalUrl = "não é url";
        _validator.Validate(info).IsValid.Should().BeTrue();
    }

    [Theory]
    [InlineData(0)]
    [InlineData(4)]
    public void UnknownKind_ShouldFail(int kind)
    {
        var info = Valid(AlertKind.Standalone);
        info.Kind = kind;
        _validator.Validate(info).Errors.Should().Contain(e => e.ErrorMessage == AlertInsertInfoValidator.KIND_INVALID);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("linha 1\nlinha 2")]
    public void InvalidMessage_ShouldFail(string message)
    {
        var info = Valid(AlertKind.Standalone);
        info.Message = message;
        _validator.Validate(info).IsValid.Should().BeFalse();
    }

    [Fact]
    public void MessageTooLong_ShouldFail()
    {
        var info = Valid(AlertKind.Standalone);
        info.Message = new string('a', AlertCatalog.MESSAGE_MAX_LENGTH + 1);
        _validator.Validate(info).IsValid.Should().BeFalse();
    }

    [Theory]
    [InlineData("rocket", "green")]
    [InlineData("trending-up", "purple")]
    public void IconOrColorOutsideCatalog_ShouldFail(string icon, string color)
    {
        var info = Valid(AlertKind.Standalone);
        info.Icon = icon;
        info.Color = color;
        _validator.Validate(info).IsValid.Should().BeFalse();
    }

    [Fact]
    public void Catalog_ShouldHaveTwelveIconsAndSixColors()
    {
        AlertCatalog.ICONS.Should().HaveCount(12).And.OnlyHaveUniqueItems();
        AlertCatalog.COLORS.Should().HaveCount(6).And.OnlyHaveUniqueItems();
        AlertCatalog.ICONS.Should().OnlyContain(i => _validator.Validate(new AlertInsertInfo
        {
            Kind = 1, Message = "x", Icon = i, Color = AlertCatalog.COLORS[0]
        }).IsValid);
    }

    [Fact]
    public void PushSubscription_RequiresHttpsEndpointAndKeys()
    {
        var validator = new PushSubscriptionInfoValidator();
        validator.Validate(new PushSubscriptionInfo
        {
            Endpoint = "https://fcm.googleapis.com/fcm/send/abc",
            Keys = new PushSubscriptionKeys { P256dh = "BNc", Auth = "tBH" }
        }).IsValid.Should().BeTrue();
        validator.Validate(new PushSubscriptionInfo { Endpoint = "http://x", Keys = new PushSubscriptionKeys() })
            .IsValid.Should().BeFalse();
    }
}
