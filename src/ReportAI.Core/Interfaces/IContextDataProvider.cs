using System.Text.Json;

namespace ReportAI.Core.Interfaces;

public interface IContextDataProvider
{
    Task<JsonDocument> GetContextBundleAsync(Guid reportId, CancellationToken ct = default);
    Task<JsonDocument> GetContextBundleForSessionsAsync(Guid reportId, Guid[] sessionIds, CancellationToken ct = default);
}
