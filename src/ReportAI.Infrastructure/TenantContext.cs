using ReportAI.Core.Interfaces;

namespace ReportAI.Infrastructure;

public class TenantContext : ITenantContext
{
    public Guid TenantId { get; set; }
    public Guid ProfessionalId { get; set; }
    public string Role { get; set; } = string.Empty;
}
