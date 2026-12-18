namespace Abipesca.Infra.Interfaces.AppServices;

public interface IPasswordHashAppService
{
    /// <summary>PBKDF2 (ASP.NET Core Identity v3 format).</summary>
    string Hash(string password);

    /// <summary>Verifies PBKDF2 or legacy BCrypt (NAuth) hashes. Legacy hashes return NeedsRehash = true.</summary>
    (bool Valid, bool NeedsRehash) Verify(string passwordHash, string password);
}
