using Microsoft.EntityFrameworkCore;
using ReportAI.Core.DTOs;
using ReportAI.Core.Entities;
using ReportAI.Core.Exceptions;
using ReportAI.Core.Interfaces;
using ReportAI.Infrastructure.Data;

namespace ReportAI.Infrastructure.Services;

public class SupportService : ISupportService
{
    private readonly AppDbContext _db;
    private readonly ITenantContext _tenantContext;

    public SupportService(AppDbContext db, ITenantContext tenantContext)
    {
        _db = db;
        _tenantContext = tenantContext;
    }

    public async Task<PagedResponse<SupportTicketDto>> GetTicketsAsync(int page = 1, int pageSize = 20, string? status = null)
    {
        var query = _db.Set<SupportTicket>()
            .Where(t => t.TenantId == _tenantContext.TenantId && t.ProfessionalId == _tenantContext.ProfessionalId);

        if (!string.IsNullOrWhiteSpace(status))
            query = query.Where(t => t.Status == status);

        var total = await query.CountAsync();

        var tickets = await query
            .OrderByDescending(t => t.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(t => new SupportTicketDto(
                t.Id, t.TicketNumber, t.Category, t.Description,
                t.ContextMetadata, t.Status, t.ResolutionNotes,
                t.CreatedAt, t.ResolvedAt
            ))
            .ToListAsync();

        return new PagedResponse<SupportTicketDto>(tickets, total, page, pageSize);
    }

    public async Task<SupportTicketDto> GetTicketByIdAsync(Guid id)
    {
        var ticket = await _db.Set<SupportTicket>()
            .FirstOrDefaultAsync(t => t.Id == id && t.TenantId == _tenantContext.TenantId)
            ?? throw new NotFoundException("SupportTicket", id);

        return new SupportTicketDto(
            ticket.Id, ticket.TicketNumber, ticket.Category, ticket.Description,
            ticket.ContextMetadata, ticket.Status, ticket.ResolutionNotes,
            ticket.CreatedAt, ticket.ResolvedAt
        );
    }

    public async Task<SupportTicketDto> CreateTicketAsync(CreateSupportTicketDto dto)
    {
        var lastNumber = await _db.Set<SupportTicket>()
            .Where(t => t.TenantId == _tenantContext.TenantId)
            .MaxAsync(t => (int?)t.TicketNumber) ?? 0;

        var ticket = new SupportTicket
        {
            TenantId = _tenantContext.TenantId,
            ProfessionalId = _tenantContext.ProfessionalId,
            TicketNumber = lastNumber + 1,
            Category = dto.Category,
            Description = dto.Description,
            ContextMetadata = dto.ContextMetadata,
            Status = "open"
        };

        _db.Set<SupportTicket>().Add(ticket);
        await _db.SaveChangesAsync();

        return new SupportTicketDto(
            ticket.Id, ticket.TicketNumber, ticket.Category, ticket.Description,
            ticket.ContextMetadata, ticket.Status, ticket.ResolutionNotes,
            ticket.CreatedAt, ticket.ResolvedAt
        );
    }
}
