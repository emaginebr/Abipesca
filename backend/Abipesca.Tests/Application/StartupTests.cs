using Abipesca.Application;
using Abipesca.DTO.Settings;
using FluentAssertions;

namespace Abipesca.Tests.Application;

public class StartupTests
{
    [Theory]
    [InlineData("")]
    [InlineData("short-secret")]
    [InlineData("0123456789012345678901234567890")] // 31 bytes
    [InlineData("çççççççççççççççççççççççççççççççççççççççç")] // non-ASCII
    public void ValidateJwtSettings_ShouldThrow_WhenSecretIsInvalid(string secret)
    {
        var act = () => Startup.ValidateJwtSettings(new JwtSettings { Secret = secret });

        act.Should().Throw<InvalidOperationException>();
    }

    [Fact]
    public void ValidateJwtSettings_ShouldThrow_WhenExpirationDaysIsNotPositive()
    {
        var act = () => Startup.ValidateJwtSettings(new JwtSettings { Secret = new string('x', 32), ExpirationDays = 0 });

        act.Should().Throw<InvalidOperationException>();
    }

    [Fact]
    public void ValidateJwtSettings_ShouldAccept_When32AsciiBytesAndDefaults()
    {
        var settings = new JwtSettings { Secret = new string('x', 32) };

        var act = () => Startup.ValidateJwtSettings(settings);

        act.Should().NotThrow();
        settings.Issuer.Should().Be("NAuth");
        settings.Audience.Should().Be("NAuth.API");
        settings.ExpirationDays.Should().Be(90);
    }
}
