using System.Text.Json;

namespace ReportAI.Core.DTOs;

public record ReportListDto(
    Guid Id,
    Guid PatientId,
    string? PatientCode,
    string? PatientInitials,
    string ReportType,
    string Status,
    int Version,
    DateTime CreatedAt,
    DateTime UpdatedAt
);

public record ReportDetailDto(
    Guid Id,
    Guid PatientId,
    Guid ProfessionalId,
    Guid? SessionId,
    Guid TemplateId,
    string ReportType,
    int Version,
    string Status,
    string BuilderMode,
    JsonDocument? GeneratedContent,
    JsonDocument? FinalContent,
    string[] SectionsConfirmed,
    JsonDocument? ValidationAnswers,
    JsonDocument? GenerationMetadata,
    string? ExportedFileUrl,
    DateTime? ExportedAt,
    DateTime CreatedAt,
    DateTime UpdatedAt
);

public record CreateReportDto(
    Guid PatientId,
    Guid? SessionId,
    Guid TemplateId,
    string ReportType
);

public record UpdateSectionDto(
    string SectionKey,
    string Content
);

public record ConfirmSectionDto(
    string SectionKey
);

public record AdjustSectionDto(
    string SectionKey,
    string Instruction,
    string CurrentContent
);

public record TemplateListDto(
    Guid Id,
    string Name,
    string ReportType,
    string[] SpecialtyTags,
    int Version,
    bool IsCurrent,
    bool Active,
    bool IsSystemTemplate,
    Guid? ParentTemplateId,
    string? Description,
    int SectionCount = 0,
    string? ExamplePreview = null
);

public record TemplateDetailDto(
    Guid Id,
    string Name,
    string ReportType,
    string[] SpecialtyTags,
    int Version,
    bool IsCurrent,
    JsonDocument Sections,
    string? DocxTemplateUrl,
    bool Active,
    bool IsSystemTemplate,
    Guid? ParentTemplateId,
    string? Description,
    JsonDocument? AutoSelectRules,
    string? ExamplePreview
);

public record CreateTemplateDto(
    string Name,
    string ReportType,
    string[] SpecialtyTags,
    JsonDocument Sections,
    string? Description = null
);

public record UpdateTemplateDto(
    string? Name,
    string? ReportType,
    string[]? SpecialtyTags,
    JsonDocument? Sections,
    bool? Active,
    string? Description = null
);

public record TemplateInferenceResultDto(
    Guid TemplateId,
    string TemplateName,
    string ReportType,
    double Confidence,
    string Reason
);

public record InferTemplateRequestDto(
    Guid PatientId,
    Guid? SessionId = null
);
