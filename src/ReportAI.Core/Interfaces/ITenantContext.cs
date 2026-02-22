namespace ReportAI.Core.Interfaces;

public interface ITenantContext
{
    Guid TenantId { get; }
    Guid ProfessionalId { get; }
    string Role { get; }
}
