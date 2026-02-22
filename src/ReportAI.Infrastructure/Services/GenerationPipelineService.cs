using System.Diagnostics;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using ReportAI.Core.Entities;
using ReportAI.Core.Interfaces;
using ReportAI.Infrastructure.Data;

namespace ReportAI.Infrastructure.Services;

public class GenerationPipelineService : IGenerationPipelineService
{
    private readonly AppDbContext _db;
    private readonly IGenerationNotifier _notifier;
    private readonly IEnumerable<IPipelineStep> _steps;
    private readonly IStorageService _storage;
    private readonly IConfiguration _config;
    private readonly ILogger<GenerationPipelineService> _logger;

    public GenerationPipelineService(
        AppDbContext db,
        IGenerationNotifier notifier,
        IEnumerable<IPipelineStep> steps,
        IStorageService storage,
        IConfiguration config,
        ILogger<GenerationPipelineService> logger)
    {
        _db = db;
        _notifier = notifier;
        _steps = steps.OrderBy(s => s.StepNumber);
        _storage = storage;
        _config = config;
        _logger = logger;
    }

    public async Task<Guid> StartGenerationAsync(Guid reportId, CancellationToken ct = default)
    {
        var report = await _db.Reports.IgnoreQueryFilters()
            .FirstOrDefaultAsync(r => r.Id == reportId && r.DeletedAt == null, ct)
            ?? throw new InvalidOperationException($"Report {reportId} not found");

        // Check for existing job - idempotency
        var existingJob = await _db.GenerationJobs
            .Where(j => j.ReportId == reportId)
            .OrderByDescending(j => j.CreatedAt)
            .FirstOrDefaultAsync(ct);

        if (existingJob != null)
        {
            if (existingJob.Status == "processing")
                return existingJob.Id;
            if (existingJob.Status == "completed")
                return existingJob.Id;
        }

        // Create new generation job
        var job = new GenerationJob
        {
            ReportId = reportId,
            TenantId = report.TenantId,
            ProfessionalId = report.ProfessionalId,
            Status = "processing",
            CurrentStep = 0,
            StartedAt = DateTime.UtcNow,
            StepsCompleted = JsonDocument.Parse("[]")
        };
        _db.GenerationJobs.Add(job);
        await _db.SaveChangesAsync(ct);

        // Run pipeline
        try
        {
            await RunPipelineAsync(report, job, ct);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Pipeline failed for report {ReportId}", reportId);
            job.Status = "failed";
            job.ErrorLog = JsonDocument.Parse(JsonSerializer.Serialize(new { message = ex.Message, stackTrace = ex.StackTrace }));
            report.Status = "failed";
            report.UpdatedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync(ct);
            await _notifier.GenerationFailed(reportId, "Estamos experimentando problemas técnicos. Tus notas están guardadas. Intenta generar el informe más tarde.");
        }

        return job.Id;
    }

    private async Task RunPipelineAsync(Report report, GenerationJob job, CancellationToken ct)
    {
        var input = JsonDocument.Parse(JsonSerializer.Serialize(new { reportId = report.Id }));
        var failedSteps = 0;
        var stepsCompletedList = new List<object>();

        foreach (var step in _steps)
        {
            job.CurrentStep = step.StepNumber;
            await _db.SaveChangesAsync(ct);
            await _notifier.StepStarted(report.Id, step.StepNumber, step.StepName);

            var sw = Stopwatch.StartNew();
            try
            {
                input = await step.ExecuteAsync(input, ct);
                sw.Stop();

                stepsCompletedList.Add(new
                {
                    step = step.StepNumber,
                    name = step.StepName,
                    durationMs = sw.ElapsedMilliseconds,
                    status = "completed"
                });

                await _notifier.StepCompleted(report.Id, step.StepNumber, step.StepName, sw.ElapsedMilliseconds);
            }
            catch (Exception ex)
            {
                sw.Stop();
                _logger.LogWarning(ex, "Step {StepNumber} ({StepName}) failed, trying fallback", step.StepNumber, step.StepName);

                try
                {
                    var fallbackResult = await step.FallbackAsync(input, ex, ct);
                    if (fallbackResult != null)
                    {
                        input = fallbackResult;
                        failedSteps++;

                        stepsCompletedList.Add(new
                        {
                            step = step.StepNumber,
                            name = step.StepName,
                            durationMs = sw.ElapsedMilliseconds,
                            status = "fallback",
                            error = ex.Message
                        });

                        await _notifier.StepFallback(report.Id, step.StepNumber, step.StepName, ex.Message);
                    }
                    else
                    {
                        failedSteps++;
                    }
                }
                catch (Exception fallbackEx)
                {
                    _logger.LogError(fallbackEx, "Fallback for step {StepNumber} also failed", step.StepNumber);
                    failedSteps++;

                    stepsCompletedList.Add(new
                    {
                        step = step.StepNumber,
                        name = step.StepName,
                        durationMs = sw.ElapsedMilliseconds,
                        status = "failed",
                        error = ex.Message
                    });
                }
            }

            // Abort rule: if 3 or more steps failed
            if (failedSteps >= 3)
            {
                job.Status = "failed";
                job.ErrorLog = JsonDocument.Parse(JsonSerializer.Serialize(new { message = "Pipeline aborted: 3 or more steps failed" }));
                job.StepsCompleted = JsonDocument.Parse(JsonSerializer.Serialize(stepsCompletedList));
                report.Status = "failed";
                report.UpdatedAt = DateTime.UtcNow;
                await _db.SaveChangesAsync(ct);
                await _notifier.GenerationFailed(report.Id, "Estamos experimentando problemas técnicos. Tus notas están guardadas. Intenta generar el informe más tarde.");
                return;
            }
        }

        // Pipeline completed - persist the final content
        if (input.RootElement.TryGetProperty("final_json", out var finalJson))
        {
            // Convert the sections array to a key-value content map
            var contentMap = new Dictionary<string, string>();
            if (finalJson.TryGetProperty("sections", out var sections))
            {
                foreach (var section in sections.EnumerateArray())
                {
                    var key = section.TryGetProperty("key", out var k) ? k.GetString() ?? "" : "";
                    var content = section.TryGetProperty("content", out var c) ? c.GetString() ?? "" : "";
                    if (!string.IsNullOrEmpty(key))
                        contentMap[key] = content;
                }
            }
            report.GeneratedContent = JsonDocument.Parse(JsonSerializer.Serialize(contentMap));
        }

        // Store validation answers
        if (input.RootElement.TryGetProperty("validation_result", out var validationResult))
        {
            report.ValidationAnswers = JsonDocument.Parse(validationResult.GetRawText());
        }

        // Save DOCX to storage if generation succeeded
        if (input.RootElement.TryGetProperty("document_generated", out var docGen) &&
            docGen.TryGetProperty("status", out var docStatus) &&
            docStatus.GetString() == "completed" &&
            docGen.TryGetProperty("docx_base64", out var docxB64))
        {
            try
            {
                var docxBytes = Convert.FromBase64String(docxB64.GetString() ?? "");
                var bucket = _config["Minio:BucketName"] ?? "reportai";
                var objectKey = $"reports/{report.TenantId}/{report.Id}/{report.Id}.docx";

                using var stream = new MemoryStream(docxBytes);
                var url = await _storage.UploadAsync(bucket, objectKey, stream,
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document", ct);

                report.ExportedFileUrl = url;
                report.ExportedAt = DateTime.UtcNow;
                _logger.LogInformation("DOCX saved to storage for report {ReportId}: {ObjectKey}", report.Id, objectKey);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Failed to save DOCX to storage for report {ReportId}", report.Id);
                // Non-blocking — report is still usable without the file
            }
        }

        // Calculate quality score based on generated content
        var qualityScore = CalculateQualityScore(input);

        // Store generation metadata
        report.GenerationMetadata = JsonDocument.Parse(JsonSerializer.Serialize(new
        {
            generationJobId = job.Id,
            completedAt = DateTime.UtcNow,
            stepsCompleted = stepsCompletedList,
            failedSteps,
            qualityScore = qualityScore.Score,
            qualityLevel = qualityScore.Level,
            qualitySummary = qualityScore.Summary
        }));

        report.Status = "review";
        report.UpdatedAt = DateTime.UtcNow;

        job.Status = "completed";
        job.CompletedAt = DateTime.UtcNow;
        job.StepsCompleted = JsonDocument.Parse(JsonSerializer.Serialize(stepsCompletedList));

        await _db.SaveChangesAsync(ct);
        await _notifier.GenerationComplete(report.Id);
    }

    private static (int Score, string Level, string Summary) CalculateQualityScore(JsonDocument input)
    {
        var root = input.RootElement;
        var score = 100;
        var issues = new List<string>();

        // Check final_json sections for insufficient data markers
        if (root.TryGetProperty("final_json", out var finalJson) &&
            finalJson.TryGetProperty("sections", out var sections))
        {
            var totalSections = 0;
            var emptySections = 0;

            foreach (var section in sections.EnumerateArray())
            {
                totalSections++;
                var content = section.TryGetProperty("content", out var c) ? c.GetString() ?? "" : "";
                var lower = content.ToLowerInvariant();

                if (string.IsNullOrWhiteSpace(content))
                {
                    emptySections++;
                    score -= 15;
                }
                else if (lower.Contains("datos insuficientes") || lower.Contains("complete manualmente") || lower.Contains("no hay"))
                {
                    emptySections++;
                    score -= 10;
                }
            }

            if (emptySections > 0)
                issues.Add($"{emptySections} de {totalSections} secciones con datos insuficientes");
        }
        else
        {
            score -= 30;
            issues.Add("No se generaron secciones finales");
        }

        // Check validation result
        if (root.TryGetProperty("validation_result", out var validation))
        {
            if (validation.TryGetProperty("valid", out var valid) && !valid.GetBoolean())
            {
                score -= 10;

                if (validation.TryGetProperty("issues", out var valIssues))
                {
                    var issueCount = 0;
                    foreach (var _ in valIssues.EnumerateArray()) issueCount++;
                    if (issueCount > 2) score -= 5;
                    issues.Add($"{issueCount} observaciones de validación");
                }
            }
        }

        // Check if instruments/scores were available
        if (root.TryGetProperty("instruments_applied", out var instruments))
        {
            var hasInstruments = false;
            foreach (var _ in instruments.EnumerateArray()) { hasInstruments = true; break; }
            if (!hasInstruments)
            {
                score -= 5;
                issues.Add("Sin instrumentos de evaluación aplicados");
            }
        }

        // Clamp score
        score = Math.Max(0, Math.Min(100, score));

        var level = score switch
        {
            >= 80 => "alto",
            >= 50 => "medio",
            _ => "bajo"
        };

        var summary = issues.Count == 0
            ? "Informe completo con datos suficientes."
            : string.Join(". ", issues) + ".";

        return (score, level, summary);
    }
}
