namespace ReportAI.Core.Exceptions;

public class DomainException : Exception
{
    public int StatusCode { get; }

    public DomainException(string message, int statusCode = 400) : base(message)
    {
        StatusCode = statusCode;
    }
}

public class NotFoundException : DomainException
{
    public NotFoundException(string entity, Guid id)
        : base($"{entity} with id '{id}' was not found.", 404) { }
}

public class UnauthorizedException : DomainException
{
    public UnauthorizedException(string message = "Unauthorized")
        : base(message, 401) { }
}

public class ForbiddenException : DomainException
{
    public ForbiddenException(string message = "Forbidden")
        : base(message, 403) { }
}

public class ConflictException : DomainException
{
    public ConflictException(string message)
        : base(message, 409) { }
}
