using NAuth.Maui.Services;
using System.Windows.Input;

namespace NAuth.Maui.ViewModels
{
    public class ForgotPasswordViewModel : BaseViewModel
    {
        private readonly IUserService _userService;
        private string _email = string.Empty;

        public ForgotPasswordViewModel(IUserService userService)
        {
            _userService = userService;
            SendRecoveryEmailCommand = new Command(async () => await SendRecoveryEmailAsync());
            NavigateToLoginCommand = new Command(async () => await NavigateToLoginAsync());
        }

        public string Email
        {
            get => _email;
            set => SetProperty(ref _email, value);
        }

        public ICommand SendRecoveryEmailCommand { get; }
        public ICommand NavigateToLoginCommand { get; }

        private async Task SendRecoveryEmailAsync()
        {
            await ExecuteAsync(async () =>
            {
                if (string.IsNullOrWhiteSpace(Email) || !IsValidEmail(Email))
                {
                    await ShowErrorAsync("E-mail inválido");
                    return;
                }

                await _userService.SendPasswordRecoveryAsync(Email);

                // A API responde 204 mesmo para e-mail não cadastrado (não revela se a conta existe).
                await ShowSuccessAsync("Se o e-mail estiver cadastrado, você receberá um link de recuperação. Cole o link (ou o código) recebido na próxima tela.");
                await Shell.Current.GoToAsync("ResetPasswordPage");
            });
        }

        private async Task NavigateToLoginAsync()
        {
            await Shell.Current.GoToAsync("//LoginPage");
        }

        private bool IsValidEmail(string email)
        {
            try
            {
                var addr = new System.Net.Mail.MailAddress(email);
                return addr.Address == email;
            }
            catch
            {
                return false;
            }
        }
    }
}
