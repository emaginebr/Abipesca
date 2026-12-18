using System.Text.Json.Serialization;

namespace Abipesca.DTO.Common;

public class ErrorResult
{
    [JsonPropertyName("sucesso")]
    public bool Sucesso { get; set; }

    [JsonPropertyName("mensagem")]
    public string Mensagem { get; set; } = string.Empty;

    [JsonPropertyName("erros")]
    public List<string> Erros { get; set; } = new();

    public static ErrorResult Of(string mensagem, IEnumerable<string>? erros = null) => new()
    {
        Sucesso = false,
        Mensagem = mensagem,
        Erros = erros?.ToList() ?? new List<string>()
    };
}
