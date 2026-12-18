using Abipesca.DTO.Settings;
using Abipesca.Infra.AppServices;
using FluentAssertions;
using Microsoft.Extensions.Options;

namespace Abipesca.Tests.News;

public class HtmlSanitizerAppServiceTests
{
    private const string PUBLIC_BASE = "https://cdn.abipesca.org";

    private static HtmlSanitizerAppService CreateSut(string? publicBaseUrl = PUBLIC_BASE) =>
        new(Options.Create(new S3Settings { PublicBaseUrl = publicBaseUrl ?? string.Empty }));

    [Fact]
    public void Sanitize_ShouldRemoveScriptTags()
    {
        var result = CreateSut().Sanitize("<p>Olá</p><script>alert(1)</script>");

        result.Should().Be("<p>Olá</p>");
    }

    [Fact]
    public void Sanitize_ShouldRemoveEventHandlerAttributes()
    {
        var result = CreateSut().Sanitize("<p onclick=\"alert(1)\" onmouseover='x()'>texto</p>");

        result.Should().NotContainEquivalentOf("onclick").And.NotContainEquivalentOf("onmouseover");
        result.Should().Contain("texto");
    }

    [Theory]
    [InlineData("<a href=\"javascript:alert(1)\">x</a>")]
    [InlineData("<a href=\"JaVaScRiPt:alert(1)\">x</a>")]
    [InlineData("<a href=\"data:text/html;base64,PHNjcmlwdD4=\">x</a>")]
    public void Sanitize_ShouldRemoveDangerousSchemes(string html)
    {
        var result = CreateSut().Sanitize(html);

        result.Should().NotContainEquivalentOf("javascript:").And.NotContainEquivalentOf("data:");
    }

    [Theory]
    [InlineData("<iframe src=\"https://evil.com\"></iframe>")]
    [InlineData("<style>body{display:none}</style>")]
    [InlineData("<object data=\"x\"></object>")]
    public void Sanitize_ShouldRemoveTagsOutsideTheAllowList(string html)
    {
        CreateSut().Sanitize(html).Should().BeEmpty();
    }

    [Fact]
    public void Sanitize_ShouldRemoveInlineStyles()
    {
        CreateSut().Sanitize("<p style=\"color:red\">x</p>").Should().Be("<p>x</p>");
    }

    [Fact]
    public void Sanitize_ShouldRemoveExternalImages()
    {
        var result = CreateSut().Sanitize("<p>a</p><img src=\"https://evil.com/x.png\"><img src=\"/local.png\">");

        result.Should().NotContain("<img");
    }

    [Fact]
    public void Sanitize_ShouldKeepImagesFromThePublicS3Domain()
    {
        var result = CreateSut().Sanitize($"<img src=\"{PUBLIC_BASE}/abipesca/news/2026/12/a.png\" alt=\"peixe\" onerror=\"x()\">");

        result.Should().Contain($"src=\"{PUBLIC_BASE}/abipesca/news/2026/12/a.png\"").And.Contain("alt=\"peixe\"");
        result.Should().NotContain("onerror");
    }

    [Fact]
    public void Sanitize_ShouldNotAcceptLookAlikeDomains()
    {
        var result = CreateSut().Sanitize($"<img src=\"{PUBLIC_BASE}.evil.com/a.png\">");

        result.Should().NotContain("<img");
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    public void Sanitize_ShouldRemoveAllImages_WhenPublicBaseUrlIsEmpty(string? publicBaseUrl)
    {
        var result = CreateSut(publicBaseUrl).Sanitize($"<img src=\"{PUBLIC_BASE}/a.png\"><p>x</p>");

        result.Should().Be("<p>x</p>");
    }

    [Fact]
    public void Sanitize_ShouldAddSafeRel_ToExternalLinks()
    {
        var result = CreateSut().Sanitize("<a href=\"https://site.com\" target=\"_blank\" rel=\"opener\">x</a>");

        result.Should().Contain("rel=\"noopener noreferrer nofollow\"").And.Contain("target=\"_blank\"");
        result.Should().NotContain("rel=\"opener\"");
    }

    [Fact]
    public void Sanitize_ShouldKeepAllowedStructure()
    {
        const string html = "<h2>Título</h2><p><strong>a</strong> <em>b</em></p><ul><li>1</li></ul><blockquote>c</blockquote>";

        CreateSut().Sanitize(html).Should().Be(html);
    }

    [Fact]
    public void Sanitize_ShouldKeepOnlyEditorClasses()
    {
        var result = CreateSut().Sanitize("<p class=\"ql-align-center evil\">x</p>");

        result.Should().Be("<p class=\"ql-align-center\">x</p>");
    }

    [Fact]
    public void ToPlainText_ShouldStripTags_AndScriptContent()
    {
        CreateSut().ToPlainText("<p>Olá <b>mundo</b></p><script>alert(1)</script>").Should().Be("Olá mundo");
    }
}
