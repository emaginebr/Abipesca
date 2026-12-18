using NAuth.Maui.Models;
using NAuth.Maui.Services;
using System.Windows.Input;

namespace NAuth.Maui.ViewModels
{
    /// <summary>
    /// Perfil do usuário. A Abipesca API permite editar apenas o nome (PUT /auth/me {name});
    /// o e-mail é exibido somente para leitura.
    /// </summary>
    public class ProfileViewModel : BaseViewModel
    {
        private readonly IUserService _userService;
        private readonly IAuthService _authService;
        private string _name = string.Empty;
        private string _email = string.Empty;

        public ProfileViewModel(IUserService userService, IAuthService authService)
        {
            _userService = userService;
            _authService = authService;
            SaveCommand = new Command(async () => await SaveAsync());
            NavigateBackCommand = new Command(async () => await NavigateBackAsync());
        }

        public string Name
        {
            get => _name;
            set => SetProperty(ref _name, value);
        }

        public string Email
        {
            get => _email;
            set => SetProperty(ref _email, value);
        }

        public ICommand SaveCommand { get; }
        public ICommand NavigateBackCommand { get; }

        public async Task LoadUserDataAsync()
        {
            // Mostra o que está em cache imediatamente e atualiza com GET /auth/me.
            var cached = await _authService.GetCurrentUserAsync();
            if (cached is not null)
                Apply(cached);

            await ExecuteAsync(async () =>
            {
                var user = await _userService.GetProfileAsync();
                Apply(user);
            });
        }

        private void Apply(UserInfo user)
        {
            Name = user.Name ?? string.Empty;
            Email = user.Email ?? string.Empty;
        }

        private async Task SaveAsync()
        {
            await ExecuteAsync(async () =>
            {
                var name = Name?.Trim() ?? string.Empty;
                if (name.Length < 3)
                {
                    await ShowErrorAsync("Nome deve ter no mínimo 3 caracteres");
                    return;
                }

                var updatedUser = await _userService.UpdateProfileAsync(name);
                Apply(updatedUser);
                await ShowSuccessAsync("Perfil atualizado com sucesso!");
            });
        }

        private async Task NavigateBackAsync()
        {
            await Shell.Current.GoToAsync("..");
        }
    }
}
