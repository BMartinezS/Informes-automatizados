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

        var templates = await query
            .OrderBy(t => t.Name)
            .Select(t => new {
                t.Id, t.Name, t.ReportType, t.SpecialtyTags, t.Version, t.IsCurrent, t.Active,
                t.IsSystemTemplate, t.ParentTemplateId, t.Description, t.Sections, t.ExamplePreview
            })
            .ToListAsync();

        return templates.Select(t => new TemplateListDto(
            t.Id, t.Name, t.ReportType, t.SpecialtyTags, t.Version, t.IsCurrent, t.Active,
            t.IsSystemTemplate, t.ParentTemplateId, t.Description,
            CountSections(t.Sections), t.ExamplePreview
        )).ToList();
    }

    public async Task<TemplateDetailDto> GetTemplateByIdAsync(Guid id)
    {
        // Search tenant templates first, then fall back to system templates
        var template = await _db.Templates
            .FirstOrDefaultAsync(t => t.Id == id && t.TenantId == _tenantContext.TenantId)
            ?? await _db.Templates
                .IgnoreQueryFilters()
                .FirstOrDefaultAsync(t => t.Id == id && t.IsSystemTemplate)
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
            Description = dto.Description,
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
                Description = dto.Description ?? template.Description,
                Version = template.Version + 1,
                ParentTemplateId = template.Id,
                IsCurrent = true,
                Active = dto.Active ?? template.Active,
                IsSystemTemplate = template.IsSystemTemplate,
                AutoSelectRules = template.AutoSelectRules,
                ExamplePreview = template.ExamplePreview,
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
        if (dto.Description is not null) template.Description = dto.Description;

        _db.Templates.Update(template);
        await _db.SaveChangesAsync();

        return ToDetailDto(template);
    }

    public async Task DeleteTemplateAsync(Guid id)
    {
        var template = await _db.Templates
            .FirstOrDefaultAsync(t => t.Id == id && t.TenantId == _tenantContext.TenantId && t.IsCurrent)
            ?? throw new NotFoundException("Template", id);

        if (template.IsSystemTemplate)
            throw new DomainException("No se puede eliminar una plantilla del sistema.");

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
            Description = template.Description,
            AutoSelectRules = template.AutoSelectRules is not null
                ? JsonDocument.Parse(template.AutoSelectRules.RootElement.GetRawText())
                : null,
            ExamplePreview = template.ExamplePreview,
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

    public async Task<IReadOnlyList<TemplateListDto>> GetSystemTemplatesAsync()
    {
        var templates = await _db.Templates
            .IgnoreQueryFilters()
            .Where(t => t.IsSystemTemplate && t.IsCurrent && t.Active)
            .OrderBy(t => t.Name)
            .Select(t => new {
                t.Id, t.Name, t.ReportType, t.SpecialtyTags, t.Version, t.IsCurrent, t.Active,
                t.IsSystemTemplate, t.ParentTemplateId, t.Description, t.Sections, t.ExamplePreview
            })
            .ToListAsync();

        return templates.Select(t => new TemplateListDto(
            t.Id, t.Name, t.ReportType, t.SpecialtyTags, t.Version, t.IsCurrent, t.Active,
            t.IsSystemTemplate, t.ParentTemplateId, t.Description,
            CountSections(t.Sections), t.ExamplePreview
        )).ToList();
    }

    public async Task<TemplateDetailDto> CustomizeSystemTemplateAsync(Guid systemTemplateId)
    {
        var systemTemplate = await _db.Templates
            .IgnoreQueryFilters()
            .FirstOrDefaultAsync(t => t.Id == systemTemplateId && t.IsSystemTemplate && t.IsCurrent && t.Active)
            ?? throw new NotFoundException("System template", systemTemplateId);

        // Check if tenant already has a customization of this template
        var existing = await _db.Templates
            .FirstOrDefaultAsync(t =>
                t.TenantId == _tenantContext.TenantId &&
                t.ParentTemplateId == systemTemplateId &&
                t.IsCurrent && t.Active);

        if (existing is not null)
            return ToDetailDto(existing);

        var sectionsCopy = JsonDocument.Parse(systemTemplate.Sections.RootElement.GetRawText());

        var customized = new Template
        {
            Id = Guid.NewGuid(),
            TenantId = _tenantContext.TenantId,
            Name = systemTemplate.Name,
            ReportType = systemTemplate.ReportType,
            SpecialtyTags = [.. systemTemplate.SpecialtyTags],
            Sections = sectionsCopy,
            Description = systemTemplate.Description,
            AutoSelectRules = systemTemplate.AutoSelectRules is not null
                ? JsonDocument.Parse(systemTemplate.AutoSelectRules.RootElement.GetRawText())
                : null,
            ExamplePreview = systemTemplate.ExamplePreview,
            ParentTemplateId = systemTemplateId,
            Version = 1,
            IsCurrent = true,
            Active = true,
            CreatedBy = _tenantContext.ProfessionalId,
            CreatedAt = DateTime.UtcNow,
            DocxTemplateUrl = systemTemplate.DocxTemplateUrl
        };

        _db.Templates.Add(customized);
        await _db.SaveChangesAsync();

        return ToDetailDto(customized);
    }

    public async Task<TemplateDetailDto> ResetToSystemTemplateAsync(Guid customTemplateId)
    {
        var customTemplate = await _db.Templates
            .FirstOrDefaultAsync(t =>
                t.Id == customTemplateId &&
                t.TenantId == _tenantContext.TenantId &&
                t.ParentTemplateId != null &&
                t.IsCurrent)
            ?? throw new NotFoundException("Custom template", customTemplateId);

        var systemTemplate = await _db.Templates
            .IgnoreQueryFilters()
            .FirstOrDefaultAsync(t => t.Id == customTemplate.ParentTemplateId && t.IsSystemTemplate)
            ?? throw new DomainException("La plantilla padre del sistema no fue encontrada.");

        // Deactivate the custom copy
        customTemplate.Active = false;
        _db.Templates.Update(customTemplate);
        await _db.SaveChangesAsync();

        return ToDetailDto(systemTemplate);
    }

    private static int CountSections(JsonDocument? sections)
    {
        if (sections == null) return 0;
        if (sections.RootElement.TryGetProperty("sections", out var arr) && arr.ValueKind == JsonValueKind.Array)
            return arr.GetArrayLength();
        return 0;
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
            template.Active,
            template.IsSystemTemplate,
            template.ParentTemplateId,
            template.Description,
            template.AutoSelectRules,
            template.ExamplePreview
        );
    }
}
