namespace ReportAI.Core.Entities;

public class ReportSession
{
    public Guid Id { get; set; }
    public Guid ReportId { get; set; }
    public Guid SessionId { get; set; }
    public int SortOrder { get; set; }

    // Navigation
    public Report Report { get; set; } = null!;
    public Session Session { get; set; } = null!;
}
