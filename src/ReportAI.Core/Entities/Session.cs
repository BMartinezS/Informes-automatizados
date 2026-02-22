namespace ReportAI.Core.Entities;

public class Session : SoftDeletableEntity
{
    public Guid PatientId { get; set; }
    public Guid ProfessionalId { get; set; }
    public int SessionNumber { get; set; }
    public DateTime SessionDate { get; set; }
    public int? DurationMinutes { get; set; }
    public string InputMode { get; set; } = "text"; // text, audio, form, mixed
    public byte[]? RawNotes { get; set; } // encrypted
    public string? AudioUrl { get; set; }
    public byte[]? Transcription { get; set; } // encrypted
    public bool TranscriptionReviewed { get; set; }

    // Navigation
    public Patient Patient { get; set; } = null!;
    public Professional Professional { get; set; } = null!;
    public ICollection<SessionObjective> SessionObjectives { get; set; } = new List<SessionObjective>();
    public ICollection<SessionInstrument> SessionInstruments { get; set; } = new List<SessionInstrument>();
    public ICollection<SessionAttachment> Attachments { get; set; } = new List<SessionAttachment>();
}
