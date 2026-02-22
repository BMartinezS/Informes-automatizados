using System.Text.Json;

namespace ReportAI.Core.Interfaces;

public interface IPipelineStep
{
    int StepNumber { get; }
    string StepName { get; }
    Task<JsonDocument> ExecuteAsync(JsonDocument input, CancellationToken ct = default);
    Task<JsonDocument?> FallbackAsync(JsonDocument input, Exception error, CancellationToken ct = default);
}
