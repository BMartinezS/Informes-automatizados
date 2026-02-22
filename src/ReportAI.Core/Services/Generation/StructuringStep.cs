using System.Text.Json;
using Microsoft.Extensions.Options;
using ReportAI.Core.Configuration;
using ReportAI.Core.Interfaces;

namespace ReportAI.Core.Services.Generation;

public class StructuringStep : IPipelineStep
{
    private readonly ILlmClient _llm;
    private readonly LlmModelOptions _models;

    public StructuringStep(ILlmClient llm, IOptions<LlmModelOptions> models)
    {
        _llm = llm;
        _models = models.Value;
    }

    public int StepNumber => 2;
    public string StepName => "Estructuración";

    public async Task<JsonDocument> ExecuteAsync(JsonDocument input, CancellationToken ct = default)
    {
        var root = input.RootElement;
        var templateSections = root.TryGetProperty("template_sections", out var ts) ? ts.GetRawText() : "[]";
        var notes = root.TryGetProperty("session", out var session) && session.TryGetProperty("notes", out var n) ? n.GetString() : "";
        var objectives = root.TryGetProperty("objectives_worked", out var obj) ? obj.GetRawText() : "[]";

        var systemPrompt = @"Eres un asistente de organización de notas clínicas.

Recibirás notas de una sesión clínica y una estructura de informe con secciones definidas.

Tu tarea es ORGANIZAR el contenido de las notas en las secciones correspondientes.

REGLAS:
- NO interpretes ni agregues información que no esté en las notas
- NO redactes, solo organiza el contenido en las secciones
- Si una nota no encaja en ninguna sección, colócala en ""observaciones_adicionales""
- Si una sección no tiene contenido correspondiente en las notas, déjala vacía
- Responde SOLO en JSON válido, sin markdown ni explicaciones";

        var userMessage = $@"Secciones del template:
{templateSections}

Notas de la sesión:
{notes}

Objetivos trabajados:
{objectives}

Responde con:
{{
  ""sections"": [
    {{
      ""key"": ""section_key"",
      ""raw_content"": ""contenido de las notas que corresponde a esta sección"",
      ""has_content"": true
    }}
  ]
}}";

        var response = await _llm.CompleteAsync(_models.LightModel, systemPrompt, userMessage, 2048, ct);
        var structured = JsonDocument.Parse(response);

        // Merge structured sections into the input context
        var merged = MergeJson(input, "structured_sections", structured);
        return merged;
    }

    public async Task<JsonDocument?> FallbackAsync(JsonDocument input, Exception error, CancellationToken ct = default)
    {
        // Retry once
        try
        {
            return await ExecuteAsync(input, ct);
        }
        catch
        {
            // Put raw notes in first section as fallback
            var notes = "";
            if (input.RootElement.TryGetProperty("session", out var session) && session.TryGetProperty("notes", out var n))
                notes = n.GetString() ?? "";

            var fallback = JsonDocument.Parse(JsonSerializer.Serialize(new
            {
                sections = new[]
                {
                    new { key = "content", raw_content = notes, has_content = !string.IsNullOrEmpty(notes) }
                }
            }));

            return MergeJson(input, "structured_sections", fallback);
        }
    }

    private static JsonDocument MergeJson(JsonDocument original, string newKey, JsonDocument newValue)
    {
        var dict = JsonSerializer.Deserialize<Dictionary<string, JsonElement>>(original.RootElement.GetRawText())
            ?? new Dictionary<string, JsonElement>();
        dict[newKey] = newValue.RootElement;
        return JsonDocument.Parse(JsonSerializer.Serialize(dict));
    }
}
