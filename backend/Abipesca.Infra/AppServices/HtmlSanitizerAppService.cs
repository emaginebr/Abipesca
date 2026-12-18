using System.Text.RegularExpressions;
using Abipesca.DTO.Settings;
using Abipesca.Infra.Interfaces.AppServices;
using AngleSharp.Css.Dom;
using AngleSharp.Dom;
using AngleSharp.Html.Parser;
using Ganss.Xss;
using Microsoft.Extensions.Options;

namespace Abipesca.Infra.AppServices;

/// <summary>
/// News HTML sanitizer (Ganss.Xss). Allow-list only: everything else (script, iframe, style, on*,
/// javascript:, data:) is removed. Images survive only from the project's public S3 domain.
/// </summary>
public class HtmlSanitizerAppService : IHtmlSanitizerAppService
{
    public static readonly IReadOnlyList<string> ALLOWED_TAGS = new[]
    {
        "p", "br", "h2", "h3", "h4", "strong", "em", "u", "s", "blockquote", "code", "pre", "ul", "ol", "li",
        "a", "img", "figure", "figcaption", "table", "thead", "tbody", "tr", "th", "td", "hr", "span"
    };

    public static readonly IReadOnlyList<string> ALLOWED_ATTRIBUTES = new[]
    {
        "href", "src", "alt", "title", "class", "target", "rel"
    };

    public static readonly IReadOnlyList<string> ALLOWED_SCHEMES = new[] { "http", "https", "mailto" };

    /// <summary>Only classes produced by the rich-text editor (Quill: ql-align-*, ql-indent-*, ql-size-*...).</summary>
    public const string EDITOR_CLASS_PREFIX = "ql-";

    public const string EXTERNAL_LINK_REL = "noopener noreferrer nofollow";

    private static readonly Regex WHITESPACE = new(@"\s+", RegexOptions.Compiled);

    private readonly HtmlSanitizer _sanitizer;
    private readonly string? _publicImagePrefix;

    public HtmlSanitizerAppService(IOptions<S3Settings> s3Settings)
    {
        var publicBase = s3Settings.Value.PublicBaseUrl?.Trim();
        _publicImagePrefix = string.IsNullOrEmpty(publicBase) ? null : publicBase.TrimEnd('/') + "/";

        var options = new HtmlSanitizerOptions
        {
            AllowedTags = new HashSet<string>(ALLOWED_TAGS, StringComparer.OrdinalIgnoreCase),
            AllowedAttributes = new HashSet<string>(ALLOWED_ATTRIBUTES, StringComparer.OrdinalIgnoreCase),
            AllowedSchemes = new HashSet<string>(ALLOWED_SCHEMES, StringComparer.OrdinalIgnoreCase),
            UriAttributes = new HashSet<string>(new[] { "href", "src" }, StringComparer.OrdinalIgnoreCase),
            AllowedCssProperties = new HashSet<string>(StringComparer.OrdinalIgnoreCase),
            AllowedAtRules = new HashSet<CssRuleType>()
        };
        _sanitizer = new HtmlSanitizer(options) { KeepChildNodes = false };
        _sanitizer.PostProcessDom += (_, e) => PostProcess(e.Document);
    }

    public string Sanitize(string? html)
    {
        if (string.IsNullOrWhiteSpace(html))
            return string.Empty;
        return _sanitizer.Sanitize(html).Trim();
    }

    public string ToPlainText(string? html)
    {
        if (string.IsNullOrWhiteSpace(html))
            return string.Empty;
        var document = new HtmlParser().ParseDocument("<body>" + html + "</body>");
        foreach (var node in document.QuerySelectorAll("script, style, noscript, template, iframe, object").ToList())
            node.Remove();
        // line breaks between blocks become spaces
        var text = document.Body?.TextContent ?? string.Empty;
        return WHITESPACE.Replace(text, " ").Trim();
    }

    private void PostProcess(IParentNode document)
    {
        foreach (var img in document.QuerySelectorAll("img").ToList())
        {
            var src = img.GetAttribute("src")?.Trim();
            if (_publicImagePrefix == null || string.IsNullOrEmpty(src) ||
                !src.StartsWith(_publicImagePrefix, StringComparison.OrdinalIgnoreCase))
                img.Remove();
        }

        foreach (var link in document.QuerySelectorAll("a").ToList())
        {
            var target = link.GetAttribute("target");
            if (target != null && !string.Equals(target.Trim(), "_blank", StringComparison.OrdinalIgnoreCase))
                link.RemoveAttribute("target");

            var href = link.GetAttribute("href")?.Trim() ?? string.Empty;
            var isExternal = href.StartsWith("http://", StringComparison.OrdinalIgnoreCase) ||
                             href.StartsWith("https://", StringComparison.OrdinalIgnoreCase) ||
                             href.StartsWith("//", StringComparison.Ordinal);
            if (isExternal || link.HasAttribute("target"))
                link.SetAttribute("rel", EXTERNAL_LINK_REL);
            else
                link.RemoveAttribute("rel");
        }

        // keep only the rich-text editor classes (ql-*)
        foreach (var element in document.QuerySelectorAll("[class]").ToList())
        {
            var kept = element.ClassList
                .Where(c => c.StartsWith(EDITOR_CLASS_PREFIX, StringComparison.OrdinalIgnoreCase))
                .ToList();
            if (kept.Count == 0)
                element.RemoveAttribute("class");
            else
                element.SetAttribute("class", string.Join(' ', kept));
        }
    }
}
