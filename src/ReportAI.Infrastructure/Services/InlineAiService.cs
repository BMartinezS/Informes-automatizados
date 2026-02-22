using System.Diagnostics;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using ReportAI.Core.Configuration;
using ReportAI.Core.DTOs;
using ReportAI.Core.Exceptions;
using ReportAI.Core.Interfaces;
using ReportAI.Infrastructure.Data;

namespace ReportAI.Infrastructure.Services;

public class InlineAiService : IInlineAiService
{
    private readonly AppDbContext _db;
    private readonly ILlmClient _llm;
    private readonly IEmbeddingService _embedding;
    private readonly ITenantContext _tenantContext;
    private readonly LlmModelOptions _models;
    private readonly ILogger<InlineAiService> _logger;

    public InlineAiService(
        AppDbContext db,
        ILlmClient llm,
        IEmbeddingService embedding,
        ITenantContext tenantContext,
        IOptions<LlmModelOptions> models,
        ILogger<InlineAiService> logger)
    {
        _db = db;
        _llm = llm;
        _embedding = embedding;
        _tenantContext = tenantContext;
        _models = models.Value;
        _logger = logger;
    }

    public async Task<InlineAiResponse> ProcessInlineAsync(Guid reportId, InlineAiRequest request, CancellationToken ct = default)
    {
        var report = await _db.Reports.FindAsync([reportId], ct)
            ?? throw new NotFoundException("Report", reportId);

        var sw = Stopwatch.StartNew();

        var contextJson = report.BuilderState?.RootElement.GetRawText() ?? "{}";

        // Enrich with RAG: query embeddings for related context
        var ragContext = await GetRagContextAsync(report.PatientId, request.SelectedText, ct);

        var (systemPrompt, model) = GetActionPromptAndModel(request.Action);
        var userMessage = BuildInlineUserMessage(request, contextJson, ragContext);

        var result = await _llm.CompleteAsync(model, systemPrompt, userMessage, 2048, ct);

        sw.Stop();
        return new InlineAiResponse(result.Trim(), sw.ElapsedMilliseconds);
    }

    public async Task<InlineAiResponse> GenerateParagraphAsync(Guid reportId, GenerateParagraphRequest request, CancellationToken ct = default)
    {
        var report = await _db.Reports.FindAsync([reportId], ct)
            ?? throw new NotFoundException("Report", reportId);

        var sw = Stopwatch.StartNew();

        var contextJson = report.BuilderState?.RootElement.GetRawText() ?? "{}";

        var systemPrompt = @"Eres un redactor profesional de informes clínicos de neurorrehabilitación.
Genera un párrafo profesional basado en la instrucción del usuario.

REGLAS:
1. Basa tu contenido SOLO en los datos proporcionados en el contexto
2. Cuando hagas una inferencia, márcala con [INFERIDO]
3. NO inventes puntajes, datos ni observaciones
4. Si los datos son insuficientes, escríbelo explícitamente
5. Usa terminología clínica apropiada
6. Responde SOLO con el párrafo generado, sin encabezados ni explicaciones";

        var userMessage = $@"INSTRUCCIÓN: {request.Instruction}

CONTEXTO CLÍNICO DEL PACIENTE:
{contextJson}

{(request.ContextHint != null ? $"CONTEXTO ADICIONAL: {request.ContextHint}\n" : "")}
Genera el párrafo:";

        var result = await _llm.CompleteAsync(_models.StrongModel, systemPrompt, userMessage, 2048, ct);

        sw.Stop();
        return new InlineAiResponse(result.Trim(), sw.ElapsedMilliseconds);
    }

    public async Task<AutocompleteResponse> AutocompleteAsync(Guid reportId, AutocompleteRequest request, CancellationToken ct = default)
    {
        var report = await _db.Reports.FindAsync([reportId], ct)
            ?? throw new NotFoundException("Report", reportId);

        var sw = Stopwatch.StartNew();

        var contextJson = report.BuilderState?.RootElement.GetRawText() ?? "{}";

        // Get RAG context for the text before cursor
        var ragContext = await GetRagContextAsync(report.PatientId, request.TextBefore.Length > 200 ? request.TextBefore[^200..] : request.TextBefore, ct);

        var systemPrompt = @"Eres un asistente de autocompletado para informes clínicos.
Completa la oración o idea que el profesional está escribiendo.

REGLAS:
1. Genera MÁXIMO 1-2 oraciones cortas
2. Mantén el mismo estilo y tono del texto existente
3. Si hay datos del paciente relevantes, úsalos
4. Responde SOLO con la continuación del texto, sin explicaciones";

        var textBefore = request.TextBefore.Length > 500 ? request.TextBefore[^500..] : request.TextBefore;
        var userMessage = $@"TEXTO ACTUAL:
{textBefore}

CONTEXTO CLÍNICO:
{contextJson}

{(ragContext != null ? $"DATOS RELACIONADOS:\n{ragContext}\n" : "")}
Continúa el texto:";

        var result = await _llm.CompleteAsync(_models.LightModel, systemPrompt, userMessage, 100, ct);

        sw.Stop();
        return new AutocompleteResponse(result.Trim(), sw.ElapsedMilliseconds);
    }

    private (string SystemPrompt, string Model) GetActionPromptAndModel(string action)
    {
        return action.ToLowerInvariant() switch
        {
            "expand" => (
                @"Eres un asistente de redacción clínica. Expande el texto seleccionado añadiendo más detalle,
contexto y elaboración profesional. Mantén el mismo tono y estilo. Basa las expansiones en el contexto
clínico proporcionado. Responde SOLO con el texto expandido.",
                _models.LightModel),

            "summarize" => (
                @"Eres un asistente de redacción clínica. Resume el texto seleccionado de forma concisa,
manteniendo los puntos clave y la terminología clínica. Responde SOLO con el resumen.",
                _models.LightModel),

            "reformulate" => (
                @"Eres un asistente de redacción clínica. Reformula el texto seleccionado usando diferentes
palabras y estructura, manteniendo el mismo significado y nivel de formalidad profesional.
Responde SOLO con el texto reformulado.",
                _models.LightModel),

            "clinify" => (
                @"Eres un especialista en redacción clínica de neurorrehabilitación. Transforma el texto
seleccionado a un registro formal clínico profesional. Usa terminología técnica apropiada,
estructura las observaciones de forma sistemática y asegura que el tono sea adecuado para un
informe clínico oficial. Responde SOLO con el texto clinificado.",
                _models.StrongModel),

            _ => throw new DomainException($"Acción de IA no reconocida: {action}")
        };
    }

    private static string BuildInlineUserMessage(InlineAiRequest request, string contextJson, string? ragContext = null)
    {
        var parts = new List<string>
        {
            $"TEXTO SELECCIONADO:\n{request.SelectedText}"
        };

        if (!string.IsNullOrWhiteSpace(request.SurroundingContext))
        {
            parts.Add($"CONTEXTO CIRCUNDANTE:\n{request.SurroundingContext}");
        }

        if (!string.IsNullOrWhiteSpace(ragContext))
        {
            parts.Add($"DATOS RELACIONADOS DEL PACIENTE (RAG):\n{ragContext}");
        }

        parts.Add($"CONTEXTO CLÍNICO DEL PACIENTE:\n{contextJson}");
        parts.Add("Procesa el texto según la instrucción del sistema:");

        return string.Join("\n\n", parts);
    }

    private async Task<string?> GetRagContextAsync(Guid patientId, string queryText, CancellationToken ct)
    {
        try
        {
            var tenantId = _tenantContext.TenantId;
            var results = new List<EmbeddingSearchResult>();

            foreach (var sourceType in new[] { "session_notes", "instrument_result", "objective" })
            {
                var partial = await _embedding.SearchAsync(tenantId, patientId, sourceType, queryText, 1, ct);
                results.AddRange(partial);
            }

            if (results.Count == 0) return null;

            var topResults = results
                .OrderByDescending(r => r.Similarity ?? 0)
                .Take(3)
                .Select(r => $"[{r.SourceType}] {r.ContentText}")
                .ToArray();

            return string.Join("\n\n", topResults);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to get RAG context for inline AI");
            return null;
        }
    }
}
