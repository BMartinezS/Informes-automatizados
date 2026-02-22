namespace ReportAI.Core.Entities;

public class Notification : BaseEntity
{
    public Guid TenantId { get; set; }
    public Guid ProfessionalId { get; set; }
    public string Type { get; set; } = ""; // draft_stale, report_shared, monthly_report_due, generation_ready, etc.
    public string Title { get; set; } = "";
    public string? Body { get; set; }
    public string? EntityType { get; set; }
    public Guid? EntityId { get; set; }
    public string Channel { get; set; } = "in_app"; // in_app, email, both
    public bool Read { get; set; }
    public DateTime? ReadAt { get; set; }

    // Navigation
    public Tenant Tenant { get; set; } = null!;
    public Professional Professional { get; set; } = null!;
}
