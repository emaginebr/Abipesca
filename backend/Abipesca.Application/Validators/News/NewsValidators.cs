using Abipesca.Application.Validators.Alerts;
using Abipesca.Domain.News;
using Abipesca.DTO.News;
using FluentValidation;

namespace Abipesca.Application.Validators.News;

/// <summary>Article body (create and update share the same rules). Category/role existence is checked by the service.</summary>
public class ArticleInsertInfoValidator : AbstractValidator<ArticleInsertInfo>
{
    public const int TITLE_MIN = 3;
    public const int TITLE_MAX = 200;
    public const int TAG_MIN = 2;
    public const int TAG_MAX = 60;
    public const int COVER_KEY_MAX = 512;
    public const int CONTENT_MAX = 500_000;

    public ArticleInsertInfoValidator()
    {
        RuleFor(x => x.Title)
            .Must(t => !string.IsNullOrWhiteSpace(t)).WithMessage("O título é obrigatório.")
            .Must(t => t == null || t.Trim().Length is >= TITLE_MIN and <= TITLE_MAX)
            .WithMessage($"O título deve ter entre {TITLE_MIN} e {TITLE_MAX} caracteres.");
        RuleFor(x => x.Slug)
            .MaximumLength(SlugGenerator.ARTICLE_MAX_LENGTH)
            .WithMessage($"O slug deve ter no máximo {SlugGenerator.ARTICLE_MAX_LENGTH} caracteres.");
        RuleFor(x => x.Summary)
            .MaximumLength(NewsRules.SUMMARY_MAX_LENGTH)
            .WithMessage($"O resumo deve ter no máximo {NewsRules.SUMMARY_MAX_LENGTH} caracteres.");
        RuleFor(x => x.Content)
            .Must(c => !string.IsNullOrWhiteSpace(c)).WithMessage("O conteúdo é obrigatório.")
            .MaximumLength(CONTENT_MAX).WithMessage("O conteúdo é grande demais.");
        RuleFor(x => x.ContentType)
            .Must(v => Enum.IsDefined(typeof(ContentType), v)).WithMessage("Tipo de conteúdo inválido (1 = Html, 2 = Markdown).");
        RuleFor(x => x.CategoryId).GreaterThan(0).WithMessage("A categoria é obrigatória.");
        RuleFor(x => x.CoverImageKey)
            .MaximumLength(COVER_KEY_MAX).WithMessage("Chave da imagem de capa inválida.")
            .Must(k => k == null || !k.Contains("..")).WithMessage("Chave da imagem de capa inválida.");
        RuleFor(x => x.Tags)
            .NotNull().WithMessage("A lista de tags é obrigatória.")
            .Must(t => t == null || NewsRules.NormalizeTags(t).Count <= Tag.MAX_PER_ARTICLE)
            .WithMessage($"No máximo {Tag.MAX_PER_ARTICLE} tags por artigo.");
        RuleForEach(x => x.Tags)
            .Must(t => t != null && t.Trim().Length is >= TAG_MIN and <= TAG_MAX)
            .WithMessage($"Cada tag deve ter entre {TAG_MIN} e {TAG_MAX} caracteres.");
        RuleFor(x => x.Roles).NotNull().WithMessage("A lista de papéis é obrigatória.");
        RuleForEach(x => x.Roles)
            .Must(r => !string.IsNullOrWhiteSpace(r) && r.Trim().Length <= 80).WithMessage("Papel inválido.");
        RuleFor(x => x.Alert!).SetValidator(new ArticleAlertInsertInfoValidator()).When(x => x.Alert != null);
    }
}

public class ArticleUpdateInfoValidator : AbstractValidator<ArticleUpdateInfo>
{
    public ArticleUpdateInfoValidator()
    {
        Include(new ArticleInsertInfoValidator());
    }
}

public class ArticleQueryValidator : AbstractValidator<ArticleQuery>
{
    public ArticleQueryValidator()
    {
        RuleFor(x => x.Status)
            .Must(s => s == null || Enum.IsDefined(typeof(ArticleStatus), s.Value)).WithMessage("Status inválido.");
        RuleFor(x => x.Q).ValidSearch();
    }
}

public class PublicArticleQueryValidator : AbstractValidator<PublicArticleQuery>
{
    public PublicArticleQueryValidator()
    {
        RuleFor(x => x.Q).ValidSearch();
    }
}

public class CategoryInsertInfoValidator : AbstractValidator<CategoryInsertInfo>
{
    public const int TITLE_MIN = 2;
    public const int TITLE_MAX = 120;

    public CategoryInsertInfoValidator()
    {
        RuleFor(x => x.Title)
            .Must(t => !string.IsNullOrWhiteSpace(t)).WithMessage("O título é obrigatório.")
            .Must(t => t == null || t.Trim().Length is >= TITLE_MIN and <= TITLE_MAX)
            .WithMessage($"O título deve ter entre {TITLE_MIN} e {TITLE_MAX} caracteres.");
        RuleFor(x => x.ParentId).GreaterThan(0).When(x => x.ParentId.HasValue).WithMessage("Categoria pai inválida.");
        RuleFor(x => x.SortOrder).GreaterThanOrEqualTo(0).When(x => x.SortOrder.HasValue).WithMessage("A ordem não pode ser negativa.");
    }
}

public class CategoryUpdateInfoValidator : AbstractValidator<CategoryUpdateInfo>
{
    public CategoryUpdateInfoValidator()
    {
        Include(new CategoryInsertInfoValidator());
        RuleFor(x => x.ParentId)
            .Must((info, parentId) => parentId != info.CategoryId)
            .WithMessage("A categoria não pode ser pai de si mesma.");
    }
}

public class TagInsertInfoValidator : AbstractValidator<TagInsertInfo>
{
    public TagInsertInfoValidator()
    {
        RuleFor(x => x.Title)
            .Must(t => !string.IsNullOrWhiteSpace(t) && t.Trim().Length is >= ArticleInsertInfoValidator.TAG_MIN and <= ArticleInsertInfoValidator.TAG_MAX)
            .WithMessage($"O título da tag deve ter entre {ArticleInsertInfoValidator.TAG_MIN} e {ArticleInsertInfoValidator.TAG_MAX} caracteres.");
    }
}

public class TagUpdateInfoValidator : AbstractValidator<TagUpdateInfo>
{
    public TagUpdateInfoValidator()
    {
        Include(new TagInsertInfoValidator());
    }
}

public class TagQueryValidator : AbstractValidator<TagQuery>
{
    public TagQueryValidator()
    {
        RuleFor(x => x.Q)
            .MaximumLength(NewsRules.SEARCH_MAX_LENGTH)
            .WithMessage($"A busca deve ter no máximo {NewsRules.SEARCH_MAX_LENGTH} caracteres.");
    }
}

internal static class NewsValidationExtensions
{
    /// <summary>Search term: empty or 2..100 characters (after trim).</summary>
    public static IRuleBuilderOptions<T, string?> ValidSearch<T>(this IRuleBuilder<T, string?> rule) =>
        rule.Must(q => string.IsNullOrWhiteSpace(q) || q.Trim().Length is >= NewsRules.SEARCH_MIN_LENGTH and <= NewsRules.SEARCH_MAX_LENGTH)
            .WithMessage($"A busca deve ter entre {NewsRules.SEARCH_MIN_LENGTH} e {NewsRules.SEARCH_MAX_LENGTH} caracteres.");
}
