using System.Text.Json;

namespace ReportAI.Core.Interfaces;

public interface IGenerationQueryService
{
    Task<GenerationStatusDto> GetGenerationStatusAsync(Guid reportId);
    Task<Stream> ExportReportDocxAsync(Guid reportId);
    Task<string> EnqueueGenerationAsync(Guid reportId);
}

public record GenerationStatusDto(
    Guid? JobId,
    string Status,
    int CurrentStep,
    JsonDocument? StepsCompleted,
    JsonDocument? ErrorLog,
    DateTime? StartedAt,
    DateTime? CompletedAt
);
