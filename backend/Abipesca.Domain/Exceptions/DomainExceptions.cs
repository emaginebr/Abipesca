namespace Abipesca.Domain.Exceptions;

/// <summary>Base of the business exceptions mapped to HTTP status codes by the API.</summary>
public abstract class AppException : Exception
{
    public IReadOnlyList<string> Errors { get; }

    protected AppException(string message, IEnumerable<string>? errors = null) : base(message)
    {
        Errors = errors?.ToList() ?? new List<string>();
    }
}

/// <summary>401</summary>
public class UnauthorizedException : AppException
{
    public UnauthorizedException(string message = "Não autorizado.") : base(message) { }
}

/// <summary>403</summary>
public class ForbiddenException : AppException
{
    public ForbiddenException(string message = "Acesso negado.") : base(message) { }
}

/// <summary>404</summary>
public class NotFoundException : AppException
{
    public NotFoundException(string message = "Registro não encontrado.") : base(message) { }
}

/// <summary>409</summary>
public class ConflictException : AppException
{
    public ConflictException(string message) : base(message) { }
}

/// <summary>400 (business rule)</summary>
public class ValidationException : AppException
{
    public ValidationException(string message, IEnumerable<string>? errors = null) : base(message, errors) { }
}

/// <summary>503 (optional dependency not configured, e.g. S3 storage)</summary>
public class ServiceUnavailableException : AppException
{
    public ServiceUnavailableException(string message) : base(message) { }
}

/// <summary>429 (per-user quota exhausted)</summary>
public class TooManyRequestsException : AppException
{
    public TooManyRequestsException(string message) : base(message) { }
}

/// <summary>502 (external provider failed or timed out)</summary>
public class ExternalServiceException : AppException
{
    public ExternalServiceException(string message) : base(message) { }
}
