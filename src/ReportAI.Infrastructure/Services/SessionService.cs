using Microsoft.EntityFrameworkCore;
using ReportAI.Core.DTOs;
using ReportAI.Core.Entities;
using ReportAI.Core.Exceptions;
using ReportAI.Core.Interfaces;
using ReportAI.Infrastructure.Data;

namespace ReportAI.Infrastructure.Services;

public class SessionService : ISessionService
{
    private readonly AppDbContext _db;
    private readonly ITenantContext _tenantContext;
    private readonly IEncryptionService _encryption;
    private readonly IAuditService _audit;

    public SessionService(AppDbContext db, ITenantContext tenantContext, IEncryptionService encryption, IAuditService audit)
    {
        _db = db;
        _tenantContext = tenantContext;
        _encryption = encryption;
        _audit = audit;
    }

    public async Task<PagedResponse<SessionListDto>> GetSessionsByPatientAsync(Guid patientId, int page = 1, int pageSize = 20)
    {
        var query = _db.Sessions.Where(s => s.PatientId == patientId);

        var total = await query.CountAsync();

        var sessions = await query
            .OrderByDescending(s => s.SessionDate)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(s => new SessionListDto(
                s.Id,
                s.SessionNumber,
                s.SessionDate,
                s.DurationMinutes,
                s.InputMode,
                s.CreatedAt
            ))
            .ToListAsync();

        return new PagedResponse<SessionListDto>(sessions, total, page, pageSize);
    }

    public async Task<SessionDetailDto> GetSessionByIdAsync(Guid id)
    {
        var session = await _db.Sessions
            .Include(s => s.SessionObjectives).ThenInclude(so => so.Objective)
            .Include(s => s.SessionInstruments).ThenInclude(si => si.Instrument)
            .FirstOrDefaultAsync(s => s.Id == id)
            ?? throw new NotFoundException("Session", id);

        await _audit.LogAsync("view", "session", session.Id);

        return MapToDetailDto(session);
    }

    public async Task<SessionDetailDto> CreateSessionAsync(CreateSessionDto dto)
    {
        // Calculate session number
        var lastSession = await _db.Sessions
            .Where(s => s.PatientId == dto.PatientId)
            .OrderByDescending(s => s.SessionNumber)
            .FirstOrDefaultAsync();

        var session = new Session
        {
            PatientId = dto.PatientId,
            ProfessionalId = _tenantContext.ProfessionalId,
            SessionNumber = (lastSession?.SessionNumber ?? 0) + 1,
            SessionDate = DateTime.SpecifyKind(dto.SessionDate, DateTimeKind.Utc),
            DurationMinutes = dto.DurationMinutes,
            InputMode = dto.InputMode ?? "text",
            RawNotes = dto.RawNotes != null ? _encryption.Encrypt(dto.RawNotes) : null,
        };

        _db.Sessions.Add(session);
        await _db.SaveChangesAsync();
        await _audit.LogAsync("create", "session", session.Id);

        return MapToDetailDto(session);
    }

    public async Task<SessionDetailDto> UpdateSessionAsync(Guid id, UpdateSessionDto dto)
    {
        var session = await _db.Sessions
            .Include(s => s.SessionObjectives).ThenInclude(so => so.Objective)
            .Include(s => s.SessionInstruments).ThenInclude(si => si.Instrument)
            .FirstOrDefaultAsync(s => s.Id == id)
            ?? throw new NotFoundException("Session", id);

        if (dto.SessionDate.HasValue) session.SessionDate = DateTime.SpecifyKind(dto.SessionDate.Value, DateTimeKind.Utc);
        if (dto.DurationMinutes.HasValue) session.DurationMinutes = dto.DurationMinutes;
        if (dto.RawNotes != null) session.RawNotes = _encryption.Encrypt(dto.RawNotes);

        await _db.SaveChangesAsync();
        await _audit.LogAsync("update", "session", session.Id);

        return MapToDetailDto(session);
    }

    public async Task DeleteSessionAsync(Guid id)
    {
        var session = await _db.Sessions.FindAsync(id)
            ?? throw new NotFoundException("Session", id);

        session.DeletedAt = DateTime.UtcNow;
        session.DeletedBy = _tenantContext.ProfessionalId;

        await _db.SaveChangesAsync();
        await _audit.LogAsync("delete", "session", session.Id);
    }

    public async Task<SessionObjectiveDto> UpsertSessionObjectiveAsync(Guid sessionId, UpsertSessionObjectiveDto dto)
    {
        var existing = await _db.SessionObjectives
            .Include(so => so.Objective)
            .FirstOrDefaultAsync(so => so.SessionId == sessionId && so.ObjectiveId == dto.ObjectiveId);

        if (existing != null)
        {
            existing.AchievementLevel = dto.AchievementLevel;
            existing.Notes = dto.Notes;
        }
        else
        {
            var objective = await _db.Objectives.FindAsync(dto.ObjectiveId)
                ?? throw new NotFoundException("Objective", dto.ObjectiveId);

            existing = new SessionObjective
            {
                SessionId = sessionId,
                ObjectiveId = dto.ObjectiveId,
                AchievementLevel = dto.AchievementLevel,
                Notes = dto.Notes,
            };
            existing.Objective = objective;
            _db.SessionObjectives.Add(existing);
        }

        await _db.SaveChangesAsync();

        return new SessionObjectiveDto(
            existing.Id,
            existing.ObjectiveId,
            existing.Objective.Description,
            existing.AchievementLevel,
            existing.Notes
        );
    }

    public async Task<SessionInstrumentDto> AddSessionInstrumentAsync(Guid sessionId, CreateSessionInstrumentDto dto)
    {
        var session = await _db.Sessions.FindAsync(sessionId)
            ?? throw new NotFoundException("Session", sessionId);

        var instrument = await _db.Instruments.FindAsync(dto.InstrumentId)
            ?? throw new NotFoundException("Instrument", dto.InstrumentId);

        var sessionInstrument = new SessionInstrument
        {
            SessionId = sessionId,
            PatientId = session.PatientId,
            InstrumentId = dto.InstrumentId,
            Scores = dto.Scores,
            Observations = dto.Observations,
        };

        _db.SessionInstruments.Add(sessionInstrument);
        await _db.SaveChangesAsync();

        return new SessionInstrumentDto(
            sessionInstrument.Id,
            sessionInstrument.InstrumentId,
            instrument.Name,
            sessionInstrument.Scores,
            sessionInstrument.Observations
        );
    }

    private SessionDetailDto MapToDetailDto(Session session)
    {
        return new SessionDetailDto(
            Id: session.Id,
            PatientId: session.PatientId,
            ProfessionalId: session.ProfessionalId,
            SessionNumber: session.SessionNumber,
            SessionDate: session.SessionDate,
            DurationMinutes: session.DurationMinutes,
            InputMode: session.InputMode,
            RawNotes: session.RawNotes != null ? _encryption.Decrypt(session.RawNotes) : null,
            TranscriptionReviewed: session.TranscriptionReviewed,
            Objectives: session.SessionObjectives.Select(so => new SessionObjectiveDto(
                so.Id, so.ObjectiveId, so.Objective?.Description ?? "", so.AchievementLevel, so.Notes
            )).ToList(),
            Instruments: session.SessionInstruments.Select(si => new SessionInstrumentDto(
                si.Id, si.InstrumentId, si.Instrument?.Name ?? "", si.Scores, si.Observations
            )).ToList(),
            CreatedAt: session.CreatedAt
        );
    }
}
