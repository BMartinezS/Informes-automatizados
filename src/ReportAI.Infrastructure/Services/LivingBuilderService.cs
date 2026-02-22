using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using ReportAI.Core.DTOs;
using ReportAI.Core.Entities;
using ReportAI.Core.Exceptions;
using ReportAI.Core.Interfaces;
using ReportAI.Infrastructure.Data;

namespace ReportAI.Infrastructure.Services;

public class LivingBuilderService : ILivingBuilderService
{
    private readonly AppDbContext _db;
    private readonly ITenantContext _tenantContext;
    private readonly IContextDataProvider _contextProvider;
    private readonly ISectionGenerationService _sectionService;
    private readonly ITiptapToDocxConverter _docxConverter;
    private readonly IStorageService _storage;
    private readonly IAuditService _audit;
    private readonly IEncryptionService _encryption;
    private readonly ILogger<LivingBuilderService> _logger;

    public LivingBuilderService(
        AppDbContext db,
        ITenantContext tenantContext,
        IContextDataProvider contextProvider,
        ISectionGenerationService sectionService,
        ITiptapToDocxConverter docxConverter,
        IStorageService storage,
        IAuditService audit,
        IEncryptionService encryption,
        ILogger<LivingBuilderService> logger)
    {
        _db = db;
        _tenantContext = tenantContext;
        _contextProvider = contextProvider;
        _sectionService = sectionService;
        _docxConverter = docxConverter;
        _storage = storage;
        _audit = audit;
        _encryption = encryption;
        _logger = logger;
    }

    public async Task<LivingBuilderInitResult> InitializeAsync(InitializeBuilderDto dto, CancellationToken ct = default)
    {
        var template = await _db.Templates.FindAsync([dto.TemplateId], ct)
            ?? throw new NotFoundException("Template", dto.TemplateId);

        var report = new Report
        {
            PatientId = dto.PatientId,
            ProfessionalId = _tenantContext.ProfessionalId,
            SessionId = dto.SessionIds.Length == 1 ? dto.SessionIds[0] : null,
            TemplateId = dto.TemplateId,
            ReportType = dto.ReportType,
            Status = "draft",
            BuilderMode = "document",
            ContentFormat = "document",
        };

        _db.Reports.Add(report);
        await _db.SaveChangesAsync(ct);

        // Link sessions (after report is persisted so FK is satisfied)
        for (var i = 0; i < dto.SessionIds.Length; i++)
        {
            _db.ReportSessions.Add(new ReportSession
            {
                ReportId = report.Id,
                SessionId = dto.SessionIds[i],
                SortOrder = i,
            });
        }

        await _db.SaveChangesAsync(ct);
        await _audit.LogAsync("create", "report", report.Id, new { builderMode = "document", sessionCount = dto.SessionIds.Length });

        // Prepare context bundle and store in builder_state
        var contextBundle = await _contextProvider.GetContextBundleForSessionsAsync(report.Id, dto.SessionIds, ct);
        report.BuilderState = contextBundle;
        await _db.SaveChangesAsync(ct);

        return new LivingBuilderInitResult(report.Id, "document");
    }

    public async Task<DocumentContentDto> GetContentAsync(Guid reportId, CancellationToken ct = default)
    {
        var report = await _db.Reports.FindAsync([reportId], ct)
            ?? throw new NotFoundException("Report", reportId);

        var content = report.DocumentContent ?? JsonDocument.Parse("""{"type":"doc","content":[{"type":"paragraph"}]}""");
        return new DocumentContentDto(content, report.UpdatedAt);
    }

    public async Task SaveContentAsync(Guid reportId, SaveDocumentContentDto dto, CancellationToken ct = default)
    {
        var report = await _db.Reports.FindAsync([reportId], ct)
            ?? throw new NotFoundException("Report", reportId);

        report.DocumentContent = dto.Content;
        report.PlainTextContent = dto.PlainText;
        report.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(ct);
    }

    public async Task<BuilderContextDto> GetContextAsync(Guid reportId, CancellationToken ct = default)
    {
        // Reuse the section generation service's context method
        return await _sectionService.GetBuilderContextAsync(reportId, ct);
    }

    public async Task<FinalizeBuilderResult> FinalizeAsync(Guid reportId, CancellationToken ct = default)
    {
        var report = await _db.Reports
            .Include(r => r.Patient)
            .FirstOrDefaultAsync(r => r.Id == reportId, ct)
            ?? throw new NotFoundException("Report", reportId);

        var issues = new List<string>();

        // Validate content exists
        if (report.DocumentContent == null)
        {
            issues.Add("No hay contenido en el documento.");
            return new FinalizeBuilderResult(false, issues.ToArray(), null);
        }

        var plainText = report.PlainTextContent ?? "";
        if (string.IsNullOrWhiteSpace(plainText) || plainText.Length < 50)
        {
            issues.Add("El documento tiene contenido insuficiente (mínimo 50 caracteres).");
        }

        if (issues.Count > 0)
        {
            return new FinalizeBuilderResult(false, issues.ToArray(), null);
        }

        // Generate DOCX from TipTap JSON
        try
        {
            var patientInitials = report.Patient?.Initials ?? "";
            var title = $"{report.ReportType} — {patientInitials}";
            var docxBytes = _docxConverter.Convert(report.DocumentContent, title, patientInitials);

            // Upload to storage
            var key = $"reports/{reportId}/informe_{DateTime.UtcNow:yyyyMMdd_HHmmss}.docx";
            using var stream = new MemoryStream(docxBytes);
            var fileUrl = await _storage.UploadAsync("documents", key, stream, "application/vnd.openxmlformats-officedocument.wordprocessingml.document", ct);

            report.ExportedFileUrl = fileUrl;
            report.ExportedAt = DateTime.UtcNow;
            report.Status = "confirmed";
            report.UpdatedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync(ct);

            await _audit.LogAsync("finalize", "report", reportId, new { builderMode = "document", format = "docx" });

            return new FinalizeBuilderResult(true, [], fileUrl);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to generate DOCX for report {ReportId}", reportId);
            issues.Add("Error al generar el documento DOCX. Intente nuevamente.");
            return new FinalizeBuilderResult(false, issues.ToArray(), null);
        }
    }
}
