namespace ReportAI.Core.Entities;

public class SessionAttachment : TenantEntity
{
    public Guid SessionId { get; set; }
    public Guid ProfessionalId { get; set; }
    public string FileName { get; set; } = string.Empty;
    public string FileType { get; set; } = "other"; // pdf, image, rubric, other
    public string MimeType { get; set; } = string.Empty;
    public long FileSizeBytes { get; set; }
    public string StorageKey { get; set; } = string.Empty;
    public string? Description { get; set; }

    // Navigation
    public Session Session { get; set; } = null!;
    public Professional Professional { get; set; } = null!;
}
