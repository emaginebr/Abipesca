namespace Abipesca.Domain.Ai;

public enum AiGenerationKind
{
    Article = 1,
    Image = 2,
    Review = 3
}

/// <summary>One call to the AI provider (success or failure): daily quota and audit. Never stores the prompt or the key.</summary>
public class AiGeneration
{
    public const int ERROR_MAX_LENGTH = 500;

    public long AiGenerationId { get; set; }
    public long UserId { get; set; }
    public AiGenerationKind Kind { get; set; }
    public bool Success { get; set; }
    public long? ArticleId { get; set; }
    public string? ImageKey { get; set; }
    public string? Error { get; set; }
    public DateTime CreatedAt { get; set; }

    public static bool IsText(AiGenerationKind kind) => kind is AiGenerationKind.Article or AiGenerationKind.Review;
}
