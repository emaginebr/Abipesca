namespace Abipesca.Domain.Models;

public class PasswordReset
{
    public static readonly TimeSpan VALIDITY = TimeSpan.FromHours(1);

    public long PasswordResetId { get; set; }
    public long UserId { get; set; }
    /// <summary>SHA-256 hex of the token (the token itself is never stored).</summary>
    public string TokenHash { get; set; } = string.Empty;
    public DateTime ExpiresAt { get; set; }
    public DateTime? UsedAt { get; set; }
    public DateTime CreatedAt { get; set; }
    public User? User { get; set; }

    public bool IsValid(DateTime utcNow) => UsedAt == null && ExpiresAt > utcNow;
}
