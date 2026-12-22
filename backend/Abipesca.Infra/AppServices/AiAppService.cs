using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Abipesca.DTO.Ai;
using Abipesca.DTO.Settings;
using Abipesca.Infra.Interfaces.AppServices;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace Abipesca.Infra.AppServices;

/// <summary>
/// OpenAI-compatible client (Qwen / Alibaba Model Studio). Per-call timeouts from AiSettings; never logs the
/// API key nor the full provider body.
/// </summary>
public class AiAppService : IAiAppService
{
    public const string HTTP_CLIENT_NAME = "Ai";
    public const string DOWNLOAD_CLIENT_NAME = "AiDownload";
    public const int MAX_IMAGE_BYTES = 10 * 1024 * 1024;
    private const int ERROR_SNIPPET = 300;
    private const string IMAGE_PATH = "services/aigc/multimodal-generation/generation";

    private static readonly JsonSerializerOptions JSON_OPTIONS = new()
    {
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull
    };

    private readonly IHttpClientFactory _httpClientFactory;
    private readonly AiSettings _settings;
    private readonly ILogger<AiAppService> _logger;

    public AiAppService(IHttpClientFactory httpClientFactory, IOptions<AiSettings> settings, ILogger<AiAppService> logger)
    {
        _httpClientFactory = httpClientFactory;
        _settings = settings.Value;
        _logger = logger;
    }

    public async Task<string> CompleteJsonAsync(string systemPrompt, string userPrompt, CancellationToken cancellationToken = default)
    {
        var body = new
        {
            model = _settings.TextModel,
            messages = new object[]
            {
                new { role = "system", content = systemPrompt },
                new { role = "user", content = userPrompt }
            },
            response_format = new { type = "json_object" },
            // Qwen 3.x reasons by default: slower and unnecessary for structured output.
            enable_thinking = false
        };

        using var doc = await PostAsync(_settings.BaseUrl, "chat/completions", body, _settings.TextTimeoutSeconds, cancellationToken);
        try
        {
            var content = doc.RootElement.GetProperty("choices")[0].GetProperty("message").GetProperty("content").GetString();
            if (string.IsNullOrWhiteSpace(content))
                throw new AiProviderException("Resposta vazia do provedor de IA.");
            return content;
        }
        catch (Exception ex) when (ex is KeyNotFoundException or InvalidOperationException or IndexOutOfRangeException)
        {
            throw new AiProviderException("Resposta inesperada do provedor de IA.", ex);
        }
    }

    public async Task<AiImageData> GenerateImageAsync(string prompt, CancellationToken cancellationToken = default)
    {
        // Alibaba native multimodal API (qwen-image): the OpenAI-compatible mode has no image endpoint.
        var body = new
        {
            model = _settings.ImageModel,
            input = new
            {
                messages = new object[]
                {
                    new { role = "user", content = new object[] { new { text = prompt } } }
                }
            },
            parameters = new
            {
                n = 1,
                size = string.IsNullOrWhiteSpace(_settings.ImageSize) ? null : _settings.ImageSize.Trim()
            }
        };

        using var timeout = CreateTimeout(_settings.ImageTimeoutSeconds, cancellationToken);
        using var doc = await PostAsync(_settings.EffectiveImageBaseUrl, IMAGE_PATH, body, _settings.ImageTimeoutSeconds, timeout.Token);

        string? url = null;
        try
        {
            foreach (var part in doc.RootElement.GetProperty("output").GetProperty("choices")[0]
                         .GetProperty("message").GetProperty("content").EnumerateArray())
            {
                if (part.TryGetProperty("image", out var image) && image.ValueKind == JsonValueKind.String)
                {
                    url = image.GetString();
                    break;
                }
            }
        }
        catch (Exception ex) when (ex is KeyNotFoundException or InvalidOperationException or IndexOutOfRangeException)
        {
            throw new AiProviderException("Resposta inesperada do provedor de IA.", ex);
        }

        if (string.IsNullOrEmpty(url))
            throw new AiProviderException("O provedor de IA não devolveu a imagem.");
        return await DownloadAsync(url, timeout.Token, cancellationToken);
    }

    private async Task<JsonDocument> PostAsync(string baseUrl, string path, object body, int timeoutSeconds, CancellationToken cancellationToken)
    {
        var client = _httpClientFactory.CreateClient(HTTP_CLIENT_NAME);
        using var request = new HttpRequestMessage(HttpMethod.Post, BuildUri(baseUrl, path))
        {
            Content = JsonContent.Create(body, options: JSON_OPTIONS)
        };
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", _settings.ApiKey.Trim());
        request.Headers.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));

        using var timeout = CreateTimeout(timeoutSeconds, cancellationToken);
        try
        {
            using var response = await client.SendAsync(request, timeout.Token);
            var text = await response.Content.ReadAsStringAsync(timeout.Token);
            if (!response.IsSuccessStatusCode)
            {
                _logger.LogWarning("AI provider returned {Status} on {Path}: {Body}", (int)response.StatusCode, path,
                    text.Length > ERROR_SNIPPET ? text[..ERROR_SNIPPET] : text);
                throw new AiProviderException($"O provedor de IA respondeu {(int)response.StatusCode}.");
            }
            return JsonDocument.Parse(text);
        }
        catch (OperationCanceledException ex) when (!cancellationToken.IsCancellationRequested)
        {
            throw new AiProviderException("Tempo esgotado aguardando o provedor de IA.", ex);
        }
        catch (HttpRequestException ex)
        {
            throw new AiProviderException("Falha de comunicação com o provedor de IA.", ex);
        }
        catch (JsonException ex)
        {
            throw new AiProviderException("Resposta inválida do provedor de IA.", ex);
        }
    }

    private async Task<AiImageData> DownloadAsync(string url, CancellationToken token, CancellationToken callerToken)
    {
        if (!Uri.TryCreate(url, UriKind.Absolute, out var uri) || uri.Scheme != Uri.UriSchemeHttps)
            throw new AiProviderException("URL de imagem inválida devolvida pelo provedor de IA.");

        var client = _httpClientFactory.CreateClient(DOWNLOAD_CLIENT_NAME);
        try
        {
            using var response = await client.GetAsync(uri, HttpCompletionOption.ResponseHeadersRead, token);
            if (!response.IsSuccessStatusCode)
                throw new AiProviderException($"Falha ao baixar a imagem gerada ({(int)response.StatusCode}).");
            if (response.Content.Headers.ContentLength > MAX_IMAGE_BYTES)
                throw new AiProviderException("Imagem gerada grande demais.");

            await using var stream = await response.Content.ReadAsStreamAsync(token);
            using var buffer = new MemoryStream();
            var chunk = new byte[81920];
            int read;
            while ((read = await stream.ReadAsync(chunk, token)) > 0)
            {
                if (buffer.Length + read > MAX_IMAGE_BYTES)
                    throw new AiProviderException("Imagem gerada grande demais.");
                buffer.Write(chunk, 0, read);
            }
            var bytes = buffer.ToArray();
            return new AiImageData { Bytes = bytes, ContentType = SniffContentType(bytes) };
        }
        catch (OperationCanceledException ex) when (!callerToken.IsCancellationRequested)
        {
            throw new AiProviderException("Tempo esgotado baixando a imagem gerada.", ex);
        }
        catch (HttpRequestException ex)
        {
            throw new AiProviderException("Falha ao baixar a imagem gerada.", ex);
        }
    }

    private static CancellationTokenSource CreateTimeout(int seconds, CancellationToken cancellationToken)
    {
        var cts = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        cts.CancelAfter(TimeSpan.FromSeconds(seconds > 0 ? seconds : 60));
        return cts;
    }

    private static Uri BuildUri(string baseUrl, string path)
    {
        var root = (baseUrl ?? string.Empty).Trim();
        if (!root.EndsWith('/')) root += "/";
        return new Uri(new Uri(root), path);
    }

    /// <summary>Content type from the magic bytes (NewsImageService re-validates the signature before S3).</summary>
    public static string SniffContentType(byte[] bytes)
    {
        if (bytes.Length >= 3 && bytes[0] == 0xFF && bytes[1] == 0xD8 && bytes[2] == 0xFF) return "image/jpeg";
        if (bytes.Length >= 12 && bytes[0] == (byte)'R' && bytes[1] == (byte)'I' && bytes[2] == (byte)'F' && bytes[3] == (byte)'F'
            && bytes[8] == (byte)'W' && bytes[9] == (byte)'E' && bytes[10] == (byte)'B' && bytes[11] == (byte)'P') return "image/webp";
        return "image/png";
    }
}
