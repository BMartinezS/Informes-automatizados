using ReportAI.Core.DTOs;

namespace ReportAI.Core.Interfaces;

public interface ISupportService
{
    Task<PagedResponse<SupportTicketDto>> GetTicketsAsync(int page = 1, int pageSize = 20, string? status = null);
    Task<SupportTicketDto> GetTicketByIdAsync(Guid id);
    Task<SupportTicketDto> CreateTicketAsync(CreateSupportTicketDto dto);
}
