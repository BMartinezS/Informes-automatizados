using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using ReportAI.Core.DTOs;
using ReportAI.Core.Entities;
using ReportAI.Core.Exceptions;
using ReportAI.Core.Interfaces;
using ReportAI.Infrastructure.Data;

namespace ReportAI.Infrastructure.Services;

public class TemplateService : ITemplateService
{
    private readonly AppDbContext _db;
    private readonly ITenantContext _tenantContext;

    public TemplateService(AppDbContext db, ITenantContext tenantContext)
    {
        _db = db;
        _tenantContext = tenantContext;
    }

    public async Task<IReadOnlyList<TemplateListDto>> GetTemplatesAsync(string? reportType = null, string? specialty = null)
    {
        var query = _db.Templates
            .Where(t => t.TenantId == _tenantContext.TenantId && t.IsCurrent);

        if (!string.IsNullOrWhiteSpace(reportType))
            query = query.Where(t => t.ReportType == reportType);

        if (!string.IsNullOrWhiteSpace(specialty))
            query = query.Where(t => t.SpecialtyTags.Contains(specialty));

        return await query
            .OrderBy(t => t.Name)
            .Select(t => new TemplateListDto(
                t.Id, t.Name, t.ReportType, t.SpecialtyTags, t.Version, t.IsCurrent, t.Active
            ))
            .ToListAsync();
    }

    public async Task<TemplateDetailDto> GetTemplateByIdAsync(Guid id)
    {
        var template = await _db.Templates
            .FirstOrDefaultAsync(t => t.Id == id && t.TenantId == _tenantContext.TenantId)
            ?? throw new NotFoundException("Template", id);

        return ToDetailDto(template);
    }

    public async Task<TemplateDetailDto> CreateTemplateAsync(CreateTemplateDto dto)
    {
        var template = new Template
        {
            Id = Guid.NewGuid(),
            TenantId = _tenantContext.TenantId,
            Name = dto.Name,
            ReportType = dto.ReportType,
            SpecialtyTags = dto.SpecialtyTags,
            Sections = dto.Sections,
            Version = 1,
            IsCurrent = true,
            Active = true,
            CreatedBy = _tenantContext.ProfessionalId,
            CreatedAt = DateTime.UtcNow
        };

        _db.Templates.Add(template);
        await _db.SaveChangesAsync();

        return ToDetailDto(template);
    }

    public async Task<TemplateDetailDto> UpdateTemplateAsync(Guid id, UpdateTemplateDto dto)
    {
        var template = await _db.Templates
            .FirstOrDefaultAsync(t => t.Id == id && t.TenantId == _tenantContext.TenantId && t.IsCurrent)
            ?? throw new NotFoundException("Template", id);

        bool sectionsChanged = dto.Sections is not null;

        if (sectionsChanged)
        {
            // Versionamiento: crear nueva versión cuando cambian las secciones
            template.IsCurrent = false;
            _db.Templates.Update(template);

            var newVersion = new Template
            {
                Id = Guid.NewGuid(),
                TenantId = _tenantContext.TenantId,
                Name = dto.Name ?? template.Name,
                ReportType = dto.ReportType ?? template.ReportType,
                SpecialtyTags = dto.SpecialtyTags ?? template.SpecialtyTags,
                Sections = dto.Sections!,
                Version = template.Version + 1,
                ParentTemplateId = template.Id,
                IsCurrent = true,
                Active = dto.Active ?? template.Active,
                CreatedBy = _tenantContext.ProfessionalId,
                CreatedAt = DateTime.UtcNow,
                DocxTemplateUrl = template.DocxTemplateUrl
            };

            _db.Templates.Add(newVersion);
            await _db.SaveChangesAsync();

            return ToDetailDto(newVersion);
        }

        // Update sin cambiar secciones — no versionar
        if (dto.Name is not null) template.Name = dto.Name;
        if (dto.ReportType is not null) template.ReportType = dto.ReportType;
        if (dto.SpecialtyTags is not null) template.SpecialtyTags = dto.SpecialtyTags;
        if (dto.Active.HasValue) template.Active = dto.Active.Value;

        _db.Templates.Update(template);
        await _db.SaveChangesAsync();

        return ToDetailDto(template);
    }

    public async Task DeleteTemplateAsync(Guid id)
    {
        var template = await _db.Templates
            .FirstOrDefaultAsync(t => t.Id == id && t.TenantId == _tenantContext.TenantId && t.IsCurrent)
            ?? throw new NotFoundException("Template", id);

        // Soft delete — desactivar en vez de eliminar porque reportes existentes pueden referenciarla
        template.Active = false;
        _db.Templates.Update(template);
        await _db.SaveChangesAsync();
    }

    public async Task<TemplateDetailDto> DuplicateTemplateAsync(Guid id)
    {
        var template = await _db.Templates
            .FirstOrDefaultAsync(t => t.Id == id && t.TenantId == _tenantContext.TenantId)
            ?? throw new NotFoundException("Template", id);

        // Clonar el documento JSON de secciones
        var sectionsCopy = JsonDocument.Parse(template.Sections.RootElement.GetRawText());

        var duplicate = new Template
        {
            Id = Guid.NewGuid(),
            TenantId = _tenantContext.TenantId,
            Name = $"Copia de {template.Name}",
            ReportType = template.ReportType,
            SpecialtyTags = [.. template.SpecialtyTags],
            Sections = sectionsCopy,
            Version = 1,
            IsCurrent = true,
            Active = true,
            CreatedBy = _tenantContext.ProfessionalId,
            CreatedAt = DateTime.UtcNow
        };

        _db.Templates.Add(duplicate);
        await _db.SaveChangesAsync();

        return ToDetailDto(duplicate);
    }

    private static TemplateDetailDto ToDetailDto(Template template)
    {
        return new TemplateDetailDto(
            template.Id,
            template.Name,
            template.ReportType,
            template.SpecialtyTags,
            template.Version,
            template.IsCurrent,
            template.Sections,
            template.DocxTemplateUrl,
            template.Active
        );
    }
}
