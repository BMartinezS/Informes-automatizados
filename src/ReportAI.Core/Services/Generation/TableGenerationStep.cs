using System.Text.Json;
using ReportAI.Core.Interfaces;

namespace ReportAI.Core.Services.Generation;

public class TableGenerationStep : IPipelineStep
{
    public int StepNumber => 3;
    public string StepName => "Generación de tablas";

    public Task<JsonDocument> ExecuteAsync(JsonDocument input, CancellationToken ct = default)
    {
        var root = input.RootElement;
        var tables = new List<object>();

        if (root.TryGetProperty("instruments_applied", out var instruments))
        {
            foreach (var instrument in instruments.EnumerateArray())
            {
                var name = instrument.TryGetProperty("name", out var n) ? n.GetString() : "Instrumento";
                var scores = instrument.TryGetProperty("scores", out var s) ? s : default;

                tables.Add(new
                {
                    instrument_name = name,
                    scores = scores.ValueKind != JsonValueKind.Undefined ? JsonSerializer.Deserialize<object>(scores.GetRawText()) : null,
                    raw_data = true
                });
            }
        }

        var tableData = JsonDocument.Parse(JsonSerializer.Serialize(new { tables }));
        var merged = MergeJson(input, "table_data", tableData);
        return Task.FromResult(merged);
    }

    public Task<JsonDocument?> FallbackAsync(JsonDocument input, Exception error, CancellationToken ct = default)
    {
        var fallback = JsonDocument.Parse(JsonSerializer.Serialize(new
        {
            tables = Array.Empty<object>(),
            warning = "Verifique los puntajes ingresados."
        }));
        var merged = MergeJson(input, "table_data", fallback);
        return Task.FromResult<JsonDocument?>(merged);
    }

    private static JsonDocument MergeJson(JsonDocument original, string newKey, JsonDocument newValue)
    {
        var dict = JsonSerializer.Deserialize<Dictionary<string, JsonElement>>(original.RootElement.GetRawText())
            ?? new Dictionary<string, JsonElement>();
        dict[newKey] = newValue.RootElement;
        return JsonDocument.Parse(JsonSerializer.Serialize(dict));
    }
}
