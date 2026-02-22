using System.Text.Json;

namespace ReportAI.Core.DTOs;

public record SessionListDto(
    Guid Id,
    int SessionNumber,
    DateTime SessionDate,
    int? DurationMinutes,
    string InputMode,
    DateTime CreatedAt
);

public record SessionDetailDto(
    Guid Id,
    Guid PatientId,
    Guid ProfessionalId,
    int SessionNumber,
    DateTime SessionDate,
    int? DurationMinutes,
    string InputMode,
    string? RawNotes,
    bool TranscriptionReviewed,
    IReadOnlyList<SessionObjectiveDto> Objectives,
    IReadOnlyList<SessionInstrumentDto> Instruments,
    DateTime CreatedAt
);

public record CreateSessionDto(
    Guid PatientId,
    DateTime SessionDate,
    int? DurationMinutes,
    string? InputMode,
    string? RawNotes
);

public record UpdateSessionDto(
    DateTime? SessionDate,
    int? DurationMinutes,
    string? RawNotes
);

public record SessionObjectiveDto(
    Guid Id,
    Guid ObjectiveId,
    string ObjectiveDescription,
    string AchievementLevel,
    string? Notes
);

public record UpsertSessionObjectiveDto(
    Guid ObjectiveId,
    string AchievementLevel,
    string? Notes
);

public record SessionInstrumentDto(
    Guid Id,
    Guid InstrumentId,
    string InstrumentName,
    JsonDocument Scores,
    string? Observations
);

public record CreateSessionInstrumentDto(
    Guid InstrumentId,
    JsonDocument Scores,
    string? Observations
);

public record InstrumentListDto(
    Guid Id,
    string Name,
    string Category,
    string[] SpecialtyTags,
    string? Description,
    bool Active
);

public record InstrumentDetailDto(
    Guid Id,
    string Name,
    string Category,
    string[] SpecialtyTags,
    string? Description,
    JsonDocument Schema,
    JsonDocument? NormativeData,
    bool Active
);
