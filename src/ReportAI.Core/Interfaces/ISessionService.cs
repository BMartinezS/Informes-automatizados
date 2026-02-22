using ReportAI.Core.DTOs;

namespace ReportAI.Core.Interfaces;

public interface ISessionService
{
    Task<PagedResponse<SessionListDto>> GetSessionsByPatientAsync(Guid patientId, int page = 1, int pageSize = 20);
    Task<SessionDetailDto> GetSessionByIdAsync(Guid id);
    Task<SessionDetailDto> CreateSessionAsync(CreateSessionDto dto);
    Task<SessionDetailDto> UpdateSessionAsync(Guid id, UpdateSessionDto dto);
    Task DeleteSessionAsync(Guid id);
    Task<SessionObjectiveDto> UpsertSessionObjectiveAsync(Guid sessionId, UpsertSessionObjectiveDto dto);
    Task<SessionInstrumentDto> AddSessionInstrumentAsync(Guid sessionId, CreateSessionInstrumentDto dto);
}

public interface IInstrumentService
{
    Task<IReadOnlyList<InstrumentListDto>> GetInstrumentsAsync(string? specialty = null);
    Task<InstrumentDetailDto> GetInstrumentByIdAsync(Guid id);
}
