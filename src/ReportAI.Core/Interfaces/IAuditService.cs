namespace ReportAI.Core.Interfaces;

public interface IAuditService
{
    Task LogAsync(string action, string entityType, Guid? entityId = null, object? metadata = null);
}
