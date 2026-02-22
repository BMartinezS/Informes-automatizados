using System.Text.Json;

namespace ReportAI.Core.DTOs;

public record SaveDocumentContentDto(
    JsonDocument Content,
    string? PlainText
);

public record DocumentContentDto(
    JsonDocument Content,
    DateTime UpdatedAt
);

public record LivingBuilderInitResult(
    Guid ReportId,
    string ContentFormat
);
