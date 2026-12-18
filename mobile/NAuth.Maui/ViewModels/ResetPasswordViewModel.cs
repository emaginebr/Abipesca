using NAuth.Maui.Services;
using System.Text.RegularExpressions;
using System.Windows.Input;

namespace NAuth.Maui.ViewModels
{
    /// <summary>
    /// Redefinição de senha com o token do link enviado por e-mail
    /// (formato do link: &lt;FrontendUrl&gt;/reset-password/{token}).
    /// Aceita o token puro, o link completo colado, ou o parâmetro de navegação "token".
    /// </summary>
    public class ResetPasswordViewModel : BaseViewModel, IQueryAttributable
    {
        private readonly IUserService _userService;
        private string _resetToken = string.Empty;
        private string _newPassword = string.Empty;
        private string _confirmPassword = string.Empty;

        public ResetPasswordViewModel(IUserService userService)
        {
            _userService = userService;
            ResetPasswordCommand = new Command(async () => await ResetPasswordAsync());
        }

        public string ResetToken
        {
            get => _resetToken;
            set => SetProperty(ref _resetToken, value);
        }

        public string NewPassword
        {
            get => _newPassword;
            set => SetProperty(ref _newPassword, value);
        }

        public string ConfirmPassword
        {
            get => _confirmPassword;
            set => SetProperty(ref _confirmPassword, value);
        }

        public ICommand ResetPasswordCommand { get; }

        public void ApplyQueryAttributes(IDictionary<string, object> query)
        {
            if (query.TryGetValue("token", out var token) && token is string value && !string.IsNullOrWhiteSpace(value))
                ResetToken = Uri.UnescapeDataString(value);
        }

        private async Task ResetPasswordAsync()
        {
            await ExecuteAsync(async () =>
            {
                var token = ExtractToken(ResetToken);
                if (string.IsNullOrWhiteSpace(token))
                {
                    await ShowErrorAsync("Informe o link ou código de recuperação recebido por e-mail");
                    return;
                }

                if (string.IsNullOrWhiteSpace(NewPassword) || NewPassword.Length < 8)
                {
                    await ShowErrorAsync("Senha deve ter no mínimo 8 caracteres");
                    return;
                }

                if (!HasLettersAndNumbers(NewPassword))
                {
                    await ShowErrorAsync("Senha deve conter letras e números");
                    return;
                }

                if (NewPassword != ConfirmPassword)
                {
                    await ShowErrorAsync("As senhas não coincidem");
                    return;
                }

                await _userService.ResetPasswordAsync(token, NewPassword);

                await ShowSuccessAsync("Senha redefinida com sucesso!");
                await Shell.Current.GoToAsync("//LoginPage");
            });
        }

        /// <summary>Extrai o token de um link ".../reset-password/{token}" ou "?token=..."; senão usa o texto como token.</summary>
        private static string ExtractToken(string? input)
        {
            var value = input?.Trim() ?? string.Empty;
            if (value.Length == 0)
                return string.Empty;

            var match = Regex.Match(value, @"(?:reset-password/|[?&]token=)([^/?&#\s]+)", RegexOptions.IgnoreCase);
            return match.Success ? Uri.UnescapeDataString(match.Groups[1].Value) : value;
        }

        private bool HasLettersAndNumbers(string password)
        {
            return password.Any(char.IsLetter) && password.Any(char.IsDigit);
        }
    }
}
