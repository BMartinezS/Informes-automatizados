using ReportAI.Core.Exceptions;
using ReportAI.Core.Interfaces;

namespace ReportAI.UnitTests.Services;

/// <summary>
/// Tests for IGenerationQueryService contract, DTOs, and exception behavior.
/// Database-dependent integration tests belong in ReportAI.IntegrationTests.
/// </summary>
public class GenerationQueryServiceTests
{
    // --- GenerationStatusDto ---

    [Fact]
    public void GenerationStatusDto_NoneStatus_HasNullJobId()
    {
        var status = new GenerationStatusDto(null, "none", 0, null, null, null, null);

        Assert.Null(status.JobId);
        Assert.Equal("none", status.Status);
        Assert.Equal(0, status.CurrentStep);
        Assert.Null(status.StepsCompleted);
        Assert.Null(status.ErrorLog);
        Assert.Null(status.StartedAt);
        Assert.Null(status.CompletedAt);
    }

    [Fact]
    public void GenerationStatusDto_CompletedStatus_HasAllFields()
    {
        var jobId = Guid.NewGuid();
        var startedAt = DateTime.UtcNow.AddMinutes(-1);
        var completedAt = DateTime.UtcNow;

        var status = new GenerationStatusDto(jobId, "completed", 7, null, null, startedAt, completedAt);

        Assert.Equal(jobId, status.JobId);
        Assert.Equal("completed", status.Status);
        Assert.Equal(7, status.CurrentStep);
        Assert.Equal(startedAt, status.StartedAt);
        Assert.Equal(completedAt, status.CompletedAt);
    }

    [Fact]
    public void GenerationStatusDto_IsRecord_SupportsEquality()
    {
        var jobId = Guid.NewGuid();
        var now = DateTime.UtcNow;
        var a = new GenerationStatusDto(jobId, "completed", 7, null, null, now, now);
        var b = new GenerationStatusDto(jobId, "completed", 7, null, null, now, now);

        Assert.Equal(a, b);
    }

    // --- Exception contract tests ---

    [Fact]
    public void NotFoundException_ContainsEntityNameAndId()
    {
        var id = Guid.NewGuid();
        var exception = new NotFoundException("Report", id);

        Assert.Contains("Report", exception.Message);
        Assert.Contains(id.ToString(), exception.Message);
        Assert.Equal(404, exception.StatusCode);
    }

    [Fact]
    public void ForbiddenException_ContainsMessage()
    {
        var exception = new ForbiddenException("No tiene acceso a este informe");

        Assert.Equal("No tiene acceso a este informe", exception.Message);
    }

    [Fact]
    public void DomainException_NoExportedFile_HasCorrectStatusCode()
    {
        var exception = new DomainException("El informe no tiene un documento exportado. Genere el informe primero.", 404);

        Assert.Contains("no tiene un documento exportado", exception.Message);
        Assert.Equal(404, exception.StatusCode);
    }

    // --- Interface contract tests ---

    [Fact]
    public void IGenerationQueryService_HasRequiredMethods()
    {
        var type = typeof(IGenerationQueryService);

        Assert.NotNull(type.GetMethod("GetGenerationStatusAsync"));
        Assert.NotNull(type.GetMethod("ExportReportDocxAsync"));
        Assert.NotNull(type.GetMethod("EnqueueGenerationAsync"));
    }

    [Fact]
    public void EnqueueGenerationAsync_ReturnType_IsTaskString()
    {
        var method = typeof(IGenerationQueryService).GetMethod("EnqueueGenerationAsync");
        Assert.Equal(typeof(Task<string>), method!.ReturnType);
    }

    [Fact]
    public void ExportReportDocxAsync_ReturnType_IsTaskStream()
    {
        var method = typeof(IGenerationQueryService).GetMethod("ExportReportDocxAsync");
        Assert.Equal(typeof(Task<Stream>), method!.ReturnType);
    }

    [Fact]
    public void GetGenerationStatusAsync_ReturnType_IsTaskGenerationStatusDto()
    {
        var method = typeof(IGenerationQueryService).GetMethod("GetGenerationStatusAsync");
        Assert.Equal(typeof(Task<GenerationStatusDto>), method!.ReturnType);
    }

    [Fact]
    public void EnqueueGenerationAsync_ParameterType_IsGuid()
    {
        var method = typeof(IGenerationQueryService).GetMethod("EnqueueGenerationAsync");
        var parameters = method!.GetParameters();
        Assert.Single(parameters);
        Assert.Equal(typeof(Guid), parameters[0].ParameterType);
    }
}
