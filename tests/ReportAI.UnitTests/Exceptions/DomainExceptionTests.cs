using ReportAI.Core.Exceptions;

namespace ReportAI.UnitTests.Exceptions;

public class DomainExceptionTests
{
    [Fact]
    public void DomainException_DefaultStatusCode_Is400()
    {
        var ex = new DomainException("Bad request");

        Assert.Equal(400, ex.StatusCode);
        Assert.Equal("Bad request", ex.Message);
    }

    [Fact]
    public void DomainException_CustomStatusCode_IsPreserved()
    {
        var ex = new DomainException("Custom error", 422);

        Assert.Equal(422, ex.StatusCode);
    }

    [Fact]
    public void NotFoundException_StatusCode_Is404()
    {
        var id = Guid.NewGuid();
        var ex = new NotFoundException("Patient", id);

        Assert.Equal(404, ex.StatusCode);
        Assert.Contains("Patient", ex.Message);
        Assert.Contains(id.ToString(), ex.Message);
    }

    [Fact]
    public void UnauthorizedException_StatusCode_Is401()
    {
        var ex = new UnauthorizedException();

        Assert.Equal(401, ex.StatusCode);
        Assert.Equal("Unauthorized", ex.Message);
    }

    [Fact]
    public void UnauthorizedException_CustomMessage()
    {
        var ex = new UnauthorizedException("Token expired");

        Assert.Equal(401, ex.StatusCode);
        Assert.Equal("Token expired", ex.Message);
    }

    [Fact]
    public void ForbiddenException_StatusCode_Is403()
    {
        var ex = new ForbiddenException();

        Assert.Equal(403, ex.StatusCode);
        Assert.Equal("Forbidden", ex.Message);
    }

    [Fact]
    public void ForbiddenException_CustomMessage()
    {
        var ex = new ForbiddenException("No access to this tenant");

        Assert.Equal(403, ex.StatusCode);
        Assert.Equal("No access to this tenant", ex.Message);
    }

    [Fact]
    public void ConflictException_StatusCode_Is409()
    {
        var ex = new ConflictException("Email already exists");

        Assert.Equal(409, ex.StatusCode);
        Assert.Equal("Email already exists", ex.Message);
    }

    [Fact]
    public void AllExceptions_InheritFromDomainException()
    {
        Assert.IsAssignableFrom<DomainException>(new NotFoundException("X", Guid.Empty));
        Assert.IsAssignableFrom<DomainException>(new UnauthorizedException());
        Assert.IsAssignableFrom<DomainException>(new ForbiddenException());
        Assert.IsAssignableFrom<DomainException>(new ConflictException("conflict"));
    }

    [Fact]
    public void AllExceptions_InheritFromException()
    {
        Assert.IsAssignableFrom<Exception>(new DomainException("test"));
        Assert.IsAssignableFrom<Exception>(new NotFoundException("X", Guid.Empty));
    }
}
