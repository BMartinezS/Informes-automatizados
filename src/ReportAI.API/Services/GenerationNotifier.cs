using Microsoft.AspNetCore.SignalR;
using ReportAI.API.Hubs;
using ReportAI.Core.Interfaces;

namespace ReportAI.API.Services;

public class GenerationNotifier : IGenerationNotifier
{
    private readonly IHubContext<GenerationHub> _hub;

    public GenerationNotifier(IHubContext<GenerationHub> hub)
    {
        _hub = hub;
    }

    private IClientProxy Group(Guid reportId) =>
        _hub.Clients.Group($"report_{reportId}");

    public Task StepStarted(Guid reportId, int stepNumber, string stepName) =>
        Group(reportId).SendAsync("StepStarted", stepNumber, stepName);

    public Task StepCompleted(Guid reportId, int stepNumber, string stepName, long durationMs) =>
        Group(reportId).SendAsync("StepCompleted", stepNumber, stepName, durationMs);

    public Task StepFallback(Guid reportId, int stepNumber, string stepName, string fallbackReason) =>
        Group(reportId).SendAsync("StepFallback", stepNumber, stepName, fallbackReason);

    public Task GenerationComplete(Guid reportId) =>
        Group(reportId).SendAsync("GenerationComplete", reportId);

    public Task GenerationFailed(Guid reportId, string errorMessage) =>
        Group(reportId).SendAsync("GenerationFailed", errorMessage);

    // Builder mode events
    public Task SectionGenerationStarted(Guid reportId, string sectionKey, string sectionTitle) =>
        Group(reportId).SendAsync("SectionGenerationStarted", sectionKey, sectionTitle);

    public Task SectionGenerationCompleted(Guid reportId, string sectionKey, string sectionTitle, long durationMs) =>
        Group(reportId).SendAsync("SectionGenerationCompleted", sectionKey, sectionTitle, durationMs);

    public Task SectionGenerationFailed(Guid reportId, string sectionKey, string errorMessage) =>
        Group(reportId).SendAsync("SectionGenerationFailed", sectionKey, errorMessage);
}
