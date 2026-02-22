namespace ReportAI.Core.Entities;

public class InterventionPlan : SoftDeletableEntity
{
    public Guid PatientId { get; set; }
    public Guid ProfessionalId { get; set; }
    public string PlanType { get; set; } = string.Empty; // initial, revision, discharge
    public string? TheoreticalFramework { get; set; }
    public DateTime StartDate { get; set; }
    public DateTime? ReviewDate { get; set; }
    public string Status { get; set; } = "active"; // active, completed, revised

    public Patient Patient { get; set; } = null!;
    public Professional Professional { get; set; } = null!;
    public ICollection<Objective> Objectives { get; set; } = new List<Objective>();
}
