namespace ReportAI.Core.Entities;

public class Patient : SoftDeletableEntity
{
    public string Code { get; set; } = string.Empty;
    public string? Initials { get; set; }
    public byte[]? EncryptedName { get; set; }
    public byte[]? EncryptedRut { get; set; }
    public string[]? EncryptedNameTokens { get; set; }
    public DateTime? BirthDate { get; set; }
    public string? DiagnosisPrimary { get; set; }
    public string? DiagnosisSecondary { get; set; }
    public string? ReferralSource { get; set; }
    public DateTime? IntakeDate { get; set; }
    public string Status { get; set; } = "active";
    public DateTime? DischargedAt { get; set; }
    public string? DischargeReason { get; set; }
    public byte[]? EncryptedContextNotes { get; set; }

    // Navigation properties
    public ICollection<PatientProfessional> PatientProfessionals { get; set; } = new List<PatientProfessional>();
}
