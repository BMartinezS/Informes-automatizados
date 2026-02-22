namespace ReportAI.Core.Interfaces;

public interface IGenerationPipelineService
{
    Task<Guid> StartGenerationAsync(Guid reportId, CancellationToken ct = default);
}
