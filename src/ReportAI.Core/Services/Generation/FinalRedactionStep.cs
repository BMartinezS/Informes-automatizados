using System.Text.Json;
using Microsoft.Extensions.Options;
using ReportAI.Core.Configuration;
using ReportAI.Core.Interfaces;

namespace ReportAI.Core.Services.Generation;

public class FinalRedactionStep : IPipelineStep
{
    private readonly ILlmClient _llm;
    private readonly LlmModelOptions _models;

    public FinalRedactionStep(ILlmClient llm, IOptions<LlmModelOptions> models)
    {
        _llm = llm;
        _models = models.Value;
    }

    public int StepNumber => 5;
    public string StepName => "Redacción final";

    public async Task<JsonDocument> ExecuteAsync(JsonDocument input, CancellationToken ct = default)
    {
        var root = input.RootElement;
        var structuredSections = root.TryGetProperty("structured_sections", out var ss) ? ss.GetRawText() : "{}";
        var tableData = root.TryGetProperty("table_data", out var td) ? td.GetRawText() : "{}";
        var interpretations = root.TryGetProperty("clinical_interpretations", out var ci) ? ci.GetRawText() : "{}";
        var patient = root.TryGetProperty("patient", out var p) ? p.GetRawText() : "{}";
        var session = root.TryGetProperty("session", out var s) ? s.GetRawText() : "{}";
        var writingPrefs = root.TryGetProperty("writing_preferences", out var wp) ? wp.GetRawText() : "{}";

        var systemPrompt = @"Eres un redactor profesional de informes clínicos de neurorrehabilitación.

Redacta un informe completo usando el contenido estructurado proporcionado.

REGLAS:
1. Respeta EXACTAMENTE la estructura de secciones
2. Mantén las marcas [INFERIDO] del paso anterior
3. NO agregues información que no esté en los datos
4. Las tablas se pasan como datos estructurados, no las redactes en texto
5. Cada sección debe ser coherente con las anteriores
6. Responde SOLO en JSON válido";

        var userMessage = $@"CONTENIDO POR SECCIÓN:
{structuredSections}

DATOS DE TABLAS:
{tableData}

INTERPRETACIONES CLÍNICAS:
{interpretations}

DATOS DEL PACIENTE:
{patient}

DATOS DE LA SESIÓN:
{session}

PREFERENCIAS DE REDACCIÓN:
{writingPrefs}

Responde con:
{{
  ""sections"": [
    {{
      ""key"": ""section_key"",
      ""title"": ""Título de la sección"",
      ""content"": ""Texto redactado..."",
      ""has_table"": false
    }}
  ]
}}";

        var response = await _llm.CompleteAsync(_models.StrongModel, systemPrompt, userMessage, 4096, ct);
        var redacted = JsonDocument.Parse(response);
        return MergeJson(input, "final_json", redacted);
    }

    public async Task<JsonDocument?> FallbackAsync(JsonDocument input, Exception error, CancellationToken ct = default)
    {
        try
        {
            return await ExecuteAsync(input, ct);
        }
        catch
        {
            // Use structured sections + tables as-is
            var root = input.RootElement;
            var sections = new List<object>();

            if (root.TryGetProperty("structured_sections", out var ss))
            {
                if (ss.TryGetProperty("sections", out var secs))
                {
                    foreach (var sec in secs.EnumerateArray())
                    {
                        sections.Add(new
                        {
                            key = sec.TryGetProperty("key", out var k) ? k.GetString() : "section",
                            title = sec.TryGetProperty("key", out var k2) ? k2.GetString() : "Sección",
                            content = sec.TryGetProperty("raw_content", out var rc) ? rc.GetString() : "",
                            has_table = false
                        });
                    }
                }
            }

            var fallback = JsonDocument.Parse(JsonSerializer.Serialize(new { sections }));
            return MergeJson(input, "final_json", fallback);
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
