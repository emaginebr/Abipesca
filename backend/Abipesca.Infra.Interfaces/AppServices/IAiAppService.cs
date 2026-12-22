using Abipesca.DTO.Ai;

namespace Abipesca.Infra.Interfaces.AppServices;

/// <summary>OpenAI-compatible provider (Qwen). Throws <see cref="AiProviderException"/> on any provider failure or timeout.</summary>
public interface IAiAppService
{
    /// <summary>POST /chat/completions with response_format json_object; returns the message content (raw JSON text).</summary>
    Task<string> CompleteJsonAsync(string systemPrompt, string userPrompt, CancellationToken cancellationToken = default);

    /// <summary>Generates one image (Alibaba native multimodal API) and downloads it from the returned URL.</summary>
    Task<AiImageData> GenerateImageAsync(string prompt, CancellationToken cancellationToken = default);
}

public class AiProviderException : Exception
{
    public AiProviderException(string message, Exception? inner = null) : base(message, inner) { }
}
