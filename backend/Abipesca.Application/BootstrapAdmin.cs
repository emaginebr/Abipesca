using Abipesca.Domain.Models;
using Abipesca.DTO.Settings;
using Abipesca.Infra.Interfaces.AppServices;
using Abipesca.Infra.Interfaces.Repositories;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace Abipesca.Application;

/// <summary>
/// Creates the first administrator from Bootstrap:AdminEmail/AdminPassword only when that user does not
/// exist or has no password. Existing users with a password are never touched.
/// </summary>
public class BootstrapAdmin
{
    private readonly IUserRepository<User> _userRepository;
    private readonly IPasswordHashAppService _passwordHash;
    private readonly BootstrapSettings _settings;
    private readonly TimeProvider _timeProvider;
    private readonly ILogger<BootstrapAdmin> _logger;

    public BootstrapAdmin(IUserRepository<User> userRepository, IPasswordHashAppService passwordHash,
        IOptions<BootstrapSettings> settings, TimeProvider timeProvider, ILogger<BootstrapAdmin> logger)
    {
        _userRepository = userRepository;
        _passwordHash = passwordHash;
        _settings = settings.Value;
        _timeProvider = timeProvider;
        _logger = logger;
    }

    public async Task RunAsync()
    {
        var email = User.NormalizeEmail(_settings.AdminEmail);
        if (string.IsNullOrEmpty(email) || string.IsNullOrEmpty(_settings.AdminPassword))
            return;

        if (_settings.AdminPassword.Length < 8)
        {
            _logger.LogWarning("Bootstrap:AdminPassword must have at least 8 characters; bootstrap skipped.");
            return;
        }

        var now = _timeProvider.GetUtcNow().UtcDateTime;
        var user = await _userRepository.GetByEmailAsync(email);
        if (user == null)
        {
            await _userRepository.InsertAsync(new User
            {
                Name = string.IsNullOrWhiteSpace(_settings.AdminName) ? "Administrador" : _settings.AdminName.Trim(),
                Email = email,
                PasswordHash = _passwordHash.Hash(_settings.AdminPassword),
                IsAdmin = true,
                IsActive = true,
                CreatedAt = now,
                UpdatedAt = now
            });
            _logger.LogInformation("Bootstrap administrator created.");
        }
        else if (string.IsNullOrEmpty(user.PasswordHash))
        {
            user.PasswordHash = _passwordHash.Hash(_settings.AdminPassword);
            user.IsAdmin = true;
            user.IsActive = true;
            user.UpdatedAt = now;
            await _userRepository.UpdateAsync(user);
            _logger.LogInformation("Bootstrap administrator {UserId} received a password.", user.UserId);
        }
    }
}
