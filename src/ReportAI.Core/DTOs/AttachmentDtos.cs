namespace ReportAI.Core.DTOs;

public record AttachmentSummary(
    Guid Id,
    string FileName,
    string FileType,
    string MimeType,
    long FileSizeBytes,
    string? Description,
    string? Url,
    DateTime CreatedAt
);

public record UploadAttachmentResult(
    Guid Id,
    string FileName,
    string FileType,
    string? Url
);

public record UploadImageResult(
    string Url
);
