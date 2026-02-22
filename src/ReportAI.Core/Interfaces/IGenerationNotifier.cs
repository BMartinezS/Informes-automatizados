namespace ReportAI.Core.Interfaces;

public interface IGenerationNotifier
{
    Task StepStarted(Guid reportId, int stepNumber, string stepName);
    Task StepCompleted(Guid reportId, int stepNumber, string stepName, long durationMs);
    Task StepFallback(Guid reportId, int stepNumber, string stepName, string fallbackReason);
    Task GenerationComplete(Guid reportId);
    Task GenerationFailed(Guid reportId, string errorMessage);

    // Builder mode events
    Task SectionGenerationStarted(Guid reportId, string sectionKey, string sectionTitle);
    Task SectionGenerationCompleted(Guid reportId, string sectionKey, string sectionTitle, long durationMs);
    Task SectionGenerationFailed(Guid reportId, string sectionKey, string errorMessage);
}
