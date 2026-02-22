using System.Text.Json;

namespace ReportAI.Core.Entities;

public class GenerationJob : BaseEntity
{
    public Guid ReportId { get; set; }
    public Guid TenantId { get; set; }
    public Guid ProfessionalId { get; set; }
    public string Status { get; set; } = "queued"; // queued, processing, completed, failed, cancelled
    public int CurrentStep { get; set; }
    public JsonDocument StepsCompleted { get; set; } = JsonDocument.Parse("{}");
    public JsonDocument? ErrorLog { get; set; }
    public DateTime? StartedAt { get; set; }
    public DateTime? CompletedAt { get; set; }

    public Report Report { get; set; } = null!;
}
