using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using ReportAI.Core.Interfaces;
using ReportAI.Infrastructure.Data;

namespace ReportAI.Infrastructure.Services;

public class VectorizationService : IVectorizationService
{
    private readonly AppDbContext _db;
    private readonly IEmbeddingService _embedding;
    private readonly IEncryptionService _encryption;
    private readonly ITenantContext _tenantContext;
    private readonly ILogger<VectorizationService> _logger;

    public VectorizationService(
        AppDbContext db,
        IEmbeddingService embedding,
        IEncryptionService encryption,
        ITenantContext tenantContext,
        ILogger<VectorizationService> logger)
    {
        _db = db;
        _embedding = embedding;
        _encryption = encryption;
        _tenantContext = tenantContext;
        _logger = logger;
    }

    public async Task VectorizeSessionNotesAsync(Guid sessionId, CancellationToken ct = default)
    {
        var session = await _db.Sessions.IgnoreQueryFilters()
            .FirstOrDefaultAsync(s => s.Id == sessionId && s.DeletedAt == null, ct);

        if (session?.RawNotes == null) return;

        try
        {
            var notes = _encryption.Decrypt(session.RawNotes);
            if (string.IsNullOrWhiteSpace(notes)) return;

            var metadata = new Dictionary<string, object>
            {
                ["session_number"] = session.SessionNumber,
                ["session_date"] = session.SessionDate.ToString("yyyy-MM-dd"),
            };

            await _embedding.GenerateEmbeddingAsync(
                session.TenantId, "session_notes", sessionId, session.PatientId,
                session.ProfessionalId, notes, metadata, ct);

            _logger.LogInformation("Vectorized session notes for session {SessionId}", sessionId);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to vectorize session notes for {SessionId}", sessionId);
        }
    }

    public async Task VectorizeInstrumentResultAsync(Guid sessionInstrumentId, CancellationToken ct = default)
    {
        var si = await _db.SessionInstruments.IgnoreQueryFilters()
            .Include(x => x.Instrument)
            .Include(x => x.Session)
            .FirstOrDefaultAsync(x => x.Id == sessionInstrumentId, ct);

        if (si?.Instrument == null || si.Session == null) return;

        try
        {
            var scoresText = si.Scores != null
                ? string.Join(", ", si.Scores.RootElement.EnumerateObject().Select(p => $"{p.Name}: {p.Value}"))
                : "";

            var contentText = $"Instrumento: {si.Instrument.Name}. Resultados: {scoresText}. Observaciones: {si.Observations ?? "ninguna"}.";

            var metadata = new Dictionary<string, object>
            {
                ["instrument_name"] = si.Instrument.Name,
                ["session_date"] = si.Session.SessionDate.ToString("yyyy-MM-dd"),
            };

            await _embedding.GenerateEmbeddingAsync(
                si.Session.TenantId, "instrument_result", sessionInstrumentId,
                si.Session.PatientId, si.Session.ProfessionalId, contentText, metadata, ct);

            _logger.LogInformation("Vectorized instrument result {Id}", sessionInstrumentId);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to vectorize instrument result {Id}", sessionInstrumentId);
        }
    }

    public async Task VectorizeObjectiveAsync(Guid objectiveId, CancellationToken ct = default)
    {
        var objective = await _db.Objectives.IgnoreQueryFilters()
            .Include(o => o.Plan)
            .FirstOrDefaultAsync(o => o.Id == objectiveId && o.DeletedAt == null, ct);

        if (objective?.Plan == null) return;

        try
        {
            var contentText = $"Objetivo ({objective.Type}): {objective.Description}. Estado: {objective.Status}.";

            var metadata = new Dictionary<string, object>
            {
                ["type"] = objective.Type,
                ["status"] = objective.Status,
            };

            await _embedding.GenerateEmbeddingAsync(
                objective.TenantId, "objective", objectiveId, objective.Plan.PatientId,
                null, contentText, metadata, ct);

            _logger.LogInformation("Vectorized objective {Id}", objectiveId);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to vectorize objective {Id}", objectiveId);
        }
    }

    public async Task VectorizeReportSectionsAsync(Guid reportId, CancellationToken ct = default)
    {
        var report = await _db.Reports
            .FirstOrDefaultAsync(r => r.Id == reportId, ct);

        if (report == null) return;

        try
        {
            var content = report.FinalContent ?? report.GeneratedContent;
            if (content == null) return;

            var contentDict = JsonSerializer.Deserialize<Dictionary<string, string>>(content.RootElement.GetRawText())
                ?? new Dictionary<string, string>();

            foreach (var (sectionKey, sectionContent) in contentDict)
            {
                if (string.IsNullOrWhiteSpace(sectionContent)) continue;

                var metadata = new Dictionary<string, object>
                {
                    ["section_key"] = sectionKey,
                    ["report_type"] = report.ReportType,
                };

                await _embedding.GenerateEmbeddingAsync(
                    report.TenantId, "report_section", reportId, report.PatientId,
                    report.ProfessionalId, sectionContent, metadata, ct);
            }

            _logger.LogInformation("Vectorized report sections for report {ReportId}", reportId);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to vectorize report sections for {ReportId}", reportId);
        }
    }
}
