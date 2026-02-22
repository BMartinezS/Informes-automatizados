namespace ReportAI.Core.Entities;

public class Autosave : TenantEntity
{
    public Guid? SessionId { get; set; }
    public Guid? ReportId { get; set; }
    public Guid ProfessionalId { get; set; }
    public string Field { get; set; } = string.Empty;
    public byte[] Content { get; set; } = [];
}
