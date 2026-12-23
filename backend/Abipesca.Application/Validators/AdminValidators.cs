using Abipesca.DTO.Roles;
using Abipesca.DTO.Users;
using FluentValidation;

namespace Abipesca.Application.Validators;

public class UserUpdateInfoValidator : AbstractValidator<UserUpdateInfo>
{
    public UserUpdateInfoValidator()
    {
        RuleFor(x => x.Name).ValidName();
        RuleFor(x => x.Email).ValidEmail();
        RuleFor(x => x.Roles).NotNull().WithMessage("A lista de papéis é obrigatória.");
    }
}

public class UserCreateInfoValidator : AbstractValidator<UserCreateInfo>
{
    public UserCreateInfoValidator()
    {
        RuleFor(x => x.Name).ValidName();
        RuleFor(x => x.Email).ValidEmail();
        RuleFor(x => x.Password).ValidPassword();
        RuleFor(x => x.Roles).NotNull().WithMessage("A lista de papéis é obrigatória.");
    }
}

public class RoleInsertInfoValidator : AbstractValidator<RoleInsertInfo>
{
    public const int MAX_LENGTH = 80;

    public RoleInsertInfoValidator()
    {
        RuleFor(x => x.Slug)
            .NotEmpty().WithMessage("O slug é obrigatório.")
            .MaximumLength(MAX_LENGTH).WithMessage($"O slug deve ter no máximo {MAX_LENGTH} caracteres.")
            .Matches("^[a-z0-9-]+$").WithMessage("O slug deve conter apenas letras minúsculas, números e hífen.");
        RuleFor(x => x.Name)
            .Must(n => !string.IsNullOrWhiteSpace(n)).WithMessage("O nome é obrigatório.")
            .MaximumLength(MAX_LENGTH).WithMessage($"O nome deve ter no máximo {MAX_LENGTH} caracteres.");
    }
}
