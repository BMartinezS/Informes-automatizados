namespace ReportAI.Core.Interfaces;

public interface IEmbeddingService
{
    Task GenerateEmbeddingAsync(Guid tenantId, string sourceType, Guid sourceId, Guid patientId, Guid? professionalId, string contentText, Dictionary<string, object>? metadata = null, CancellationToken ct = default);
    Task<List<EmbeddingSearchResult>> SearchAsync(Guid tenantId, Guid patientId, string sourceType, string query, int limit = 5, CancellationToken ct = default);
    Task<List<EmbeddingSearchResult>> SearchByMetadataAsync(Guid tenantId, Guid patientId, string sourceType, Dictionary<string, string>? metadataFilters = null, int limit = 10, CancellationToken ct = default);
}

public record EmbeddingSearchResult(
    Guid SourceId,
    string SourceType,
    string ContentText,
    System.Text.Json.JsonDocument? Metadata,
    double? Similarity
);
