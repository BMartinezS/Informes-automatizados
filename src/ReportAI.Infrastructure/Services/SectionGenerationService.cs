using System.Diagnostics;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using ReportAI.Core.Configuration;
using ReportAI.Core.DTOs;
using ReportAI.Core.Entities;
using ReportAI.Core.Exceptions;
using ReportAI.Core.Interfaces;
using ReportAI.Infrastructure.Data;

namespace ReportAI.Infrastructure.Services;

public class SectionGenerationService : ISectionGenerationService
{
    private readonly AppDbContext _db;
    private readonly ITenantContext _tenantContext;
    private readonly IContextDataProvider _contextProvider;
    private readonly ILlmClient _llm;
    private readonly LlmModelOptions _models;
    private readonly IGenerationNotifier _notifier;
    private readonly IAuditService _audit;
    private readonly IEncryptionService _encryption;
    private readonly ILogger<SectionGenerationService> _logger;

    public SectionGenerationService(
        AppDbContext db,
        ITenantContext tenantContext,
        IContextDataProvider contextProvider,
        ILlmClient llm,
        IOptions<LlmModelOptions> models,
        IGenerationNotifier notifier,
        IAuditService audit,
        IEncryptionService encryption,
        ILogger<SectionGenerationService> logger)
    {
        _db = db;
        _tenantContext = tenantContext;
        _contextProvider = contextProvider;
        _llm = llm;
        _models = models.Value;
        _notifier = notifier;
        _audit = audit;
        _encryption = encryption;
        _logger = logger;
    }

    public async Task<BuilderInitResult> InitializeBuilderAsync(InitializeBuilderDto dto, CancellationToken ct = default)
    {
        var template = await _db.Templates.FindAsync([dto.TemplateId], ct)
            ?? throw new NotFoundException("Template", dto.TemplateId);

        // Create the report
        var report = new Report
        {
            PatientId = dto.PatientId,
            ProfessionalId = _tenantContext.ProfessionalId,
            SessionId = dto.SessionIds.Length == 1 ? dto.SessionIds[0] : null,
            TemplateId = dto.TemplateId,
            ReportType = dto.ReportType,
            Status = "draft",
            BuilderMode = "interactive",
            CurrentSectionIndex = 0,
        };

        _db.Reports.Add(report);

        // Link sessions
        for (var i = 0; i < dto.SessionIds.Length; i++)
        {
            _db.ReportSessions.Add(new ReportSession
            {
                ReportId = report.Id,
                SessionId = dto.SessionIds[i],
                SortOrder = i,
            });
        }

        await _db.SaveChangesAsync(ct);
        await _audit.LogAsync("create", "report", report.Id, new { builderMode = "interactive", sessionCount = dto.SessionIds.Length });

        // Prepare context bundle (Steps 1+3) and store in builder_state
        var contextBundle = await _contextProvider.GetContextBundleForSessionsAsync(report.Id, dto.SessionIds, ct);
        report.BuilderState = contextBundle;
        await _db.SaveChangesAsync(ct);

        // Extract section keys/titles from template
        var (keys, titles, aiGenerated) = ExtractTemplateSections(template);

        return new BuilderInitResult(report.Id, keys, titles, aiGenerated);
    }

    public async Task<BuilderContextDto> GetBuilderContextAsync(Guid reportId, CancellationToken ct = default)
    {
        var report = await _db.Reports
            .Include(r => r.Patient)
            .Include(r => r.ReportSessions)
            .FirstOrDefaultAsync(r => r.Id == reportId, ct)
            ?? throw new NotFoundException("Report", reportId);

        var patient = report.Patient;
        var patientSummary = new PatientSummary(
            patient.Id,
            patient.Code,
            patient.Initials,
            patient.DiagnosisPrimary,
            patient.DiagnosisSecondary,
            patient.IntakeDate?.ToString("yyyy-MM-dd"),
            patient.Status
        );

        // Get session summaries
        var sessionIds = report.ReportSessions.OrderBy(rs => rs.SortOrder).Select(rs => rs.SessionId).ToArray();
        var sessions = await _db.Sessions.IgnoreQueryFilters()
            .Where(s => sessionIds.Contains(s.Id) && s.DeletedAt == null)
            .OrderBy(s => s.SessionDate)
            .ToListAsync(ct);

        var sessionSummaries = new List<SessionSummary>();
        foreach (var session in sessions)
        {
            var notes = session.RawNotes != null ? _encryption.Decrypt(session.RawNotes) : null;

            var instruments = await _db.SessionInstruments.IgnoreQueryFilters()
                .Where(si => si.SessionId == session.Id)
                .Include(si => si.Instrument)
                .Select(si => new InstrumentSummary(
                    si.Instrument!.Name,
                    si.Scores,
                    si.Observations
                ))
                .ToListAsync(ct);

            var objectives = await _db.SessionObjectives.IgnoreQueryFilters()
                .Where(so => so.SessionId == session.Id)
                .Include(so => so.Objective)
                .Select(so => new ObjectiveProgressSummary(
                    so.Objective!.Description,
                    so.AchievementLevel,
                    so.Notes
                ))
                .ToListAsync(ct);

            var attachments = await _db.SessionAttachments
                .Where(a => a.SessionId == session.Id)
                .Select(a => new AttachmentSummary(
                    a.Id, a.FileName, a.FileType, a.MimeType, a.FileSizeBytes, a.Description, null, a.CreatedAt
                ))
                .ToListAsync(ct);

            sessionSummaries.Add(new SessionSummary(
                session.Id,
                session.SessionNumber,
                session.SessionDate.ToString("yyyy-MM-dd"),
                session.DurationMinutes,
                session.InputMode,
                notes,
                instruments.ToArray(),
                objectives.ToArray(),
                attachments.ToArray()
            ));
        }

        // Get active objectives
        var activeObjectives = await _db.Objectives.IgnoreQueryFilters()
            .Where(o => o.Plan!.PatientId == report.PatientId && o.Status == "active" && o.DeletedAt == null)
            .Select(o => new ObjectiveSummary(o.Id, o.Description, o.Type, o.Status))
            .ToListAsync(ct);

        return new BuilderContextDto(patientSummary, sessionSummaries.ToArray(), activeObjectives.ToArray());
    }

    public async Task<SectionGenerationResult> GenerateSectionAsync(Guid reportId, string sectionKey, CancellationToken ct = default)
    {
        var report = await _db.Reports
            .Include(r => r.Template)
            .FirstOrDefaultAsync(r => r.Id == reportId, ct)
            ?? throw new NotFoundException("Report", reportId);

        var sw = Stopwatch.StartNew();
        await _notifier.SectionGenerationStarted(reportId, sectionKey, sectionKey);

        try
        {
            var contextJson = report.BuilderState?.RootElement.GetRawText() ?? "{}";

            // Get already confirmed sections for coherence context
            var confirmedContent = GetConfirmedSectionsContext(report);

            // Get section config from template
            var sectionConfig = GetSectionConfig(report.Template, sectionKey);
            var sectionTitle = sectionConfig.Title;
            var isAiGenerated = sectionConfig.AiGenerated;

            if (!isAiGenerated)
            {
                sw.Stop();
                var emptyResult = new SectionGenerationResult(sectionKey, sectionTitle, "", false, null, sw.ElapsedMilliseconds);
                await _notifier.SectionGenerationCompleted(reportId, sectionKey, sectionTitle, sw.ElapsedMilliseconds);
                return emptyResult;
            }

            // Generate section content using LLM
            var content = await GenerateSectionContentAsync(sectionKey, sectionTitle, contextJson, confirmedContent, ct);

            // Check for table data
            var hasTable = false;
            object? tableData = null;
            if (sectionConfig.HasTable && report.BuilderState != null)
            {
                var tableResult = ExtractTableData(report.BuilderState, sectionKey);
                hasTable = tableResult.HasTable;
                tableData = tableResult.Data;
            }

            // Update report generated content
            await UpdateGeneratedSection(report, sectionKey, content);

            sw.Stop();
            await _notifier.SectionGenerationCompleted(reportId, sectionKey, sectionTitle, sw.ElapsedMilliseconds);

            return new SectionGenerationResult(sectionKey, sectionTitle, content, hasTable, tableData, sw.ElapsedMilliseconds);
        }
        catch (Exception ex)
        {
            sw.Stop();
            _logger.LogError(ex, "Failed to generate section {SectionKey} for report {ReportId}", sectionKey, reportId);
            await _notifier.SectionGenerationFailed(reportId, sectionKey, "Error al generar la sección. Intente nuevamente.");
            throw;
        }
    }

    public async Task<SectionGenerationResult> RegenerateSectionAsync(Guid reportId, string sectionKey, string? instruction, CancellationToken ct = default)
    {
        var report = await _db.Reports
            .Include(r => r.Template)
            .FirstOrDefaultAsync(r => r.Id == reportId, ct)
            ?? throw new NotFoundException("Report", reportId);

        var sw = Stopwatch.StartNew();
        await _notifier.SectionGenerationStarted(reportId, sectionKey, sectionKey);

        try
        {
            var contextJson = report.BuilderState?.RootElement.GetRawText() ?? "{}";
            var confirmedContent = GetConfirmedSectionsContext(report);
            var sectionConfig = GetSectionConfig(report.Template, sectionKey);
            var sectionTitle = sectionConfig.Title;

            // Get current content for re-generation
            var currentContent = GetCurrentSectionContent(report, sectionKey);

            string content;
            if (!string.IsNullOrWhiteSpace(instruction))
            {
                content = await AdjustSectionContentAsync(sectionKey, sectionTitle, currentContent, instruction, contextJson, ct);
            }
            else
            {
                content = await GenerateSectionContentAsync(sectionKey, sectionTitle, contextJson, confirmedContent, ct);
            }

            var hasTable = false;
            object? tableData = null;
            if (sectionConfig.HasTable && report.BuilderState != null)
            {
                var tableResult = ExtractTableData(report.BuilderState, sectionKey);
                hasTable = tableResult.HasTable;
                tableData = tableResult.Data;
            }

            await UpdateGeneratedSection(report, sectionKey, content);

            sw.Stop();
            await _notifier.SectionGenerationCompleted(reportId, sectionKey, sectionTitle, sw.ElapsedMilliseconds);
            await _audit.LogAsync("regenerate_section", "report", reportId, new { sectionKey, hasInstruction = !string.IsNullOrWhiteSpace(instruction) });

            return new SectionGenerationResult(sectionKey, sectionTitle, content, hasTable, tableData, sw.ElapsedMilliseconds);
        }
        catch (Exception ex)
        {
            sw.Stop();
            _logger.LogError(ex, "Failed to regenerate section {SectionKey} for report {ReportId}", sectionKey, reportId);
            await _notifier.SectionGenerationFailed(reportId, sectionKey, "Error al regenerar la sección. Intente nuevamente.");
            throw;
        }
    }

    public async Task<FinalizeBuilderResult> FinalizeReportAsync(Guid reportId, CancellationToken ct = default)
    {
        var report = await _db.Reports
            .Include(r => r.Template)
            .FirstOrDefaultAsync(r => r.Id == reportId, ct)
            ?? throw new NotFoundException("Report", reportId);

        // Run validation (Step 7 equivalent)
        var issues = new List<string>();
        var content = report.FinalContent ?? report.GeneratedContent;
        if (content != null)
        {
            var contentDict = JsonSerializer.Deserialize<Dictionary<string, string>>(content.RootElement.GetRawText())
                ?? new Dictionary<string, string>();

            var (keys, titles, _) = ExtractTemplateSections(report.Template);
            for (var i = 0; i < keys.Length; i++)
            {
                if (!contentDict.ContainsKey(keys[i]) || string.IsNullOrWhiteSpace(contentDict.GetValueOrDefault(keys[i])))
                {
                    issues.Add($"La sección '{titles[i]}' está vacía.");
                }
            }

            // Check for unconfirmed sections
            var unconfirmed = keys.Except(report.SectionsConfirmed).ToArray();
            if (unconfirmed.Length > 0)
            {
                issues.Add($"{unconfirmed.Length} sección(es) sin confirmar.");
            }
        }
        else
        {
            issues.Add("No hay contenido generado.");
        }

        var isValid = issues.Count == 0;

        // Update report status
        report.Status = isValid ? "confirmed" : "review";
        report.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);

        await _audit.LogAsync("finalize", "report", reportId, new { valid = isValid, issueCount = issues.Count });

        return new FinalizeBuilderResult(isValid, issues.ToArray(), report.ExportedFileUrl);
    }

    public async Task<IReadOnlyList<SuggestedSessionDto>> SuggestSessionsAsync(Guid patientId, string? reportType, CancellationToken ct = default)
    {
        var query = _db.Sessions
            .Where(s => s.PatientId == patientId)
            .OrderByDescending(s => s.SessionDate);

        var sessions = reportType switch
        {
            "evaluation" => await query.Take(1).ToListAsync(ct),
            "compilation" => await query.Take(10).ToListAsync(ct),
            _ => await query.Take(1).ToListAsync(ct), // session type
        };

        var result = new List<SuggestedSessionDto>();
        foreach (var s in sessions)
        {
            var hasInstruments = await _db.SessionInstruments.IgnoreQueryFilters()
                .AnyAsync(si => si.SessionId == s.Id, ct);

            result.Add(new SuggestedSessionDto(
                s.Id,
                s.SessionNumber,
                s.SessionDate,
                s.DurationMinutes,
                s.InputMode,
                hasInstruments
            ));
        }

        return result;
    }

    // --- Private helpers ---

    private async Task<string> GenerateSectionContentAsync(
        string sectionKey, string sectionTitle, string contextJson,
        string confirmedSectionsContext, CancellationToken ct)
    {
        var systemPrompt = @"Eres un redactor profesional de informes clínicos de neurorrehabilitación.

Tu rol es generar el contenido de UNA sección específica de un informe clínico.

REGLAS ESTRICTAS:
1. Basa tu contenido SOLO en los datos proporcionados
2. Cuando hagas una inferencia, márcala con [INFERIDO]
3. NO inventes puntajes, datos ni observaciones
4. Si los datos son insuficientes, escribe ""Datos insuficientes. Complete manualmente.""
5. Mantén coherencia con las secciones ya confirmadas
6. Usa terminología clínica apropiada para neurorrehabilitación
7. Responde SOLO con el texto de la sección, sin encabezados ni JSON";

        var userMessage = $@"SECCIÓN A GENERAR: {sectionTitle} (key: {sectionKey})

CONTEXTO CLÍNICO:
{contextJson}

SECCIONES YA CONFIRMADAS (para coherencia):
{confirmedSectionsContext}

Genera el contenido para la sección ""{sectionTitle}"". Responde SOLO con el texto de la sección:";

        return await _llm.CompleteAsync(_models.StrongModel, systemPrompt, userMessage, 4096, ct);
    }

    private async Task<string> AdjustSectionContentAsync(
        string sectionKey, string sectionTitle, string currentContent,
        string instruction, string contextJson, CancellationToken ct)
    {
        var systemPrompt = @"Eres un asistente de redacción clínica. El usuario te proporcionará una sección de un informe
profesional y una instrucción de ajuste. Debes devolver SOLO el texto ajustado de la sección,
sin explicaciones ni encabezados adicionales. Mantén el mismo estilo profesional y formato.
Si la instrucción requiere datos no presentes en el contexto, indica [INFERIDO].";

        var userMessage = $@"SECCIÓN: {sectionTitle} (key: {sectionKey})

CONTENIDO ACTUAL:
{currentContent}

CONTEXTO CLÍNICO:
{contextJson}

INSTRUCCIÓN DE AJUSTE:
{instruction}

Devuelve la sección ajustada:";

        return await _llm.CompleteAsync(_models.StrongModel, systemPrompt, userMessage, 4096, ct);
    }

    private string GetConfirmedSectionsContext(Report report)
    {
        if (report.SectionsConfirmed.Length == 0) return "Ninguna sección confirmada aún.";

        var content = report.FinalContent ?? report.GeneratedContent;
        if (content == null) return "Ninguna sección confirmada aún.";

        var contentDict = JsonSerializer.Deserialize<Dictionary<string, string>>(content.RootElement.GetRawText())
            ?? new Dictionary<string, string>();

        var parts = new List<string>();
        foreach (var key in report.SectionsConfirmed)
        {
            if (contentDict.TryGetValue(key, out var sectionContent))
            {
                parts.Add($"[{key}]: {sectionContent}");
            }
        }

        return parts.Count > 0 ? string.Join("\n\n", parts) : "Ninguna sección confirmada aún.";
    }

    private string GetCurrentSectionContent(Report report, string sectionKey)
    {
        var content = report.FinalContent ?? report.GeneratedContent;
        if (content == null) return "";

        var contentDict = JsonSerializer.Deserialize<Dictionary<string, string>>(content.RootElement.GetRawText())
            ?? new Dictionary<string, string>();

        return contentDict.GetValueOrDefault(sectionKey, "");
    }

    private async Task UpdateGeneratedSection(Report report, string sectionKey, string content)
    {
        var existingContent = report.GeneratedContent;
        var contentDict = existingContent != null
            ? JsonSerializer.Deserialize<Dictionary<string, object>>(existingContent.RootElement.GetRawText()) ?? new Dictionary<string, object>()
            : new Dictionary<string, object>();

        contentDict[sectionKey] = content;
        report.GeneratedContent = JsonDocument.Parse(JsonSerializer.Serialize(contentDict));
        report.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
    }

    private static (string[] Keys, string[] Titles, bool[] AiGenerated) ExtractTemplateSections(Template template)
    {
        var keys = new List<string>();
        var titles = new List<string>();
        var aiGenerated = new List<bool>();

        if (template.Sections.RootElement.TryGetProperty("sections", out var sections))
        {
            foreach (var section in sections.EnumerateArray())
            {
                var key = section.TryGetProperty("key", out var k) ? k.GetString() ?? "" : "";
                var title = section.TryGetProperty("title", out var t) ? t.GetString() ?? key : key;
                var ai = !section.TryGetProperty("ai_generated", out var ag) || ag.GetBoolean();

                if (!string.IsNullOrEmpty(key))
                {
                    keys.Add(key);
                    titles.Add(title);
                    aiGenerated.Add(ai);
                }
            }
        }

        return (keys.ToArray(), titles.ToArray(), aiGenerated.ToArray());
    }

    private static (string Title, bool AiGenerated, bool HasTable) GetSectionConfig(Template template, string sectionKey)
    {
        if (template.Sections.RootElement.TryGetProperty("sections", out var sections))
        {
            foreach (var section in sections.EnumerateArray())
            {
                var key = section.TryGetProperty("key", out var k) ? k.GetString() : "";
                if (key == sectionKey)
                {
                    var title = section.TryGetProperty("title", out var t) ? t.GetString() ?? key : key;
                    var ai = !section.TryGetProperty("ai_generated", out var ag) || ag.GetBoolean();
                    var hasTable = section.TryGetProperty("has_table", out var ht) && ht.GetBoolean();
                    return (title, ai, hasTable);
                }
            }
        }

        return (sectionKey, true, false);
    }

    private static (bool HasTable, object? Data) ExtractTableData(JsonDocument builderState, string sectionKey)
    {
        if (builderState.RootElement.TryGetProperty("instruments_applied", out var instruments))
        {
            var instrumentsList = new List<object>();
            foreach (var inst in instruments.EnumerateArray())
            {
                instrumentsList.Add(JsonSerializer.Deserialize<object>(inst.GetRawText())!);
            }

            if (instrumentsList.Count > 0)
            {
                return (true, instrumentsList);
            }
        }

        return (false, null);
    }
}
