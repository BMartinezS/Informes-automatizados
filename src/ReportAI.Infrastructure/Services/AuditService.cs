using System.Text.Json;
using ReportAI.Core.Entities;
using ReportAI.Core.Interfaces;
using ReportAI.Infrastructure.Data;

namespace ReportAI.Infrastructure.Services;

public class AuditService : IAuditService
{
    private readonly AppDbContext _db;
    private readonly ITenantContext _tenantContext;

    public AuditService(AppDbContext db, ITenantContext tenantContext)
    {
        _db = db;
        _tenantContext = tenantContext;
    }

    public async Task LogAsync(string action, string entityType, Guid? entityId = null, object? metadata = null)
    {
        var log = new AuditLog
        {
            TenantId = _tenantContext.TenantId,
            ProfessionalId = _tenantContext.ProfessionalId,
            Action = action,
            EntityType = entityType,
            EntityId = entityId,
            Metadata = metadata != null
                ? JsonDocument.Parse(JsonSerializer.Serialize(metadata))
                : null,
            Timestamp = DateTime.UtcNow,
        };

        _db.AuditLogs.Add(log);
        await _db.SaveChangesAsync();
    }
}
