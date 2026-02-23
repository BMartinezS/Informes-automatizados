using ReportAI.Core.DTOs;

namespace ReportAI.Core.Interfaces;

public interface ITemplateInferenceService
{
    Task<IReadOnlyList<TemplateInferenceResultDto>> InferTemplateAsync(Guid patientId, Guid? sessionId = null);
}
