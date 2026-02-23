using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using ReportAI.Core.Configuration;
using ReportAI.Core.DTOs;
using ReportAI.Core.Entities;
using ReportAI.Core.Exceptions;
using ReportAI.Core.Interfaces;
using ReportAI.Infrastructure.Data;

namespace ReportAI.Infrastructure.Services;

public class ReportService : IReportService
{
    private readonly AppDbContext _db;
    private readonly ITenantContext _tenantContext;
    private readonly IAuditService _audit;
    private readonly ILlmClient _llm;
    private readonly LlmModelOptions _models;

    public ReportService(AppDbContext db, ITenantContext tenantContext, IAuditService audit,
        ILlmClient llm, IOptions<LlmModelOptions> models)
    {
        _db = db;
        _tenantContext = tenantContext;
        _audit = audit;
        _llm = llm;
        _models = models.Value;
    }

    public async Task<PagedResponse<ReportListDto>> GetReportsAsync(int page = 1, int pageSize = 20, string? status = null, Guid? patientId = null)
    {
        var query = _db.Reports.Include(r => r.Patient).AsQueryable();

        if (!string.IsNullOrWhiteSpace(status))
            query = query.Where(r => r.Status == status);

        if (patientId.HasValue)
            query = query.Where(r => r.PatientId == patientId.Value);

        var total = await query.CountAsync();

        var reports = await query
            .OrderByDescending(r => r.UpdatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(r => new ReportListDto(
                r.Id,
                r.PatientId,
                r.Patient.Code,
                r.Patient.Initials,
                r.ReportType,
                r.Status,
                r.Version,
                r.CreatedAt,
                r.UpdatedAt
            ))
            .ToListAsync();

        return new PagedResponse<ReportListDto>(reports, total, page, pageSize);
    }

    public async Task<ReportDetailDto> GetReportByIdAsync(Guid id)
    {
        var report = await _db.Reports.FindAsync(id)
            ?? throw new NotFoundException("Report", id);

        await _audit.LogAsync("view", "report", report.Id);

        return MapToDetailDto(report);
    }

    public async Task<ReportDetailDto> CreateReportAsync(CreateReportDto dto)
    {
        var template = await _db.Templates.FindAsync(dto.TemplateId)
            ?? throw new NotFoundException("Template", dto.TemplateId);

        var report = new Report
        {
            PatientId = dto.PatientId,
            ProfessionalId = _tenantContext.ProfessionalId,
            SessionId = dto.SessionId,
            TemplateId = dto.TemplateId,
            ReportType = dto.ReportType,
            Status = "draft",
        };

        _db.Reports.Add(report);
        await _db.SaveChangesAsync();
        await _audit.LogAsync("create", "report", report.Id);

        return MapToDetailDto(report);
    }

    public async Task<ReportDetailDto> UpdateSectionAsync(Guid reportId, UpdateSectionDto dto)
    {
        var report = await _db.Reports.FindAsync(reportId)
            ?? throw new NotFoundException("Report", reportId);

        // Merge section edit into final_content
        var content = report.FinalContent ?? report.GeneratedContent;
        if (content != null)
        {
            var contentDict = JsonSerializer.Deserialize<Dictionary<string, object>>(content.RootElement.GetRawText())
                ?? new Dictionary<string, object>();
            contentDict[dto.SectionKey] = dto.Content;
            report.FinalContent = JsonDocument.Parse(JsonSerializer.Serialize(contentDict));
        }
        else
        {
            var newContent = new Dictionary<string, object> { [dto.SectionKey] = dto.Content };
            report.FinalContent = JsonDocument.Parse(JsonSerializer.Serialize(newContent));
        }

        report.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        await _audit.LogAsync("edit_section", "report", report.Id, new { section = dto.SectionKey });

        return MapToDetailDto(report);
    }

    public async Task<ReportDetailDto> ConfirmSectionAsync(Guid reportId, ConfirmSectionDto dto)
    {
        var report = await _db.Reports.FindAsync(reportId)
            ?? throw new NotFoundException("Report", reportId);

        var confirmed = report.SectionsConfirmed.ToList();
        if (!confirmed.Contains(dto.SectionKey))
        {
            confirmed.Add(dto.SectionKey);
            report.SectionsConfirmed = confirmed.ToArray();
        }

        report.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();

        return MapToDetailDto(report);
    }

    public async Task<ReportDetailDto> AdjustSectionAsync(Guid reportId, AdjustSectionDto dto)
    {
        var report = await _db.Reports.FindAsync(reportId)
            ?? throw new NotFoundException("Report", reportId);

        var systemPrompt = """
            Eres un asistente de redacción clínica. El usuario te proporcionará una sección de un informe
            profesional y una instrucción de ajuste. Debes devolver SOLO el texto ajustado de la sección,
            sin explicaciones ni encabezados adicionales. Mantén el mismo estilo profesional y formato.
            """;

        var userMessage = $"""
            ## Sección actual
            {dto.CurrentContent}

            ## Instrucción de ajuste
            {dto.Instruction}

            Devuelve la sección ajustada:
            """;

        var adjusted = await _llm.CompleteAsync(_models.LightModel, systemPrompt, userMessage, maxTokens: 4096);

        // Update final_content with adjusted section
        var content = report.FinalContent ?? report.GeneratedContent;
        if (content != null)
        {
            var contentDict = JsonSerializer.Deserialize<Dictionary<string, object>>(content.RootElement.GetRawText())
                ?? new Dictionary<string, object>();
            contentDict[dto.SectionKey] = adjusted;
            report.FinalContent = JsonDocument.Parse(JsonSerializer.Serialize(contentDict));
        }
        else
        {
            var newContent = new Dictionary<string, object> { [dto.SectionKey] = adjusted };
            report.FinalContent = JsonDocument.Parse(JsonSerializer.Serialize(newContent));
        }

        report.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        await _audit.LogAsync("adjust_section", "report", report.Id, new { section = dto.SectionKey });

        return MapToDetailDto(report);
    }

    public async Task DeleteReportAsync(Guid id)
    {
        var report = await _db.Reports.FindAsync(id)
            ?? throw new NotFoundException("Report", id);

        report.DeletedAt = DateTime.UtcNow;
        report.DeletedBy = _tenantContext.ProfessionalId;
        await _db.SaveChangesAsync();
        await _audit.LogAsync("delete", "report", report.Id);
    }

    private static ReportDetailDto MapToDetailDto(Report report)
    {
        return new ReportDetailDto(
            Id: report.Id,
            PatientId: report.PatientId,
            ProfessionalId: report.ProfessionalId,
            SessionId: report.SessionId,
            TemplateId: report.TemplateId,
            ReportType: report.ReportType,
            Version: report.Version,
            Status: report.Status,
            BuilderMode: report.BuilderMode,
            GeneratedContent: report.GeneratedContent,
            FinalContent: report.FinalContent,
            SectionsConfirmed: report.SectionsConfirmed,
            ValidationAnswers: report.ValidationAnswers,
            GenerationMetadata: report.GenerationMetadata,
            ExportedFileUrl: report.ExportedFileUrl,
            ExportedAt: report.ExportedAt,
            CreatedAt: report.CreatedAt,
            UpdatedAt: report.UpdatedAt
        );
    }
}
