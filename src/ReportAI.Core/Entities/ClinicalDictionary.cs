namespace ReportAI.Core.Entities;

public class ClinicalDictionary : BaseEntity
{
    public Guid? TenantId { get; set; } // null = global dictionary
    public string Term { get; set; } = "";
    public string[] SpecialtyTags { get; set; } = [];
    public string[] PhoneticVariants { get; set; } = []; // how Whisper might transcribe it incorrectly
    public string Category { get; set; } = ""; // instrument, diagnosis, procedure, anatomy, medication, framework
    public bool Active { get; set; } = true;

    // Navigation
    public Tenant? Tenant { get; set; }
}
