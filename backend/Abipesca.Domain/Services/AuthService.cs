using System.Net;
using System.Security.Cryptography;
using System.Text;
using Abipesca.Domain.Exceptions;
using Abipesca.Domain.Interfaces;
using Abipesca.Domain.Models;
using Abipesca.DTO.Auth;
using Abipesca.DTO.MailerSend;
using Abipesca.DTO.Settings;
using Abipesca.DTO.Users;
using Abipesca.Infra.Interfaces.AppServices;
using Abipesca.Infra.Interfaces.Repositories;
using FluentValidation;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace Abipesca.Domain.Services;

public class AuthService : IAuthService
{
    public const string INVALID_CREDENTIALS = "Email ou senha inválidos.";
    public const string EMAIL_IN_USE = "Este email já está em uso.";
    public const string WRONG_CURRENT_PASSWORD = "Senha atual incorreta.";
    public const string INVALID_RESET_LINK = "Link de redefinição inválido ou expirado.";
    public const int RESET_TOKEN_BYTES = 32;

    private readonly IUserRepository<User> _userRepository;
    private readonly IPasswordResetRepository<PasswordReset> _passwordResetRepository;
    private readonly IPasswordHashAppService _passwordHash;
    private readonly IJwtTokenAppService _jwtToken;
    private readonly IMailerSendAppService _mailerSend;
    private readonly AppSettings _appSettings;
    private readonly TimeProvider _timeProvider;
    private readonly ILogger<AuthService> _logger;
    private readonly IValidator<RegisterInfo> _registerValidator;
    private readonly IValidator<UpdateMeInfo> _updateMeValidator;
    private readonly IValidator<ChangePasswordInfo> _changePasswordValidator;
    private readonly IValidator<ResetPasswordInfo> _resetPasswordValidator;

    public AuthService(
        IUserRepository<User> userRepository,
        IPasswordResetRepository<PasswordReset> passwordResetRepository,
        IPasswordHashAppService passwordHash,
        IJwtTokenAppService jwtToken,
        IMailerSendAppService mailerSend,
        IOptions<AppSettings> appSettings,
        TimeProvider timeProvider,
        ILogger<AuthService> logger,
        IValidator<RegisterInfo> registerValidator,
        IValidator<UpdateMeInfo> updateMeValidator,
        IValidator<ChangePasswordInfo> changePasswordValidator,
        IValidator<ResetPasswordInfo> resetPasswordValidator)
    {
        _userRepository = userRepository;
        _passwordResetRepository = passwordResetRepository;
        _passwordHash = passwordHash;
        _jwtToken = jwtToken;
        _mailerSend = mailerSend;
        _appSettings = appSettings.Value;
        _timeProvider = timeProvider;
        _logger = logger;
        _registerValidator = registerValidator;
        _updateMeValidator = updateMeValidator;
        _changePasswordValidator = changePasswordValidator;
        _resetPasswordValidator = resetPasswordValidator;
    }

    private DateTime UtcNow => _timeProvider.GetUtcNow().UtcDateTime;

    public async Task<AuthResult> RegisterAsync(RegisterInfo info)
    {
        ArgumentNullException.ThrowIfNull(info);
        await _registerValidator.ValidateAndThrowAsync(info);

        var email = User.NormalizeEmail(info.Email);
        if (await _userRepository.ExistsEmailAsync(email))
            throw new ConflictException(EMAIL_IN_USE);

        var now = UtcNow;
        var user = new User
        {
            Name = info.Name.Trim(),
            Email = email,
            PasswordHash = _passwordHash.Hash(info.Password),
            IsAdmin = false, // public registration never creates an administrator
            IsActive = true,
            CreatedAt = now,
            UpdatedAt = now
        };
        user = await _userRepository.InsertAsync(user);
        return BuildResult(user);
    }

    public async Task<AuthResult> LoginAsync(LoginInfo info)
    {
        ArgumentNullException.ThrowIfNull(info);
        var email = User.NormalizeEmail(info.Email);
        var user = string.IsNullOrEmpty(email) ? null : await _userRepository.GetByEmailAsync(email);

        // Always the same message: never reveal whether the e-mail exists or the user is inactive.
        if (user == null || !user.IsActive || string.IsNullOrEmpty(user.PasswordHash) || string.IsNullOrEmpty(info.Password))
            throw new UnauthorizedException(INVALID_CREDENTIALS);

        var (valid, needsRehash) = _passwordHash.Verify(user.PasswordHash, info.Password);
        if (!valid)
            throw new UnauthorizedException(INVALID_CREDENTIALS);

        if (needsRehash)
        {
            user.PasswordHash = _passwordHash.Hash(info.Password);
            user.UpdatedAt = UtcNow;
            await _userRepository.UpdateAsync(user);
            _logger.LogInformation("Password hash of user {UserId} upgraded to PBKDF2", user.UserId);
        }

        return BuildResult(user);
    }

    public async Task<UserInfo> GetMeAsync(long userId)
    {
        var user = await GetActiveUserAsync(userId);
        return user.ToInfo();
    }

    public async Task<UserInfo> UpdateMeAsync(long userId, UpdateMeInfo info)
    {
        ArgumentNullException.ThrowIfNull(info);
        await _updateMeValidator.ValidateAndThrowAsync(info);

        var user = await GetActiveUserAsync(userId);
        user.Name = info.Name.Trim();
        user.UpdatedAt = UtcNow;
        user = await _userRepository.UpdateAsync(user);
        return user.ToInfo();
    }

    public async Task ChangePasswordAsync(long userId, ChangePasswordInfo info)
    {
        ArgumentNullException.ThrowIfNull(info);
        await _changePasswordValidator.ValidateAndThrowAsync(info);

        var user = await GetActiveUserAsync(userId);
        if (string.IsNullOrEmpty(user.PasswordHash) || !_passwordHash.Verify(user.PasswordHash, info.CurrentPassword).Valid)
            throw new Exceptions.ValidationException(WRONG_CURRENT_PASSWORD);

        user.PasswordHash = _passwordHash.Hash(info.NewPassword);
        user.UpdatedAt = UtcNow;
        await _userRepository.UpdateAsync(user);
    }

    public async Task ForgotPasswordAsync(ForgotPasswordInfo info, CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(info);
        var email = User.NormalizeEmail(info.Email);
        if (string.IsNullOrEmpty(email))
            return;

        var user = await _userRepository.GetByEmailAsync(email);
        if (user == null || !user.IsActive)
            return; // same outcome as a known e-mail: nothing is revealed

        var token = GenerateResetToken();
        var now = UtcNow;
        await _passwordResetRepository.InsertAsync(new PasswordReset
        {
            UserId = user.UserId,
            TokenHash = HashToken(token),
            CreatedAt = now,
            ExpiresAt = now.Add(PasswordReset.VALIDITY)
        });

        try
        {
            await _mailerSend.SendAsync(BuildResetEmail(user, token), cancellationToken);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            // Never propagate: the response must be identical for any e-mail. Never log the token.
            _logger.LogError(ex, "Failed to send the password reset e-mail to user {UserId}", user.UserId);
        }
    }

    public async Task ResetPasswordAsync(ResetPasswordInfo info)
    {
        ArgumentNullException.ThrowIfNull(info);
        await _resetPasswordValidator.ValidateAndThrowAsync(info);

        var now = UtcNow;
        var reset = await _passwordResetRepository.GetByTokenHashAsync(HashToken(info.Token.Trim()));
        if (reset == null || !reset.IsValid(now))
            throw new Exceptions.ValidationException(INVALID_RESET_LINK);

        var user = await _userRepository.GetByIdAsync(reset.UserId);
        if (user == null || !user.IsActive)
            throw new Exceptions.ValidationException(INVALID_RESET_LINK);

        user.PasswordHash = _passwordHash.Hash(info.NewPassword);
        user.UpdatedAt = now;
        await _userRepository.UpdateAsync(user);
        await _passwordResetRepository.MarkAllPendingAsUsedAsync(user.UserId, now);
    }

    /// <summary>32 random bytes, Base64Url without padding.</summary>
    public static string GenerateResetToken()
    {
        var bytes = RandomNumberGenerator.GetBytes(RESET_TOKEN_BYTES);
        return Convert.ToBase64String(bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_');
    }

    /// <summary>SHA-256 hex (lowercase) of the token.</summary>
    public static string HashToken(string token) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token))).ToLowerInvariant();

    private async Task<User> GetActiveUserAsync(long userId)
    {
        var user = await _userRepository.GetByIdAsync(userId);
        if (user == null || !user.IsActive)
            throw new UnauthorizedException();
        return user;
    }

    private AuthResult BuildResult(User user)
    {
        var (token, expiresAt) = _jwtToken.Generate(user.UserId, user.Email, user.Name, user.IsAdmin, user.RoleSlugs);
        return new AuthResult { Token = token, ExpiresAt = expiresAt, User = user.ToInfo() };
    }

    private MailerSendEmailInfo BuildResetEmail(User user, string token)
    {
        var link = $"{_appSettings.FrontendUrl.TrimEnd('/')}/reset-password/{token}";
        var safeName = WebUtility.HtmlEncode(user.Name);
        var safeLink = WebUtility.HtmlEncode(link);
        return new MailerSendEmailInfo
        {
            To = new() { new MailerSendRecipientInfo { Email = user.Email, Name = user.Name } },
            Subject = "Redefinição de senha - Abipesca",
            Html = $"<p>Olá, {safeName}!</p>" +
                   "<p>Recebemos um pedido para redefinir a sua senha. Clique no link abaixo (válido por 1 hora):</p>" +
                   $"<p><a href=\"{safeLink}\">Redefinir senha</a></p>" +
                   "<p>Se você não fez esse pedido, ignore este e-mail.</p>",
            Text = $"Olá, {user.Name}!\n\nPara redefinir a sua senha, acesse (válido por 1 hora):\n{link}\n\n" +
                   "Se você não fez esse pedido, ignore este e-mail.",
            Tags = new() { "password-reset" }
        };
    }
}
