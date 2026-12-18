using Abipesca.DTO.MailerSend;

namespace Abipesca.Infra.Interfaces.AppServices;

public interface IMailerSendAppService
{
    /// <summary>
    /// Sends an e-mail through MailerSend. When MailerSend:ApiKey is empty, logs a warning and returns
    /// a result with Skipped = true. Any API failure throws <see cref="MailerSendException"/>.
    /// </summary>
    Task<MailerSendResult> SendAsync(MailerSendEmailInfo email, CancellationToken cancellationToken = default);
}
