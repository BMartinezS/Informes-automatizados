using System.Text.Json;

namespace ReportAI.Core.DTOs;

public record InitializeBuilderDto(
    Guid PatientId,
    Guid TemplateId,
    string ReportType,
    Guid[] SessionIds
);

public record SectionGenerationRequest(
    string SectionKey
);

public record RegenerateSectionRequest(
    string SectionKey,
    string? Instruction
);

public record SectionGenerationResult(
    string SectionKey,
    string Title,
    string Content,
    bool HasTable,
    object? TableData,
    long DurationMs
);

public record BuilderContextDto(
    PatientSummary Patient,
    SessionSummary[] Sessions,
    ObjectiveSummary[] ActiveObjectives
);

public record PatientSummary(
    Guid Id,
    string? Code,
    string? Initials,
    string? DiagnosisPrimary,
    string? DiagnosisSecondary,
    string? IntakeDate,
    string? Status
);

public record SessionSummary(
    Guid Id,
    int SessionNumber,
    string Date,
    int? DurationMinutes,
    string InputMode,
    string? Notes,
    InstrumentSummary[] Instruments,
    ObjectiveProgressSummary[] Objectives,
    AttachmentSummary[] Attachments
);

public record InstrumentSummary(
    string Name,
    JsonDocument? Scores,
    string? Observations
);

public record ObjectiveProgressSummary(
    string Description,
    string AchievementLevel,
    string? Notes
);

public record ObjectiveSummary(
    Guid Id,
    string Description,
    string Type,
    string Status
);

public record SuggestedSessionDto(
    Guid Id,
    int SessionNumber,
    DateTime Date,
    int? DurationMinutes,
    string InputMode,
    bool HasInstruments
);

public record BuilderInitResult(
    Guid ReportId,
    string[] SectionKeys,
    string[] SectionTitles,
    bool[] SectionAiGenerated
);

public record FinalizeBuilderResult(
    bool Valid,
    string[] Issues,
    string? ExportedFileUrl
);
