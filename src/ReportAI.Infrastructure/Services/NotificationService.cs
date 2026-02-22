using Microsoft.EntityFrameworkCore;
using ReportAI.Core.DTOs;
using ReportAI.Core.Entities;
using ReportAI.Core.Exceptions;
using ReportAI.Core.Interfaces;
using ReportAI.Infrastructure.Data;

namespace ReportAI.Infrastructure.Services;

public class NotificationService : INotificationService
{
    private readonly AppDbContext _db;

    public NotificationService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<PagedResponse<NotificationDto>> GetNotificationsAsync(Guid professionalId, int page = 1, int pageSize = 20, bool? unreadOnly = null)
    {
        var query = _db.Set<Notification>()
            .Where(n => n.ProfessionalId == professionalId);

        if (unreadOnly == true)
            query = query.Where(n => !n.Read);

        var total = await query.CountAsync();

        var notifications = await query
            .OrderByDescending(n => n.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(n => new NotificationDto(
                n.Id, n.Type, n.Title, n.Body, n.EntityType, n.EntityId,
                n.Channel, n.Read, n.ReadAt, n.CreatedAt
            ))
            .ToListAsync();

        return new PagedResponse<NotificationDto>(notifications, total, page, pageSize);
    }

    public async Task<int> GetUnreadCountAsync(Guid professionalId)
    {
        return await _db.Set<Notification>()
            .CountAsync(n => n.ProfessionalId == professionalId && !n.Read);
    }

    public async Task MarkAsReadAsync(Guid notificationId)
    {
        var notification = await _db.Set<Notification>().FindAsync(notificationId)
            ?? throw new NotFoundException("Notification", notificationId);

        notification.Read = true;
        notification.ReadAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
    }

    public async Task MarkAllAsReadAsync(Guid professionalId)
    {
        await _db.Set<Notification>()
            .Where(n => n.ProfessionalId == professionalId && !n.Read)
            .ExecuteUpdateAsync(s => s
                .SetProperty(n => n.Read, true)
                .SetProperty(n => n.ReadAt, DateTime.UtcNow));
    }

    public async Task CreateNotificationAsync(Guid tenantId, Guid professionalId, string type, string title, string? body = null, string? entityType = null, Guid? entityId = null)
    {
        var notification = new Notification
        {
            TenantId = tenantId,
            ProfessionalId = professionalId,
            Type = type,
            Title = title,
            Body = body,
            EntityType = entityType,
            EntityId = entityId,
            Channel = "in_app"
        };

        _db.Set<Notification>().Add(notification);
        await _db.SaveChangesAsync();
    }
}
