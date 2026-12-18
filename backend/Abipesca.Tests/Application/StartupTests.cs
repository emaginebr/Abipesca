using Abipesca.Application;
using Abipesca.DTO.Settings;
using Abipesca.Infra.Interfaces.AppServices;
using Amazon.S3;
using FluentAssertions;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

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

    // ---------- S3 storage ----------

    private static readonly Dictionary<string, string?> FULL_S3 = new()
    {
        ["S3:ServiceUrl"] = "https://nyc3.digitaloceanspaces.com",
        ["S3:Region"] = "nyc3",
        ["S3:BucketName"] = "bucket",
        ["S3:Folder"] = "abipesca",
        ["S3:AccessKey"] = "test-access-key",
        ["S3:SecretKey"] = "test-secret-key"
    };

    private static IConfiguration BuildConfiguration(IDictionary<string, string?> values, bool includeApp = false)
    {
        var all = new Dictionary<string, string?>(values);
        if (includeApp)
        {
            all["ConnectionStrings:Default"] = "Host=localhost;Database=abipesca;Username=x;Password=y";
            all["Jwt:Secret"] = new string('x', 64);
        }
        return new ConfigurationBuilder().AddInMemoryCollection(all).Build();
    }

    private static Dictionary<string, string?> FullS3With(string key, string? value)
    {
        var values = new Dictionary<string, string?>(FULL_S3) { [key] = value };
        return values;
    }

    [Fact]
    public void AddAbipesca_ShouldStartWithoutS3_WhenBucketIsEmpty()
    {
        var services = new ServiceCollection();
        var configuration = BuildConfiguration(new Dictionary<string, string?> { ["S3:Folder"] = "abipesca" }, includeApp: true);

        var act = () => services.AddAbipesca(configuration);

        act.Should().NotThrow();
        services.Should().NotContain(d => d.ServiceType == typeof(IS3AppService));
        services.Should().NotContain(d => d.ServiceType == typeof(IAmazonS3));
    }

    [Fact]
    public void AddAbipescaStorage_ShouldNotRegister_WhenBucketIsEmptyEvenWithOtherValues()
    {
        var services = new ServiceCollection();
        var configuration = BuildConfiguration(FullS3With("S3:BucketName", ""));

        services.AddAbipescaStorage(configuration);

        services.Should().NotContain(d => d.ServiceType == typeof(IS3AppService));
    }

    [Theory]
    [InlineData("S3:AccessKey", "")]
    [InlineData("S3:SecretKey", "")]
    [InlineData("S3:ServiceUrl", "")]
    [InlineData("S3:ServiceUrl", "nyc3.digitaloceanspaces.com")]
    [InlineData("S3:ServiceUrl", "ftp://nyc3.digitaloceanspaces.com")]
    [InlineData("S3:Folder", "")]
    [InlineData("S3:Folder", "/abipesca")]
    [InlineData("S3:Folder", "abipesca/../outro")]
    [InlineData("S3:PublicBaseUrl", "cdn.example.com")]
    public void AddAbipescaStorage_ShouldThrow_WhenBucketIsSetButConfigIsPartial(string key, string value)
    {
        var services = new ServiceCollection();
        var configuration = BuildConfiguration(FullS3With(key, value));

        var act = () => services.AddAbipescaStorage(configuration);

        act.Should().Throw<InvalidOperationException>().WithMessage("*S3*");
    }

    [Fact]
    public void AddAbipescaStorage_ShouldNotEchoSecrets_InValidationMessage()
    {
        var configuration = BuildConfiguration(FullS3With("S3:ServiceUrl", "invalid"));

        var act = () => new ServiceCollection().AddAbipescaStorage(configuration);

        act.Should().Throw<InvalidOperationException>()
            .Which.Message.Should().NotContain("test-access-key").And.NotContain("test-secret-key");
    }

    [Fact]
    public void AddAbipescaStorage_ShouldRegisterAndResolve_WhenConfigIsComplete()
    {
        var services = new ServiceCollection();
        services.AddLogging();
        services.AddSingleton(TimeProvider.System);
        services.AddAbipescaStorage(BuildConfiguration(FULL_S3));

        using var provider = services.BuildServiceProvider();
        using var scope = provider.CreateScope();

        scope.ServiceProvider.GetService<IS3AppService>().Should().NotBeNull();
        provider.GetService<IAmazonS3>().Should().BeOfType<AmazonS3Client>();
    }
}
