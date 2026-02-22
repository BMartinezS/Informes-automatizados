namespace ReportAI.Core.Interfaces;

public interface IVectorizationService
{
    Task VectorizeSessionNotesAsync(Guid sessionId, CancellationToken ct = default);
    Task VectorizeInstrumentResultAsync(Guid sessionInstrumentId, CancellationToken ct = default);
    Task VectorizeObjectiveAsync(Guid objectiveId, CancellationToken ct = default);
    Task VectorizeReportSectionsAsync(Guid reportId, CancellationToken ct = default);
}
