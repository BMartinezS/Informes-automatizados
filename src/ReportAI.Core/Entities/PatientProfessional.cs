namespace ReportAI.Core.Entities;

public class PatientProfessional : BaseEntity
{
    public Guid PatientId { get; set; }
    public Guid ProfessionalId { get; set; }
    public string Relationship { get; set; } = "primary";
    public DateTime Since { get; set; } = DateTime.UtcNow;
    public bool Active { get; set; } = true;

    // Navigation properties
    public Patient Patient { get; set; } = null!;
    public Professional Professional { get; set; } = null!;
}
