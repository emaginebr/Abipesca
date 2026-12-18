using Abipesca.Infra.AppServices;
using FluentAssertions;

namespace Abipesca.Tests.Infra;

public class PasswordHashAppServiceTests
{
    private readonly PasswordHashAppService _sut = new();

    [Fact]
    public void Verify_ShouldSucceedWithoutRehash_WhenPbkdf2PasswordIsCorrect()
    {
        var hash = _sut.Hash("Senha@12345");

        var (valid, needsRehash) = _sut.Verify(hash, "Senha@12345");

        hash.Should().NotBe("Senha@12345").And.NotStartWith("$2");
        valid.Should().BeTrue();
        needsRehash.Should().BeFalse();
    }

    [Fact]
    public void Verify_ShouldFail_WhenPbkdf2PasswordIsWrong()
    {
        var hash = _sut.Hash("Senha@12345");

        _sut.Verify(hash, "outra-senha").Valid.Should().BeFalse();
    }

    [Fact]
    public void Hash_ShouldProduceDifferentHashes_WhenCalledTwiceWithSamePassword()
    {
        _sut.Hash("Senha@12345").Should().NotBe(_sut.Hash("Senha@12345"));
    }

    [Fact]
    public void Verify_ShouldSucceedAndRequestRehash_WhenLegacyBCryptHashIsValid()
    {
        var legacy = BCrypt.Net.BCrypt.HashPassword("Senha@12345", workFactor: 4);

        var (valid, needsRehash) = _sut.Verify(legacy, "Senha@12345");

        valid.Should().BeTrue();
        needsRehash.Should().BeTrue();
    }

    [Fact]
    public void Verify_ShouldFailWithoutRehash_WhenLegacyBCryptPasswordIsWrong()
    {
        var legacy = BCrypt.Net.BCrypt.HashPassword("Senha@12345", workFactor: 4);

        _sut.Verify(legacy, "errada").Should().Be((false, false));
    }

    [Theory]
    [InlineData("")]
    [InlineData("not-a-hash")]
    [InlineData("$2a$invalid")]
    public void Verify_ShouldFail_WhenHashIsMalformed(string hash)
    {
        _sut.Verify(hash, "Senha@12345").Valid.Should().BeFalse();
    }
}
