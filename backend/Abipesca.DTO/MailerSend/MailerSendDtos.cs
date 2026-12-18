using System.Net;
using System.Text.Json.Serialization;

namespace Abipesca.DTO.MailerSend;

public class MailerSendRecipientInfo
{
    [JsonPropertyName("email")]
    public string Email { get; set; } = string.Empty;

    [JsonPropertyName("name")]
    public string? Name { get; set; }
}

/// <summary>POST /v1/email payload (snake_case, nulls ignored).</summary>
public class MailerSendEmailInfo
{
    [JsonPropertyName("from")]
    public MailerSendRecipientInfo? From { get; set; }

    [JsonPropertyName("to")]
    public List<MailerSendRecipientInfo> To { get; set; } = new();

    [JsonPropertyName("reply_to")]
    public MailerSendRecipientInfo? ReplyTo { get; set; }

    [JsonPropertyName("subject")]
    public string? Subject { get; set; }

    [JsonPropertyName("html")]
    public string? Html { get; set; }

    [JsonPropertyName("text")]
    public string? Text { get; set; }

    [JsonPropertyName("template_id")]
    public string? TemplateId { get; set; }

    [JsonPropertyName("tags")]
    public List<string>? Tags { get; set; }
}

/// <summary>Result of an accepted (202) or skipped send.</summary>
public class MailerSendResult
{
    /// <summary>x-message-id (null when skipped or all recipients suppressed).</summary>
    public string? MessageId { get; set; }

    /// <summary>True when MailerSend:ApiKey is empty and nothing was sent.</summary>
    public bool Skipped { get; set; }

    public bool Paused { get; set; }

    public bool AllSuppressed { get; set; }

    public List<string> SuppressedRecipients { get; set; } = new();

    public int? QuotaRemaining { get; set; }
}

public class MailerSendErrorInfo
{
    [JsonPropertyName("message")]
    public string? Message { get; set; }

    [JsonPropertyName("errors")]
    public Dictionary<string, List<string>>? Errors { get; set; }
}

public class MailerSendWarningResponse
{
    [JsonPropertyName("message")]
    public string? Message { get; set; }

    [JsonPropertyName("warnings")]
    public List<MailerSendWarningInfo>? Warnings { get; set; }
}

public class MailerSendWarningInfo
{
    [JsonPropertyName("type")]
    public string? Type { get; set; }

    [JsonPropertyName("recipients")]
    public List<MailerSendRecipientInfo>? Recipients { get; set; }
}

public class MailerSendException : Exception
{
    public HttpStatusCode? StatusCode { get; }
    public int? RetryAfterSeconds { get; }
    public IReadOnlyDictionary<string, List<string>> Errors { get; }

    public MailerSendException(string message, HttpStatusCode? statusCode = null, int? retryAfterSeconds = null,
        IReadOnlyDictionary<string, List<string>>? errors = null, Exception? inner = null)
        : base(message, inner)
    {
        StatusCode = statusCode;
        RetryAfterSeconds = retryAfterSeconds;
        Errors = errors ?? new Dictionary<string, List<string>>();
    }

    public bool IsTransient => StatusCode is null || StatusCode == (HttpStatusCode)429 || (int)StatusCode >= 500;
}
