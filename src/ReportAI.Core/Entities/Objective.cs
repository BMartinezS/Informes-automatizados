namespace ReportAI.Core.Entities;

public class Objective : SoftDeletableEntity
{
    public Guid PlanId { get; set; }
    public Guid? ParentObjectiveId { get; set; }
    public string Type { get; set; } = string.Empty; // transversal, short_term, medium_term, long_term
    public string Description { get; set; } = string.Empty;
    public string? Indicator { get; set; }
    public string Status { get; set; } = "active"; // active, achieved, discontinued
    public DateTime? TargetDate { get; set; }
    public DateTime? AchievedDate { get; set; }

    public InterventionPlan Plan { get; set; } = null!;
    public Objective? ParentObjective { get; set; }
    public ICollection<Objective> SubObjectives { get; set; } = new List<Objective>();
}
