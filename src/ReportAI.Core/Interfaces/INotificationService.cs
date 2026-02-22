using ReportAI.Core.DTOs;

namespace ReportAI.Core.Interfaces;

public interface INotificationService
{
    Task<PagedResponse<NotificationDto>> GetNotificationsAsync(Guid professionalId, int page = 1, int pageSize = 20, bool? unreadOnly = null);
    Task<int> GetUnreadCountAsync(Guid professionalId);
    Task MarkAsReadAsync(Guid notificationId);
    Task MarkAllAsReadAsync(Guid professionalId);
    Task CreateNotificationAsync(Guid tenantId, Guid professionalId, string type, string title, string? body = null, string? entityType = null, Guid? entityId = null);
}
