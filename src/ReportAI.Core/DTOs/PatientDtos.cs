namespace ReportAI.Core.DTOs;

public record PatientListDto(
    Guid Id,
    string Code,
    string? Initials,
    string? Name,
    string? DiagnosisPrimary,
    string Status,
    DateTime? IntakeDate,
    DateTime CreatedAt
);

public record PatientDetailDto(
    Guid Id,
    string Code,
    string? Initials,
    string? Name,
    string? Rut,
    DateTime? BirthDate,
    string? DiagnosisPrimary,
    string? DiagnosisSecondary,
    string? ReferralSource,
    DateTime? IntakeDate,
    string Status,
    DateTime? DischargedAt,
    string? DischargeReason,
    string? ContextNotes,
    DateTime CreatedAt
);

public record CreatePatientDto(
    string? Name,
    string? Rut,
    string? Initials,
    DateTime? BirthDate,
    string? DiagnosisPrimary,
    string? DiagnosisSecondary,
    string? ReferralSource,
    DateTime? IntakeDate,
    string? ContextNotes
);

public record UpdatePatientDto(
    string? Name,
    string? Rut,
    string? Initials,
    DateTime? BirthDate,
    string? DiagnosisPrimary,
    string? DiagnosisSecondary,
    string? ReferralSource,
    string? Status,
    string? DischargeReason,
    string? ContextNotes
);
