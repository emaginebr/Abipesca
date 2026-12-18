using Abipesca.Infra.Interfaces.AppServices;
using Microsoft.AspNetCore.Identity;

namespace Abipesca.Infra.AppServices;

/// <summary>
/// PBKDF2-HMAC-SHA256 with salt (ASP.NET Core Identity v3). Also verifies legacy BCrypt hashes
/// migrated from NAuth ("$2" prefix), always flagging them for rehash.
/// </summary>
public class PasswordHashAppService : IPasswordHashAppService
{
    private const string BCRYPT_PREFIX = "$2";
    private static readonly object HASH_OWNER = new();
    private readonly PasswordHasher<object> _hasher = new();

    public string Hash(string password) => _hasher.HashPassword(HASH_OWNER, password);

    public (bool Valid, bool NeedsRehash) Verify(string passwordHash, string password)
    {
        if (string.IsNullOrEmpty(passwordHash) || password == null)
            return (false, false);

        if (passwordHash.StartsWith(BCRYPT_PREFIX, StringComparison.Ordinal))
        {
            try
            {
                var valid = BCrypt.Net.BCrypt.Verify(password, passwordHash);
                return (valid, valid);
            }
            catch (BCrypt.Net.SaltParseException)
            {
                return (false, false);
            }
        }

        try
        {
            var result = _hasher.VerifyHashedPassword(HASH_OWNER, passwordHash, password);
            return (result != PasswordVerificationResult.Failed,
                    result == PasswordVerificationResult.SuccessRehashNeeded);
        }
        catch (FormatException)
        {
            return (false, false);
        }
    }
}
