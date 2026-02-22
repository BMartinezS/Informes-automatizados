using System.Text.Json;
using Microsoft.Extensions.Options;
using ReportAI.Core.Configuration;
using ReportAI.Core.Interfaces;

namespace ReportAI.Core.Services.Generation;

public class ValidationStep : IPipelineStep
{
    private readonly ILlmClient _llm;
    private readonly LlmModelOptions _models;

    public ValidationStep(ILlmClient llm, IOptions<LlmModelOptions> models)
    {
        _llm = llm;
        _models = models.Value;
    }

    public int StepNumber => 7;
    public string StepName => "Validación automática";

    public async Task<JsonDocument> ExecuteAsync(JsonDocument input, CancellationToken ct = default)
    {
        var root = input.RootElement;
        var finalJson = root.TryGetProperty("final_json", out var fj) ? fj.GetRawText() : "{}";
        var notes = "";
        if (root.TryGetProperty("session", out var session) && session.TryGetProperty("notes", out var n))
            notes = n.GetString() ?? "";
        var instruments = root.TryGetProperty("instruments_applied", out var inst) ? inst.GetRawText() : "[]";
        var patient = root.TryGetProperty("patient", out var pat) ? pat.GetRawText() : "{}";
        var sessionMeta = "";
        if (root.TryGetProperty("session", out var sess))
        {
            var date = sess.TryGetProperty("date", out var d) ? d.GetString() : "";
            var number = sess.TryGetProperty("number", out var sn) ? sn.ToString() : "";
            var duration = sess.TryGetProperty("duration_minutes", out var dm) ? dm.ToString() : "";
            var mode = sess.TryGetProperty("input_mode", out var im) ? im.GetString() : "";
            sessionMeta = $"Fecha: {date}, Sesión N°: {number}, Duración: {duration} min, Modalidad: {mode}";
        }
        var objectives = root.TryGetProperty("objectives_worked", out var obj) ? obj.GetRawText() : "[]";
        var activeObjectives = root.TryGetProperty("active_objectives", out var ao) ? ao.GetRawText() : "[]";

        var systemPrompt = @"Eres un verificador de informes clínicos. Tu tarea es verificar la consistencia entre un informe generado y los datos fuente.

HAY DOS TIPOS DE FUENTES:
A) DATOS VERIFICADOS DEL SISTEMA: provienen de la base de datos (datos del paciente, metadatos de sesión, objetivos). Estos datos son CORRECTOS por definición. NO los marques como ""datos inventados"".
B) NOTAS DEL PROFESIONAL: texto libre ingresado por el profesional durante la sesión. El informe debe ser consistente con estas notas.

VERIFICACIONES:
1. ¿Hay datos en el informe que NO estén en ninguna de las fuentes (A o B)? (datos inventados). Los datos del paciente y metadatos de sesión provienen de fuente A y son válidos.
2. ¿Los puntajes mencionados en el informe coinciden con los ingresados en los instrumentos?
3. ¿Hay secciones vacías que deberían tener contenido basado en las notas disponibles?
4. ¿Las interpretaciones son consistentes con los datos disponibles?
5. ¿El informe refleja adecuadamente el contenido de las notas sin omitir información relevante?

REGLAS PARA validation_questions:
- NO preguntes por datos que ya están en DATOS VERIFICADOS DEL SISTEMA (iniciales, diagnóstico, fecha de ingreso, metadatos de sesión). Estos ya fueron confirmados.
- SÍ pregunta por datos clínicos que faltan en las notas del profesional (objetivos específicos, materiales, resultados observables, conducta del paciente).
- Las preguntas deben ser accionables y ayudar al profesional a completar el informe.

Responde SOLO en JSON válido.";

        var userMessage = $@"INFORME GENERADO:
{finalJson}

DATOS VERIFICADOS DEL SISTEMA - Datos del paciente:
{patient}

DATOS VERIFICADOS DEL SISTEMA - Metadatos de la sesión:
{sessionMeta}

DATOS VERIFICADOS DEL SISTEMA - Objetivos trabajados:
{objectives}

DATOS VERIFICADOS DEL SISTEMA - Objetivos activos del plan:
{activeObjectives}

DATOS FUENTE - Notas del profesional:
{notes}

DATOS FUENTE - Puntajes de instrumentos:
{instruments}

Responde con:
{{
  ""valid"": true,
  ""issues"": [],
  ""validation_questions"": []
}}";

        var response = await _llm.CompleteAsync(_models.LightModel, systemPrompt, userMessage, 2048, ct);
        var validation = JsonDocument.Parse(response);
        return MergeJson(input, "validation_result", validation);
    }

    public Task<JsonDocument?> FallbackAsync(JsonDocument input, Exception error, CancellationToken ct = default)
    {
        // Skip silently - don't block the user
        var fallback = JsonDocument.Parse(JsonSerializer.Serialize(new
        {
            valid = true,
            skipped = true,
            message = "La validación automática no está disponible. Revise el informe con atención adicional.",
            issues = Array.Empty<object>(),
            validation_questions = Array.Empty<object>()
        }));
        var merged = MergeJson(input, "validation_result", fallback);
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
