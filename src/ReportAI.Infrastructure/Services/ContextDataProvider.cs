using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using ReportAI.Core.Interfaces;
using ReportAI.Infrastructure.Data;

namespace ReportAI.Infrastructure.Services;

public class ContextDataProvider : IContextDataProvider
{
    private readonly AppDbContext _db;
    private readonly IEncryptionService _encryption;

    public ContextDataProvider(AppDbContext db, IEncryptionService encryption)
    {
        _db = db;
        _encryption = encryption;
    }

    public async Task<JsonDocument> GetContextBundleAsync(Guid reportId, CancellationToken ct = default)
    {
        var report = await _db.Reports.IgnoreQueryFilters()
            .Include(r => r.Patient)
            .FirstOrDefaultAsync(r => r.Id == reportId && r.DeletedAt == null, ct)
            ?? throw new InvalidOperationException($"Report {reportId} not found");

        var template = await _db.Templates.IgnoreQueryFilters()
            .FirstOrDefaultAsync(t => t.Id == report.TemplateId, ct);

        // Get session data if linked
        object? sessionData = null;
        object[]? objectivesWorked = null;
        object[]? instrumentsApplied = null;

        if (report.SessionId.HasValue)
        {
            var session = await _db.Sessions.IgnoreQueryFilters()
                .FirstOrDefaultAsync(s => s.Id == report.SessionId.Value, ct);

            if (session != null)
            {
                var notes = session.RawNotes != null ? _encryption.Decrypt(session.RawNotes) : "";

                sessionData = new
                {
                    notes,
                    date = session.SessionDate.ToString("yyyy-MM-dd"),
                    number = session.SessionNumber,
                    duration_minutes = session.DurationMinutes,
                    input_mode = session.InputMode
                };

                // Get objectives worked in this session
                var sessionObjectives = await _db.SessionObjectives.IgnoreQueryFilters()
                    .Where(so => so.SessionId == session.Id)
                    .Include(so => so.Objective)
                    .ToListAsync(ct);

                objectivesWorked = sessionObjectives.Select(so => (object)new
                {
                    description = so.Objective?.Description ?? "",
                    level = so.AchievementLevel,
                    notes = so.Notes
                }).ToArray();

                // Get instruments applied in this session
                var sessionInstruments = await _db.SessionInstruments.IgnoreQueryFilters()
                    .Where(si => si.SessionId == session.Id)
                    .Include(si => si.Instrument)
                    .ToListAsync(ct);

                instrumentsApplied = sessionInstruments.Select(si => (object)new
                {
                    name = si.Instrument?.Name ?? "",
                    scores = si.Scores != null ? JsonSerializer.Deserialize<object>(si.Scores.RootElement.GetRawText()) : null,
                    schema = si.Instrument?.Schema != null ? JsonSerializer.Deserialize<object>(si.Instrument.Schema.RootElement.GetRawText()) : null
                }).ToArray();
            }
        }

        // Get patient data
        var patient = report.Patient;
        var patientData = new
        {
            initials = patient.Initials,
            diagnosis = patient.DiagnosisPrimary,
            status = patient.Status,
            intake_date = patient.IntakeDate?.ToString("yyyy-MM-dd")
        };

        // Get previous sessions (last 5)
        var previousSessions = await _db.Sessions.IgnoreQueryFilters()
            .Where(s => s.PatientId == report.PatientId && s.Id != report.SessionId)
            .OrderByDescending(s => s.SessionDate)
            .Take(5)
            .Select(s => new
            {
                date = s.SessionDate,
                number = s.SessionNumber,
                duration_minutes = s.DurationMinutes
            })
            .ToListAsync(ct);

        // Get active objectives from intervention plan
        var activeObjectives = await _db.Objectives.IgnoreQueryFilters()
            .Where(o => o.Plan!.PatientId == report.PatientId && o.Status == "active")
            .Select(o => new
            {
                description = o.Description,
                type = o.Type,
                status = o.Status
            })
            .ToListAsync(ct);

        // Get previous instrument results for the same instruments applied in this session
        var previousInstrumentResults = new List<object>();
        if (instrumentsApplied != null && report.SessionId.HasValue)
        {
            var currentSessionInstrumentIds = await _db.SessionInstruments.IgnoreQueryFilters()
                .Where(si => si.SessionId == report.SessionId.Value)
                .Select(si => si.InstrumentId)
                .Distinct()
                .ToListAsync(ct);

            foreach (var instrumentId in currentSessionInstrumentIds)
            {
                var previousResults = await _db.SessionInstruments.IgnoreQueryFilters()
                    .Where(si => si.PatientId == report.PatientId
                        && si.InstrumentId == instrumentId
                        && si.SessionId != report.SessionId.Value)
                    .Include(si => si.Session)
                    .Include(si => si.Instrument)
                    .OrderByDescending(si => si.Session.SessionDate)
                    .Take(5)
                    .Select(si => new
                    {
                        session_number = si.Session.SessionNumber,
                        session_date = si.Session.SessionDate.ToString("yyyy-MM-dd"),
                        instrument_name = si.Instrument.Name,
                        scores_json = si.Scores != null
                            ? si.Scores.RootElement.GetRawText()
                            : null
                    })
                    .ToListAsync(ct);

                previousInstrumentResults.AddRange(previousResults.Select(r => new
                {
                    r.session_number,
                    r.session_date,
                    r.instrument_name,
                    scores = r.scores_json != null
                        ? JsonSerializer.Deserialize<object>(r.scores_json)
                        : null
                }));
            }
        }

        // Get professional writing preferences
        var professional = await _db.Professionals.IgnoreQueryFilters()
            .FirstOrDefaultAsync(p => p.Id == report.ProfessionalId, ct);
        var writingPreferences = professional?.WritingPreferences != null
            ? JsonSerializer.Deserialize<object>(professional.WritingPreferences.RootElement.GetRawText())
            : null;

        // Get template sections
        var templateSections = template?.Sections != null
            ? JsonSerializer.Deserialize<object>(template.Sections.RootElement.GetRawText())
            : null;

        var bundle = new
        {
            reportId,
            session = sessionData,
            patient = patientData,
            objectives_worked = objectivesWorked ?? Array.Empty<object>(),
            instruments_applied = instrumentsApplied ?? Array.Empty<object>(),
            previous_sessions = previousSessions,
            previous_instrument_results = previousInstrumentResults,
            active_objectives = activeObjectives,
            template_sections = templateSections,
            writing_preferences = writingPreferences,
            report_type = report.ReportType
        };

        return JsonDocument.Parse(JsonSerializer.Serialize(bundle));
    }

    public async Task<JsonDocument> GetContextBundleForSessionsAsync(Guid reportId, Guid[] sessionIds, CancellationToken ct = default)
    {
        var report = await _db.Reports.IgnoreQueryFilters()
            .Include(r => r.Patient)
            .FirstOrDefaultAsync(r => r.Id == reportId && r.DeletedAt == null, ct)
            ?? throw new InvalidOperationException($"Report {reportId} not found");

        var template = await _db.Templates.IgnoreQueryFilters()
            .FirstOrDefaultAsync(t => t.Id == report.TemplateId, ct);

        // Get all selected sessions chronologically
        var sessions = await _db.Sessions.IgnoreQueryFilters()
            .Where(s => sessionIds.Contains(s.Id) && s.DeletedAt == null)
            .OrderBy(s => s.SessionDate)
            .ToListAsync(ct);

        var sessionsData = new List<object>();
        var allObjectivesWorked = new List<object>();
        var allInstrumentsApplied = new List<object>();

        foreach (var session in sessions)
        {
            var notes = session.RawNotes != null ? _encryption.Decrypt(session.RawNotes) : "";

            sessionsData.Add(new
            {
                id = session.Id,
                notes,
                date = session.SessionDate.ToString("yyyy-MM-dd"),
                number = session.SessionNumber,
                duration_minutes = session.DurationMinutes,
                input_mode = session.InputMode
            });

            var sessionObjectives = await _db.SessionObjectives.IgnoreQueryFilters()
                .Where(so => so.SessionId == session.Id)
                .Include(so => so.Objective)
                .ToListAsync(ct);

            allObjectivesWorked.AddRange(sessionObjectives.Select(so => (object)new
            {
                session_number = session.SessionNumber,
                description = so.Objective?.Description ?? "",
                level = so.AchievementLevel,
                notes = so.Notes
            }));

            var sessionInstruments = await _db.SessionInstruments.IgnoreQueryFilters()
                .Where(si => si.SessionId == session.Id)
                .Include(si => si.Instrument)
                .ToListAsync(ct);

            allInstrumentsApplied.AddRange(sessionInstruments.Select(si => (object)new
            {
                session_number = session.SessionNumber,
                session_date = session.SessionDate.ToString("yyyy-MM-dd"),
                name = si.Instrument?.Name ?? "",
                scores = si.Scores != null ? JsonSerializer.Deserialize<object>(si.Scores.RootElement.GetRawText()) : null,
                schema = si.Instrument?.Schema != null ? JsonSerializer.Deserialize<object>(si.Instrument.Schema.RootElement.GetRawText()) : null
            }));
        }

        var patient = report.Patient;
        var patientData = new
        {
            initials = patient.Initials,
            diagnosis = patient.DiagnosisPrimary,
            status = patient.Status,
            intake_date = patient.IntakeDate?.ToString("yyyy-MM-dd")
        };

        var activeObjectives = await _db.Objectives.IgnoreQueryFilters()
            .Where(o => o.Plan!.PatientId == report.PatientId && o.Status == "active")
            .Select(o => new
            {
                description = o.Description,
                type = o.Type,
                status = o.Status
            })
            .ToListAsync(ct);

        var professional = await _db.Professionals.IgnoreQueryFilters()
            .FirstOrDefaultAsync(p => p.Id == report.ProfessionalId, ct);
        var writingPreferences = professional?.WritingPreferences != null
            ? JsonSerializer.Deserialize<object>(professional.WritingPreferences.RootElement.GetRawText())
            : null;

        var templateSections = template?.Sections != null
            ? JsonSerializer.Deserialize<object>(template.Sections.RootElement.GetRawText())
            : null;

        var bundle = new
        {
            reportId,
            sessions = sessionsData,
            session = sessionsData.Count == 1 ? sessionsData[0] : null,
            patient = patientData,
            objectives_worked = allObjectivesWorked,
            instruments_applied = allInstrumentsApplied,
            active_objectives = activeObjectives,
            template_sections = templateSections,
            writing_preferences = writingPreferences,
            report_type = report.ReportType
        };

        return JsonDocument.Parse(JsonSerializer.Serialize(bundle));
    }
}
