using Microsoft.EntityFrameworkCore;
using ReportAI.Core.DTOs;
using ReportAI.Core.Exceptions;
using ReportAI.Core.Interfaces;
using ReportAI.Infrastructure.Data;

namespace ReportAI.Infrastructure.Services;

public class InstrumentService : IInstrumentService
{
    private readonly AppDbContext _db;
    private readonly ITenantContext _tenantContext;

    public InstrumentService(AppDbContext db, ITenantContext tenantContext)
    {
        _db = db;
        _tenantContext = tenantContext;
    }

    public async Task<IReadOnlyList<InstrumentListDto>> GetInstrumentsAsync(string? specialty = null)
    {
        var query = _db.Instruments
            .IgnoreQueryFilters()
            .Where(i => i.Active && (i.TenantId == null || i.TenantId == _tenantContext.TenantId));

        if (!string.IsNullOrWhiteSpace(specialty))
        {
            query = query.Where(i => i.SpecialtyTags.Contains(specialty));
        }

        var all = await query
            .OrderBy(i => i.Id)
            .Select(i => new InstrumentListDto(
                i.Id, i.Name, i.Category, i.SpecialtyTags, i.Description, i.Active
            ))
            .ToListAsync();

        // Deduplicate by name, keeping the first (lowest Id) entry
        return all
            .GroupBy(i => i.Name)
            .Select(g => g.First())
            .OrderBy(i => i.Name)
            .ToList();
    }

    public async Task<InstrumentDetailDto> GetInstrumentByIdAsync(Guid id)
    {
        var instrument = await _db.Instruments
            .IgnoreQueryFilters()
            .FirstOrDefaultAsync(i => i.Id == id && i.Active)
            ?? throw new NotFoundException("Instrument", id);

        return new InstrumentDetailDto(
            instrument.Id,
            instrument.Name,
            instrument.Category,
            instrument.SpecialtyTags,
            instrument.Description,
            instrument.Schema,
            instrument.NormativeData,
            instrument.Active
        );
    }
}
