namespace Abipesca.Infra.Interfaces.AppServices;

/// <summary>
/// Server-side HTML sanitization (HtmlSanitizer / Ganss.Xss) with the news allow-list:
/// tags p br h2 h3 h4 strong em u s blockquote code pre ul ol li a img figure figcaption table thead tbody
/// tr th td hr span; attributes href src alt title class target rel; schemes http https mailto.
/// &lt;img&gt; is kept only when src starts with S3:PublicBaseUrl (none when it is empty);
/// absolute links receive rel="noopener noreferrer nofollow".
/// </summary>
public interface IHtmlSanitizerAppService
{
    string Sanitize(string? html);

    /// <summary>Plain text of an HTML fragment (tags removed, script/style contents dropped, whitespace collapsed).</summary>
    string ToPlainText(string? html);
}
