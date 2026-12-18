using Abipesca.Application.Validators;
using Abipesca.Domain.Exceptions;
using Abipesca.Domain.Models;
using Abipesca.Domain.Services;
using Abipesca.DTO.Auth;
using Abipesca.DTO.MailerSend;
using Abipesca.DTO.Settings;
using Abipesca.Infra.Interfaces.AppServices;
using Abipesca.Infra.Interfaces.Repositories;
using FluentAssertions;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Moq;

namespace Abipesca.Tests.Domain;

public class AuthServiceTests
{
    private static readonly DateTime NOW = new(2026, 12, 17, 12, 0, 0, DateTimeKind.Utc);

    private readonly Mock<IUserRepository<User>> _users = new();
    private readonly Mock<IPasswordResetRepository<PasswordReset>> _resets = new();
    private readonly Mock<IPasswordHashAppService> _hash = new();
    private readonly Mock<IJwtTokenAppService> _jwt = new();
    private readonly Mock<IMailerSendAppService> _mail = new();
    private readonly AuthService _sut;

    public AuthServiceTests()
    {
        _jwt.Setup(j => j.Generate(It.IsAny<long>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<bool>(), It.IsAny<IEnumerable<string>?>()))
            .Returns(("token", NOW.AddDays(90)));
        _hash.Setup(h => h.Hash(It.IsAny<string>())).Returns("PBKDF2-NEW");
        _users.Setup(u => u.UpdateAsync(It.IsAny<User>())).ReturnsAsync((User u) => u);
        _resets.Setup(r => r.InsertAsync(It.IsAny<PasswordReset>())).ReturnsAsync((PasswordReset r) => r);
        _mail.Setup(m => m.SendAsync(It.IsAny<MailerSendEmailInfo>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new MailerSendResult { MessageId = "msg" });

        _sut = new AuthService(
            _users.Object, _resets.Object, _hash.Object, _jwt.Object, _mail.Object,
            Options.Create(new AppSettings { FrontendUrl = "http://localhost/backoffice/" }),
            new FixedTimeProvider(NOW),
            NullLogger<AuthService>.Instance,
            new RegisterInfoValidator(), new UpdateMeInfoValidator(),
            new ChangePasswordInfoValidator(), new ResetPasswordInfoValidator());
    }

    private static User ActiveUser(string hash = "PBKDF2-OLD") => new()
    {
        UserId = 10, Name = "Maria", Email = "maria@abipesca.org", PasswordHash = hash, IsActive = true
    };

    // ---------- Login ----------

    [Fact]
    public async Task LoginAsync_ShouldReturnToken_WhenCredentialsAreValid()
    {
        _users.Setup(u => u.GetByEmailAsync("maria@abipesca.org")).ReturnsAsync(ActiveUser());
        _hash.Setup(h => h.Verify("PBKDF2-OLD", "Senha@123")).Returns((true, false));

        var result = await _sut.LoginAsync(new LoginInfo { Email = "  Maria@Abipesca.ORG ", Password = "Senha@123" });

        result.Token.Should().Be("token");
        result.User.UserId.Should().Be(10);
        _users.Verify(u => u.UpdateAsync(It.IsAny<User>()), Times.Never);
    }

    [Fact]
    public async Task LoginAsync_ShouldThrowSameMessage_WhenEmailIsUnknownOrPasswordIsWrong()
    {
        _users.Setup(u => u.GetByEmailAsync("maria@abipesca.org")).ReturnsAsync(ActiveUser());
        _hash.Setup(h => h.Verify("PBKDF2-OLD", It.IsAny<string>())).Returns((false, false));

        var unknown = await Assert.ThrowsAsync<UnauthorizedException>(() =>
            _sut.LoginAsync(new LoginInfo { Email = "ninguem@abipesca.org", Password = "Senha@123" }));
        var wrong = await Assert.ThrowsAsync<UnauthorizedException>(() =>
            _sut.LoginAsync(new LoginInfo { Email = "maria@abipesca.org", Password = "errada" }));

        unknown.Message.Should().Be("Email ou senha inválidos.");
        wrong.Message.Should().Be(unknown.Message);
    }

    [Fact]
    public async Task LoginAsync_ShouldDenyWithSameMessage_WhenUserIsInactive()
    {
        var user = ActiveUser();
        user.IsActive = false;
        _users.Setup(u => u.GetByEmailAsync("maria@abipesca.org")).ReturnsAsync(user);
        _hash.Setup(h => h.Verify(It.IsAny<string>(), It.IsAny<string>())).Returns((true, false));

        var ex = await Assert.ThrowsAsync<UnauthorizedException>(() =>
            _sut.LoginAsync(new LoginInfo { Email = "maria@abipesca.org", Password = "Senha@123" }));

        ex.Message.Should().Be(AuthService.INVALID_CREDENTIALS);
        _jwt.Verify(j => j.Generate(It.IsAny<long>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<bool>(), It.IsAny<IEnumerable<string>?>()), Times.Never);
    }

    [Fact]
    public async Task LoginAsync_ShouldRehashToPbkdf2_WhenLegacyBCryptHashIsValid()
    {
        var user = ActiveUser("$2a$12$legacy");
        _users.Setup(u => u.GetByEmailAsync("maria@abipesca.org")).ReturnsAsync(user);
        _hash.Setup(h => h.Verify("$2a$12$legacy", "Senha@123")).Returns((true, true));

        await _sut.LoginAsync(new LoginInfo { Email = "maria@abipesca.org", Password = "Senha@123" });

        _hash.Verify(h => h.Hash("Senha@123"), Times.Once);
        _users.Verify(u => u.UpdateAsync(It.Is<User>(x => x.PasswordHash == "PBKDF2-NEW")), Times.Once);
    }

    [Fact]
    public async Task LoginAsync_ShouldPassIsAdminAndRolesToToken()
    {
        var user = ActiveUser();
        user.IsAdmin = true;
        user.UserRoles.Add(new UserRole { RoleId = 1, Role = new Role { RoleId = 1, Slug = "editor", Name = "Editor" } });
        _users.Setup(u => u.GetByEmailAsync("maria@abipesca.org")).ReturnsAsync(user);
        _hash.Setup(h => h.Verify(It.IsAny<string>(), It.IsAny<string>())).Returns((true, false));

        await _sut.LoginAsync(new LoginInfo { Email = "maria@abipesca.org", Password = "Senha@123" });

        _jwt.Verify(j => j.Generate(10, "maria@abipesca.org", "Maria", true,
            It.Is<IEnumerable<string>?>(r => r!.SequenceEqual(new[] { "editor" }))), Times.Once);
    }

    // ---------- Register ----------

    [Fact]
    public async Task RegisterAsync_ShouldThrowConflict_WhenEmailAlreadyExists()
    {
        _users.Setup(u => u.ExistsEmailAsync("maria@abipesca.org", null)).ReturnsAsync(true);

        var act = () => _sut.RegisterAsync(new RegisterInfo { Name = "Maria", Email = "MARIA@abipesca.org", Password = "Senha@123" });

        await act.Should().ThrowAsync<ConflictException>();
    }

    [Fact]
    public async Task RegisterAsync_ShouldCreateNonAdminWithNormalizedEmail()
    {
        _users.Setup(u => u.InsertAsync(It.IsAny<User>())).ReturnsAsync((User u) => { u.UserId = 5; return u; });

        var result = await _sut.RegisterAsync(new RegisterInfo { Name = " Maria ", Email = " MARIA@abipesca.org ", Password = "Senha@123" });

        result.User.Email.Should().Be("maria@abipesca.org");
        result.User.IsAdmin.Should().BeFalse();
        _users.Verify(u => u.InsertAsync(It.Is<User>(x => x.PasswordHash == "PBKDF2-NEW" && x.Name == "Maria")), Times.Once);
    }

    [Fact]
    public async Task RegisterAsync_ShouldThrowValidation_WhenPasswordIsTooShort()
    {
        var act = () => _sut.RegisterAsync(new RegisterInfo { Name = "Maria", Email = "maria@abipesca.org", Password = "123" });

        await act.Should().ThrowAsync<FluentValidation.ValidationException>();
    }

    // ---------- Forgot password ----------

    [Fact]
    public async Task ForgotPasswordAsync_ShouldCompleteSilentlyWithoutEmail_WhenEmailIsUnknown()
    {
        var act = () => _sut.ForgotPasswordAsync(new ForgotPasswordInfo { Email = "ninguem@abipesca.org" });

        await act.Should().NotThrowAsync();
        _resets.Verify(r => r.InsertAsync(It.IsAny<PasswordReset>()), Times.Never);
        _mail.Verify(m => m.SendAsync(It.IsAny<MailerSendEmailInfo>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task ForgotPasswordAsync_ShouldStoreHashedTokenAndSendLink_WhenEmailExists()
    {
        _users.Setup(u => u.GetByEmailAsync("maria@abipesca.org")).ReturnsAsync(ActiveUser());
        PasswordReset? stored = null;
        MailerSendEmailInfo? sent = null;
        _resets.Setup(r => r.InsertAsync(It.IsAny<PasswordReset>())).Callback<PasswordReset>(r => stored = r).ReturnsAsync((PasswordReset r) => r);
        _mail.Setup(m => m.SendAsync(It.IsAny<MailerSendEmailInfo>(), It.IsAny<CancellationToken>()))
            .Callback<MailerSendEmailInfo, CancellationToken>((e, _) => sent = e)
            .ReturnsAsync(new MailerSendResult());

        await _sut.ForgotPasswordAsync(new ForgotPasswordInfo { Email = "Maria@abipesca.org" });

        stored.Should().NotBeNull();
        stored!.ExpiresAt.Should().Be(NOW.AddHours(1));
        stored.TokenHash.Should().MatchRegex("^[0-9a-f]{64}$");
        sent.Should().NotBeNull();
        var prefix = "http://localhost/backoffice/reset-password/";
        var link = sent!.Text!.Split('\n').Single(l => l.StartsWith(prefix));
        var token = link[prefix.Length..];
        token.Should().MatchRegex("^[A-Za-z0-9_-]{43}$"); // 32 bytes Base64Url without padding
        AuthService.HashToken(token).Should().Be(stored.TokenHash);
    }

    [Fact]
    public async Task ForgotPasswordAsync_ShouldNotThrow_WhenMailerSendFails()
    {
        _users.Setup(u => u.GetByEmailAsync("maria@abipesca.org")).ReturnsAsync(ActiveUser());
        _mail.Setup(m => m.SendAsync(It.IsAny<MailerSendEmailInfo>(), It.IsAny<CancellationToken>()))
            .ThrowsAsync(new MailerSendException("down"));

        var act = () => _sut.ForgotPasswordAsync(new ForgotPasswordInfo { Email = "maria@abipesca.org" });

        await act.Should().NotThrowAsync();
    }

    // ---------- Reset password ----------

    private void SetupReset(PasswordReset reset)
    {
        _resets.Setup(r => r.GetByTokenHashAsync(AuthService.HashToken("the-token"))).ReturnsAsync(reset);
        _users.Setup(u => u.GetByIdAsync(10)).ReturnsAsync(ActiveUser());
    }

    [Fact]
    public async Task ResetPasswordAsync_ShouldUpdatePasswordAndInvalidatePending_WhenTokenIsValid()
    {
        SetupReset(new PasswordReset { UserId = 10, ExpiresAt = NOW.AddMinutes(30) });

        await _sut.ResetPasswordAsync(new ResetPasswordInfo { Token = "the-token", NewPassword = "NovaSenha@1" });

        _users.Verify(u => u.UpdateAsync(It.Is<User>(x => x.PasswordHash == "PBKDF2-NEW")), Times.Once);
        _resets.Verify(r => r.MarkAllPendingAsUsedAsync(10, NOW), Times.Once);
    }

    [Fact]
    public async Task ResetPasswordAsync_ShouldReject_WhenTokenIsExpired()
    {
        SetupReset(new PasswordReset { UserId = 10, ExpiresAt = NOW.AddSeconds(-1) });

        var act = () => _sut.ResetPasswordAsync(new ResetPasswordInfo { Token = "the-token", NewPassword = "NovaSenha@1" });

        (await act.Should().ThrowAsync<ValidationException>()).WithMessage(AuthService.INVALID_RESET_LINK);
        _users.Verify(u => u.UpdateAsync(It.IsAny<User>()), Times.Never);
    }

    [Fact]
    public async Task ResetPasswordAsync_ShouldReject_WhenTokenWasAlreadyUsed()
    {
        SetupReset(new PasswordReset { UserId = 10, ExpiresAt = NOW.AddMinutes(30), UsedAt = NOW.AddMinutes(-5) });

        var act = () => _sut.ResetPasswordAsync(new ResetPasswordInfo { Token = "the-token", NewPassword = "NovaSenha@1" });

        (await act.Should().ThrowAsync<ValidationException>()).WithMessage(AuthService.INVALID_RESET_LINK);
        _users.Verify(u => u.UpdateAsync(It.IsAny<User>()), Times.Never);
    }

    [Fact]
    public async Task ResetPasswordAsync_ShouldReject_WhenTokenIsUnknown()
    {
        var act = () => _sut.ResetPasswordAsync(new ResetPasswordInfo { Token = "unknown", NewPassword = "NovaSenha@1" });

        (await act.Should().ThrowAsync<ValidationException>()).WithMessage(AuthService.INVALID_RESET_LINK);
    }

    // ---------- Change password ----------

    [Fact]
    public async Task ChangePasswordAsync_ShouldReject_WhenCurrentPasswordIsWrong()
    {
        _users.Setup(u => u.GetByIdAsync(10)).ReturnsAsync(ActiveUser());
        _hash.Setup(h => h.Verify("PBKDF2-OLD", "errada")).Returns((false, false));

        var act = () => _sut.ChangePasswordAsync(10, new ChangePasswordInfo { CurrentPassword = "errada", NewPassword = "NovaSenha@1" });

        await act.Should().ThrowAsync<ValidationException>().WithMessage(AuthService.WRONG_CURRENT_PASSWORD);
    }

    private sealed class FixedTimeProvider : TimeProvider
    {
        private readonly DateTimeOffset _now;
        public FixedTimeProvider(DateTime utcNow) => _now = new DateTimeOffset(utcNow);
        public override DateTimeOffset GetUtcNow() => _now;
    }
}
