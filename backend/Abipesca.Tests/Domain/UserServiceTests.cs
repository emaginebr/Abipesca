using Abipesca.Application.Validators;
using Abipesca.Domain.Exceptions;
using Abipesca.Domain.Models;
using Abipesca.Domain.Services;
using Abipesca.DTO.Users;
using Abipesca.Infra.Interfaces.AppServices;
using Abipesca.Infra.Interfaces.Repositories;
using FluentAssertions;
using Moq;

namespace Abipesca.Tests.Domain;

public class UserServiceTests
{
    private static readonly DateTime NOW = new(2026, 12, 23, 12, 0, 0, DateTimeKind.Utc);

    private readonly Mock<IUserRepository<User>> _users = new();
    private readonly Mock<IRoleRepository<Role>> _roles = new();
    private readonly Mock<IPasswordHashAppService> _hash = new();
    private readonly UserService _sut;

    public UserServiceTests()
    {
        _hash.Setup(h => h.Hash(It.IsAny<string>())).Returns("PBKDF2-NEW");
        _users.Setup(u => u.InsertAsync(It.IsAny<User>())).ReturnsAsync((User u) => { u.UserId = 7; return u; });
        _roles.Setup(r => r.ListBySlugsAsync(It.IsAny<IEnumerable<string>>()))
            .ReturnsAsync((IEnumerable<string> slugs) => slugs.Where(s => s == "editor")
                .Select(s => new Role { RoleId = 2, Slug = s, Name = "Editor" }).ToList());

        _sut = new UserService(_users.Object, _roles.Object, _hash.Object,
            new UserCreateInfoValidator(), new UserUpdateInfoValidator(), new FixedTimeProvider(NOW));
    }

    private static UserCreateInfo Valid() => new()
    {
        Name = " Maria ", Email = " MARIA@abipesca.org ", Password = "Senha@123",
        IsAdmin = true, IsActive = true, Roles = new List<string> { "editor" }
    };

    [Fact]
    public async Task CreateAsync_ShouldCreateUserWithHashedPasswordFlagsAndRoles()
    {
        var result = await _sut.CreateAsync(Valid());

        result.UserId.Should().Be(7);
        result.Email.Should().Be("maria@abipesca.org");
        result.Name.Should().Be("Maria");
        result.IsAdmin.Should().BeTrue();
        result.IsActive.Should().BeTrue();
        result.Roles.Should().Equal("editor");
        _users.Verify(u => u.InsertAsync(It.Is<User>(x => x.PasswordHash == "PBKDF2-NEW" && x.CreatedAt == NOW)), Times.Once);
    }

    [Fact]
    public async Task CreateAsync_ShouldThrowConflict_WhenEmailAlreadyExistsIgnoringCase()
    {
        _users.Setup(u => u.ExistsEmailAsync("maria@abipesca.org", null)).ReturnsAsync(true);

        var act = () => _sut.CreateAsync(Valid());

        (await act.Should().ThrowAsync<ConflictException>()).WithMessage(AuthService.EMAIL_IN_USE);
        _users.Verify(u => u.InsertAsync(It.IsAny<User>()), Times.Never);
    }

    [Fact]
    public async Task CreateAsync_ShouldThrowValidation_WhenRoleDoesNotExist()
    {
        var info = Valid();
        info.Roles = new List<string> { "inexistente" };

        var act = () => _sut.CreateAsync(info);

        await act.Should().ThrowAsync<Abipesca.Domain.Exceptions.ValidationException>();
        _users.Verify(u => u.InsertAsync(It.IsAny<User>()), Times.Never);
    }

    [Theory]
    [InlineData("", "maria@abipesca.org", "Senha@123")]
    [InlineData("Maria", "email-invalido", "Senha@123")]
    [InlineData("Maria", "maria@abipesca.org", "123")]
    public async Task CreateAsync_ShouldThrowValidation_WhenInputIsInvalid(string name, string email, string password)
    {
        var act = () => _sut.CreateAsync(new UserCreateInfo { Name = name, Email = email, Password = password });

        await act.Should().ThrowAsync<FluentValidation.ValidationException>();
        _users.Verify(u => u.InsertAsync(It.IsAny<User>()), Times.Never);
    }

    [Fact]
    public async Task CreateAsync_ShouldDefaultToActiveNonAdmin()
    {
        var result = await _sut.CreateAsync(new UserCreateInfo { Name = "João", Email = "joao@abipesca.org", Password = "Senha@123" });

        result.IsAdmin.Should().BeFalse();
        result.IsActive.Should().BeTrue();
        result.Roles.Should().BeEmpty();
    }

    private sealed class FixedTimeProvider : TimeProvider
    {
        private readonly DateTimeOffset _now;
        public FixedTimeProvider(DateTime now) => _now = new DateTimeOffset(now);
        public override DateTimeOffset GetUtcNow() => _now;
    }
}
