using System.Text.Json;

namespace ReportAI.Core.Entities;

public class AuditLog : BaseEntity
{
    public Guid TenantId { get; set; }
    public Guid? ProfessionalId { get; set; }
    public string Action { get; set; } = string.Empty;
    public string EntityType { get; set; } = string.Empty;
    public Guid? EntityId { get; set; }
    public JsonDocument? Metadata { get; set; }
    public DateTime Timestamp { get; set; } = DateTime.UtcNow;
}
