using System.Text.Json;

namespace ReportAI.Core.Entities;

public class SupportTicket : BaseEntity
{
    public Guid TenantId { get; set; }
    public Guid ProfessionalId { get; set; }
    public int TicketNumber { get; set; }
    public string Category { get; set; } = "other"; // bug, question, feature_request, other
    public string Description { get; set; } = "";
    public JsonDocument? ContextMetadata { get; set; }
    public string Status { get; set; } = "open"; // open, in_progress, resolved, closed
    public string? ResolutionNotes { get; set; }
    public DateTime? ResolvedAt { get; set; }

    // Navigation
    public Tenant Tenant { get; set; } = null!;
    public Professional Professional { get; set; } = null!;
}
