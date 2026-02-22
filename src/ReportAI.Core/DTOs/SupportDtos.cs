using System.Text.Json;

namespace ReportAI.Core.DTOs;

public record SupportTicketDto(
    Guid Id,
    int TicketNumber,
    string Category,
    string Description,
    JsonDocument? ContextMetadata,
    string Status,
    string? ResolutionNotes,
    DateTime CreatedAt,
    DateTime? ResolvedAt
);

public record CreateSupportTicketDto(
    string Category,
    string Description,
    JsonDocument? ContextMetadata
);
