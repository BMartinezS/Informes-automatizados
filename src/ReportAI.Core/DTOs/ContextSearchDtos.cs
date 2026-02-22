using System.Text.Json;

namespace ReportAI.Core.DTOs;

public record ContextSearchResult(
    string SourceType,
    string ContentText,
    double? Similarity,
    JsonDocument? Metadata,
    string? SessionDate,
    string? InstrumentName
);

public record ContextSearchResponse(
    ContextSearchResult[] Results,
    string Query
);
