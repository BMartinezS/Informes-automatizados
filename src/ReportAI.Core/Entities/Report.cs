using System.Text.Json;

namespace ReportAI.Core.Entities;

public class Report : SoftDeletableEntity
{
    public Guid PatientId { get; set; }
    public Guid ProfessionalId { get; set; }
    public Guid? SessionId { get; set; }
    public Guid TemplateId { get; set; }
    public string ReportType { get; set; } = string.Empty;
    public int Version { get; set; } = 1;
    public string Status { get; set; } = "draft"; // draft, review, confirmed, exported
    public JsonDocument? GeneratedContent { get; set; }
    public JsonDocument? FinalContent { get; set; }
    public string[] SectionsConfirmed { get; set; } = [];
    public JsonDocument? ValidationAnswers { get; set; }
    public JsonDocument? EditDiff { get; set; }
    public JsonDocument? GenerationMetadata { get; set; }
    public string? ExportedFileUrl { get; set; }
    public DateTime? ExportedAt { get; set; }
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    // Builder mode fields
    public string BuilderMode { get; set; } = "classic"; // classic, interactive, document
    public int? CurrentSectionIndex { get; set; }
    public JsonDocument? BuilderState { get; set; }

    // Living builder fields
    public JsonDocument? DocumentContent { get; set; }
    public string? PlainTextContent { get; set; }
    public string ContentFormat { get; set; } = "sections"; // sections, document

    // Navigation
    public Patient Patient { get; set; } = null!;
    public Professional Professional { get; set; } = null!;
    public Session? Session { get; set; }
    public Template Template { get; set; } = null!;
    public ICollection<GenerationJob> GenerationJobs { get; set; } = new List<GenerationJob>();
    public ICollection<ReportSession> ReportSessions { get; set; } = new List<ReportSession>();
}
