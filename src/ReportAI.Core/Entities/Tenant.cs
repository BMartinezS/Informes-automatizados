namespace ReportAI.Core.Entities;

public class Tenant : BaseEntity
{
    public string Name { get; set; } = string.Empty;
    public string? LegalName { get; set; }
    public string? RutEmpresa { get; set; }
    public string? LogoUrl { get; set; }
    public string? StampImageUrl { get; set; }
    public bool AutoInsertStamp { get; set; }
    public string? Address { get; set; }
    public string? Phone { get; set; }
    public string? Email { get; set; }
    public string Plan { get; set; } = "free_trial";
    public string PrivacyMode { get; set; } = "cloud";
    public bool Active { get; set; } = true;

    // Navigation properties
    public ICollection<Professional> Professionals { get; set; } = new List<Professional>();
}
