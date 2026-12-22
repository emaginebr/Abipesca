using Abipesca.Domain.Alerts;
using Abipesca.DTO.Alerts;
using FluentValidation;

namespace Abipesca.Application.Validators.Alerts;

/// <summary>Shared rules for message, icon and color (manual alerts and the article-form alert).</summary>
internal static class AlertContentRules
{
    public const string MESSAGE_REQUIRED = "A mensagem do alerta é obrigatória.";
    public static readonly string MESSAGE_TOO_LONG = $"A mensagem do alerta deve ter no máximo {AlertCatalog.MESSAGE_MAX_LENGTH} caracteres.";
    public const string MESSAGE_SINGLE_LINE = "A mensagem do alerta deve ter uma única linha.";
    public const string ICON_INVALID = "Ícone do alerta inválido.";
    public const string COLOR_INVALID = "Cor do alerta inválida.";

    public static void Apply<T>(AbstractValidator<T> validator,
        System.Linq.Expressions.Expression<Func<T, string>> message,
        System.Linq.Expressions.Expression<Func<T, string>> icon,
        System.Linq.Expressions.Expression<Func<T, string>> color)
    {
        validator.RuleFor(message)
            .Must(m => !string.IsNullOrWhiteSpace(m)).WithMessage(MESSAGE_REQUIRED)
            .Must(m => m == null || AlertCatalog.NormalizeMessage(m).Length <= AlertCatalog.MESSAGE_MAX_LENGTH).WithMessage(MESSAGE_TOO_LONG)
            .Must(m => m == null || (!m.Contains('\n') && !m.Contains('\r'))).WithMessage(MESSAGE_SINGLE_LINE);
        validator.RuleFor(icon).Must(AlertCatalog.IsIcon).WithMessage(ICON_INVALID);
        validator.RuleFor(color).Must(AlertCatalog.IsColor).WithMessage(COLOR_INVALID);
    }
}

/// <summary>Editor create/update body. Article existence/publication is checked by the service.</summary>
public class AlertInsertInfoValidator : AbstractValidator<AlertInsertInfo>
{
    public const string KIND_INVALID = "Tipo de alerta inválido (1 = Avulso, 2 = Notícia, 3 = Externo).";
    public const string ARTICLE_REQUIRED = "Selecione a notícia do alerta.";
    public const string URL_REQUIRED = "Informe o link externo do alerta.";
    public const string URL_INVALID = "O link externo deve ser uma URL completa começando com https://.";
    public static readonly string URL_TOO_LONG = $"O link externo deve ter no máximo {AlertCatalog.EXTERNAL_URL_MAX_LENGTH} caracteres.";

    public AlertInsertInfoValidator()
    {
        RuleFor(x => x.Kind).Must(k => Enum.IsDefined(typeof(AlertKind), k)).WithMessage(KIND_INVALID);
        AlertContentRules.Apply(this, x => x.Message, x => x.Icon, x => x.Color);

        When(x => x.Kind == (int)AlertKind.Article, () =>
        {
            RuleFor(x => x.ArticleId).NotNull().WithMessage(ARTICLE_REQUIRED)
                .GreaterThan(0).WithMessage(ARTICLE_REQUIRED);
        });
        When(x => x.Kind == (int)AlertKind.External, () =>
        {
            RuleFor(x => x.ExternalUrl)
                .Must(u => !string.IsNullOrWhiteSpace(u)).WithMessage(URL_REQUIRED)
                .Must(u => u == null || u.Trim().Length <= AlertCatalog.EXTERNAL_URL_MAX_LENGTH).WithMessage(URL_TOO_LONG)
                .Must(u => string.IsNullOrWhiteSpace(u) || AlertCatalog.IsHttpsUrl(u)).WithMessage(URL_INVALID);
        });
    }
}

/// <summary>"Create alert for this article" block of the article form.</summary>
public class ArticleAlertInsertInfoValidator : AbstractValidator<ArticleAlertInsertInfo>
{
    public ArticleAlertInsertInfoValidator()
    {
        AlertContentRules.Apply(this, x => x.Message, x => x.Icon, x => x.Color);
    }
}

public class PushSubscriptionInfoValidator : AbstractValidator<PushSubscriptionInfo>
{
    public const int ENDPOINT_MAX = 2048;
    public const int P256DH_MAX = 256;
    public const int AUTH_MAX = 64;
    public const string ENDPOINT_INVALID = "Endpoint de notificação inválido.";
    public const string KEYS_INVALID = "Chaves da inscrição de notificação inválidas.";

    public PushSubscriptionInfoValidator()
    {
        RuleFor(x => x.Endpoint)
            .Must(e => AlertCatalog.IsHttpsUrl(e) && e.Trim().Length <= ENDPOINT_MAX).WithMessage(ENDPOINT_INVALID);
        RuleFor(x => x.Keys).NotNull().WithMessage(KEYS_INVALID);
        When(x => x.Keys != null, () =>
        {
            RuleFor(x => x.Keys.P256dh)
                .Must(k => !string.IsNullOrWhiteSpace(k) && k.Trim().Length <= P256DH_MAX).WithMessage(KEYS_INVALID);
            RuleFor(x => x.Keys.Auth)
                .Must(k => !string.IsNullOrWhiteSpace(k) && k.Trim().Length <= AUTH_MAX).WithMessage(KEYS_INVALID);
        });
    }
}
