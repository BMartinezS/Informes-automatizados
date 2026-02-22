using System.Text.Json;
using Microsoft.Extensions.Options;
using ReportAI.Core.Configuration;
using ReportAI.Core.Interfaces;

namespace ReportAI.Core.Services.Generation;

public class ClinicalInterpretationStep : IPipelineStep
{
    private readonly ILlmClient _llm;
    private readonly LlmModelOptions _models;

    public ClinicalInterpretationStep(ILlmClient llm, IOptions<LlmModelOptions> models)
    {
        _llm = llm;
        _models = models.Value;
    }

    public int StepNumber => 4;
    public string StepName => "Interpretación clínica";

    public async Task<JsonDocument> ExecuteAsync(JsonDocument input, CancellationToken ct = default)
    {
        var root = input.RootElement;
        var structuredSections = root.TryGetProperty("structured_sections", out var ss) ? ss.GetRawText() : "{}";
        var tableData = root.TryGetProperty("table_data", out var td) ? td.GetRawText() : "{}";
        var previousSessions = root.TryGetProperty("previous_sessions", out var ps) ? ps.GetRawText() : "[]";
        var previousResults = root.TryGetProperty("previous_instrument_results", out var pr) ? pr.GetRawText() : "[]";
        var activeObjectives = root.TryGetProperty("active_objectives", out var ao) ? ao.GetRawText() : "[]";

        var systemPrompt = @"Eres un asistente de redacción clínica especializado en neurorrehabilitación.

Tu rol es generar interpretaciones clínicas basadas en los datos proporcionados. El profesional revisará y editará tu trabajo.

REGLAS ESTRICTAS:
1. Basa tus interpretaciones SOLO en los datos proporcionados
2. Cuando hagas una inferencia que no esté directamente en los datos, márcala con [INFERIDO]
3. NO inventes puntajes, datos ni observaciones
4. Si los datos son insuficientes para una interpretación, escribe ""Datos insuficientes para interpretación. Complete manualmente.""
5. Compara con sesiones anteriores SOLO si hay datos comparativos disponibles
6. Usa terminología clínica apropiada
7. Responde SOLO en JSON válido";

        var userMessage = $@"DATOS DE LA SESIÓN:
{structuredSections}

RESULTADOS DE INSTRUMENTOS:
{tableData}

HISTORIAL DEL PACIENTE (últimas sesiones):
{previousSessions}

RESULTADOS PREVIOS DE INSTRUMENTOS:
{previousResults}

OBJETIVOS ACTIVOS DEL PLAN:
{activeObjectives}

Responde con:
{{
  ""interpretations"": [
    {{
      ""section_key"": ""section_name"",
      ""content"": ""Interpretación clínica..."",
      ""confidence_markers"": []
    }}
  ]
}}";

        var response = await _llm.CompleteAsync(_models.StrongModel, systemPrompt, userMessage, 4096, ct);
        var interpretations = JsonDocument.Parse(response);
        return MergeJson(input, "clinical_interpretations", interpretations);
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
            // Try with light model as fallback
            try
            {
                var root = input.RootElement;
                var structuredSections = root.TryGetProperty("structured_sections", out var ss) ? ss.GetRawText() : "{}";
                var tableData = root.TryGetProperty("table_data", out var td) ? td.GetRawText() : "{}";

                var systemPrompt = "Eres un asistente clínico. Genera interpretaciones breves basadas SOLO en los datos proporcionados. Responde en JSON válido.";
                var userMessage = $"Datos:\n{structuredSections}\n\nInstrumentos:\n{tableData}\n\nResponde con: {{\"interpretations\": [{{\"section_key\": \"...\", \"content\": \"...\", \"confidence_markers\": []}}]}}";

                var response = await _llm.CompleteAsync(_models.LightModel, systemPrompt, userMessage, 2048, ct);
                var interpretations = JsonDocument.Parse(response);
                return MergeJson(input, "clinical_interpretations", interpretations);
            }
            catch
            {
                var fallback = JsonDocument.Parse(JsonSerializer.Serialize(new
                {
                    interpretations = new[]
                    {
                        new { section_key = "clinical_interpretation", content = "Complete la interpretación clínica manualmente.", confidence_markers = Array.Empty<object>() }
                    }
                }));
                return MergeJson(input, "clinical_interpretations", fallback);
            }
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
