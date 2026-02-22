using System.Text.Json;

namespace ReportAI.Core.Entities;

public class SessionInstrument : BaseEntity
{
    public Guid SessionId { get; set; }
    public Guid PatientId { get; set; }
    public Guid InstrumentId { get; set; }
    public JsonDocument Scores { get; set; } = null!;
    public string? Observations { get; set; }

    public Session Session { get; set; } = null!;
    public Patient Patient { get; set; } = null!;
    public Instrument Instrument { get; set; } = null!;
}
