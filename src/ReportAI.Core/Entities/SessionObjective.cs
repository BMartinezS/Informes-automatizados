namespace ReportAI.Core.Entities;

public class SessionObjective : BaseEntity
{
    public Guid SessionId { get; set; }
    public Guid ObjectiveId { get; set; }
    public string AchievementLevel { get; set; } = "in_progress"; // not_addressed, in_progress, partially_achieved, achieved
    public string? Notes { get; set; }

    public Session Session { get; set; } = null!;
    public Objective Objective { get; set; } = null!;
}
