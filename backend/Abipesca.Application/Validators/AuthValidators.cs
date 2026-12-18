using Abipesca.DTO.Auth;
using FluentValidation;

namespace Abipesca.Application.Validators;

internal static class ValidationRules
{
    public const int MIN_PASSWORD_LENGTH = 8;
    public const int MAX_PASSWORD_LENGTH = 128;
    public const int MAX_NAME_LENGTH = 120;
    public const int MAX_EMAIL_LENGTH = 180;

    public static IRuleBuilderOptions<T, string> ValidPassword<T>(this IRuleBuilder<T, string> rule, string field = "A senha") =>
        rule.NotEmpty().WithMessage($"{field} é obrigatória.")
            .MinimumLength(MIN_PASSWORD_LENGTH).WithMessage($"{field} deve ter pelo menos {MIN_PASSWORD_LENGTH} caracteres.")
            .MaximumLength(MAX_PASSWORD_LENGTH).WithMessage($"{field} deve ter no máximo {MAX_PASSWORD_LENGTH} caracteres.");

    public static IRuleBuilderOptions<T, string> ValidName<T>(this IRuleBuilder<T, string> rule) =>
        rule.Must(n => !string.IsNullOrWhiteSpace(n)).WithMessage("O nome é obrigatório.")
            .Must(n => n == null || n.Trim().Length <= MAX_NAME_LENGTH).WithMessage($"O nome deve ter no máximo {MAX_NAME_LENGTH} caracteres.");

    public static IRuleBuilderOptions<T, string> ValidEmail<T>(this IRuleBuilder<T, string> rule) =>
        rule.Must(e => !string.IsNullOrWhiteSpace(e)).WithMessage("O email é obrigatório.")
            .Must(e => e == null || e.Trim().Length <= MAX_EMAIL_LENGTH).WithMessage($"O email deve ter no máximo {MAX_EMAIL_LENGTH} caracteres.")
            .Must(e => e == null || IsEmail(e.Trim())).WithMessage("O email informado é inválido.");

    private static bool IsEmail(string value)
    {
        var at = value.IndexOf('@');
        return at > 0 && at == value.LastIndexOf('@') && at < value.Length - 1 && !value.Contains(' ');
    }
}

public class RegisterInfoValidator : AbstractValidator<RegisterInfo>
{
    public RegisterInfoValidator()
    {
        RuleFor(x => x.Name).ValidName();
        RuleFor(x => x.Email).ValidEmail();
        RuleFor(x => x.Password).ValidPassword();
    }
}

public class UpdateMeInfoValidator : AbstractValidator<UpdateMeInfo>
{
    public UpdateMeInfoValidator()
    {
        RuleFor(x => x.Name).ValidName();
    }
}

public class ChangePasswordInfoValidator : AbstractValidator<ChangePasswordInfo>
{
    public ChangePasswordInfoValidator()
    {
        RuleFor(x => x.CurrentPassword).NotEmpty().WithMessage("A senha atual é obrigatória.");
        RuleFor(x => x.NewPassword).ValidPassword("A nova senha");
    }
}

public class ResetPasswordInfoValidator : AbstractValidator<ResetPasswordInfo>
{
    public ResetPasswordInfoValidator()
    {
        RuleFor(x => x.Token).NotEmpty().WithMessage("Link de redefinição inválido ou expirado.");
        RuleFor(x => x.NewPassword).ValidPassword("A nova senha");
    }
}
