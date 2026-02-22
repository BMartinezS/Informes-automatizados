using Hangfire;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using ReportAI.Core.Exceptions;
using ReportAI.Core.Interfaces;
using ReportAI.Infrastructure.Data;

namespace ReportAI.Infrastructure.Services;

public class GenerationQueryService : IGenerationQueryService
{
    private readonly AppDbContext _db;
    private readonly ITenantContext _tenantContext;
    private readonly IBackgroundJobClient _backgroundJobs;
    private readonly IStorageService _storage;
    private readonly IAuditService _audit;
    private readonly IConfiguration _config;

    public GenerationQueryService(
        AppDbContext db,
        ITenantContext tenantContext,
        IBackgroundJobClient backgroundJobs,
        IStorageService storage,
        IAuditService audit,
        IConfiguration config)
    {
        _db = db;
        _tenantContext = tenantContext;
        _backgroundJobs = backgroundJobs;
        _storage = storage;
        _audit = audit;
        _config = config;
    }

    public async Task<string> EnqueueGenerationAsync(Guid reportId)
    {
        var report = await _db.Reports.FindAsync(reportId)
            ?? throw new NotFoundException("Report", reportId);

        // Tenant validation
        if (report.TenantId != _tenantContext.TenantId)
            throw new ForbiddenException("No tiene acceso a este informe");

        // Idempotency: check for existing active job before enqueuing
        var existingJob = await _db.GenerationJobs
            .Where(j => j.ReportId == reportId && (j.Status == "processing" || j.Status == "queued"))
            .FirstOrDefaultAsync();

        if (existingJob != null)
            return existingJob.Id.ToString();

        var hangfireJobId = _backgroundJobs.Enqueue<IGenerationPipelineService>(
            pipeline => pipeline.StartGenerationAsync(reportId, CancellationToken.None));

        await _audit.LogAsync("generate", "report", reportId);

        return hangfireJobId;
    }

    public async Task<GenerationStatusDto> GetGenerationStatusAsync(Guid reportId)
    {
        // Verify report belongs to tenant via query filter
        var reportExists = await _db.Reports.AnyAsync(r => r.Id == reportId);
        if (!reportExists)
            throw new NotFoundException("Report", reportId);

        var job = await _db.GenerationJobs
            .Where(j => j.ReportId == reportId && j.TenantId == _tenantContext.TenantId)
            .OrderByDescending(j => j.CreatedAt)
            .FirstOrDefaultAsync();

        if (job == null)
            return new GenerationStatusDto(null, "none", 0, null, null, null, null);

        return new GenerationStatusDto(
            job.Id,
            job.Status,
            job.CurrentStep,
            job.StepsCompleted,
            job.ErrorLog,
            job.StartedAt,
            job.CompletedAt
        );
    }

    public async Task<Stream> ExportReportDocxAsync(Guid reportId)
    {
        var report = await _db.Reports.FindAsync(reportId)
            ?? throw new NotFoundException("Report", reportId);

        // Tenant validation
        if (report.TenantId != _tenantContext.TenantId)
            throw new ForbiddenException("No tiene acceso a este informe");

        if (string.IsNullOrEmpty(report.ExportedFileUrl))
            throw new DomainException("El informe no tiene un documento exportado. Genere el informe primero.", 404);

        var bucket = _config["Minio:BucketName"] ?? "reportai";
        var objectKey = $"reports/{report.TenantId}/{report.Id}/{report.Id}.docx";

        await _audit.LogAsync("export", "report", reportId);

        return await _storage.DownloadAsync(bucket, objectKey);
    }
}
