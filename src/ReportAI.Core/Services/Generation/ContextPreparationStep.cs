using System.Text.Json;
using ReportAI.Core.Interfaces;

namespace ReportAI.Core.Services.Generation;

public class ContextPreparationStep : IPipelineStep
{
    // Note: This step needs DB access. We'll inject a context provider interface.
    private readonly IContextDataProvider _contextProvider;

    public ContextPreparationStep(IContextDataProvider contextProvider)
    {
        _contextProvider = contextProvider;
    }

    public int StepNumber => 1;
    public string StepName => "Preparación de contexto";

    public async Task<JsonDocument> ExecuteAsync(JsonDocument input, CancellationToken ct = default)
    {
        var reportId = input.RootElement.GetProperty("reportId").GetGuid();
        var contextBundle = await _contextProvider.GetContextBundleAsync(reportId, ct);
        return contextBundle;
    }

    public Task<JsonDocument?> FallbackAsync(JsonDocument input, Exception error, CancellationToken ct = default)
    {
        // Return a limited context bundle without historical data
        var reportId = input.RootElement.GetProperty("reportId").GetGuid();
        var fallback = JsonDocument.Parse(JsonSerializer.Serialize(new
        {
            reportId,
            context_limited = true,
            error = error.Message
        }));
        return Task.FromResult<JsonDocument?>(fallback);
    }
}
