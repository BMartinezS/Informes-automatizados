namespace ReportAI.Core.DTOs;

public record NotificationDto(
    Guid Id,
    string Type,
    string Title,
    string? Body,
    string? EntityType,
    Guid? EntityId,
    string Channel,
    bool Read,
    DateTime? ReadAt,
    DateTime CreatedAt
);
