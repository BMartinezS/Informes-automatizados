namespace ReportAI.Core.DTOs;

public record ApiResponse<T>(T? Data, string? Error = null, object? Metadata = null);

public record PagedResponse<T>(
    IReadOnlyList<T> Data,
    int Total,
    int Page,
    int PageSize,
    string? Error = null
);
