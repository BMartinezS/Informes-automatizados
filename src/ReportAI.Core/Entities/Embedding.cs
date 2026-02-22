using System.Text.Json;

namespace ReportAI.Core.Entities;

public class Embedding : BaseEntity
{
    public Guid TenantId { get; set; }
    public string SourceType { get; set; } = ""; // report_section, session_notes, instrument_result, objective
    public Guid SourceId { get; set; }
    public Guid PatientId { get; set; }
    public Guid? ProfessionalId { get; set; }
    public string ContentText { get; set; } = "";
    // Note: pgvector type not directly supported - stored as float array, mapped in config
    public float[]? EmbeddingVector { get; set; }
    public JsonDocument? Metadata { get; set; }

    // Navigation
    public Tenant Tenant { get; set; } = null!;
    public Patient Patient { get; set; } = null!;
}
