using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using ReportAI.Core.DTOs;
using ReportAI.Core.Interfaces;

namespace ReportAI.API.Controllers;

[ApiController]
[Route("api/v1")]
[Authorize]
public class LivingBuilderController : ControllerBase
{
    private readonly ILivingBuilderService _livingBuilder;
    private readonly IInlineAiService _inlineAi;
    private readonly IEmbeddingService _embeddingService;
    private readonly ITenantContext _tenantContext;

    public LivingBuilderController(
        ILivingBuilderService livingBuilder,
        IInlineAiService inlineAi,
        IEmbeddingService embeddingService,
        ITenantContext tenantContext)
    {
        _livingBuilder = livingBuilder;
        _inlineAi = inlineAi;
        _embeddingService = embeddingService;
        _tenantContext = tenantContext;
    }

    /// <summary>
    /// Initialize a living builder report: creates report with ContentFormat="document".
    /// </summary>
    [HttpPost("reports/living/initialize")]
    [EnableRateLimiting("generation")]
    public async Task<ActionResult<ApiResponse<LivingBuilderInitResult>>> Initialize(
        [FromBody] InitializeBuilderDto dto,
        CancellationToken ct)
    {
        var result = await _livingBuilder.InitializeAsync(dto, ct);
        return StatusCode(201, new ApiResponse<LivingBuilderInitResult>(result));
    }

    /// <summary>
    /// Get the TipTap document JSON content.
    /// </summary>
    [HttpGet("reports/{id:guid}/living/content")]
    public async Task<ActionResult<ApiResponse<DocumentContentDto>>> GetContent(
        Guid id,
        CancellationToken ct)
    {
        var result = await _livingBuilder.GetContentAsync(id, ct);
        return Ok(new ApiResponse<DocumentContentDto>(result));
    }

    /// <summary>
    /// Save TipTap JSON content (autosave).
    /// </summary>
    [HttpPut("reports/{id:guid}/living/content")]
    public async Task<ActionResult<ApiResponse<object>>> SaveContent(
        Guid id,
        [FromBody] SaveDocumentContentDto dto,
        CancellationToken ct)
    {
        await _livingBuilder.SaveContentAsync(id, dto, ct);
        return Ok(new ApiResponse<object>(new { saved = true }));
    }

    /// <summary>
    /// Get the builder context (patient data, sessions, objectives) for the smart context panel.
    /// </summary>
    [HttpGet("reports/{id:guid}/living/context")]
    public async Task<ActionResult<ApiResponse<BuilderContextDto>>> GetContext(
        Guid id,
        CancellationToken ct)
    {
        var result = await _livingBuilder.GetContextAsync(id, ct);
        return Ok(new ApiResponse<BuilderContextDto>(result));
    }

    /// <summary>
    /// Finalize: validate content and generate DOCX from TipTap JSON.
    /// </summary>
    [HttpPost("reports/{id:guid}/living/finalize")]
    public async Task<ActionResult<ApiResponse<FinalizeBuilderResult>>> Finalize(
        Guid id,
        CancellationToken ct)
    {
        var result = await _livingBuilder.FinalizeAsync(id, ct);
        return Ok(new ApiResponse<FinalizeBuilderResult>(result));
    }

    /// <summary>
    /// Upload an image for the living builder editor (max 5MB).
    /// Returns a presigned URL for display.
    /// </summary>
    [HttpPost("reports/{id:guid}/living/upload-image")]
    [RequestSizeLimit(6_000_000)]
    public async Task<ActionResult<ApiResponse<UploadImageResult>>> UploadImage(
        Guid id,
        IFormFile file,
        CancellationToken ct)
    {
        if (file == null || file.Length == 0)
            return BadRequest(new ApiResponse<UploadImageResult>(null, "Archivo es requerido."));

        if (file.Length > 5 * 1024 * 1024)
            return BadRequest(new ApiResponse<UploadImageResult>(null, "La imagen excede 5MB."));

        var allowedTypes = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
        {
            "image/jpeg", "image/png", "image/webp"
        };

        if (!allowedTypes.Contains(file.ContentType))
            return BadRequest(new ApiResponse<UploadImageResult>(null, "Solo se permiten JPG, PNG o WebP."));

        var tenantId = _tenantContext.TenantId;
        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        var storageKey = $"editor-images/{tenantId}/{id}/{Guid.NewGuid()}{ext}";

        await using var stream = file.OpenReadStream();
        var storageService = HttpContext.RequestServices.GetRequiredService<IStorageService>();
        await storageService.UploadAsync("attachments", storageKey, stream, file.ContentType, ct);

        var url = await storageService.GetPresignedUrlAsync("attachments", storageKey, TimeSpan.FromDays(7), ct);

        return Ok(new ApiResponse<UploadImageResult>(new UploadImageResult(url)));
    }

    // --- Context search ---

    /// <summary>
    /// Search patient context by semantic similarity (RAG).
    /// </summary>
    [HttpGet("patients/{patientId:guid}/context/search")]
    public async Task<ActionResult<ApiResponse<ContextSearchResponse>>> SearchContext(
        Guid patientId,
        [FromQuery] string query,
        [FromQuery] int limit = 5,
        CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(query))
            return BadRequest(new ApiResponse<ContextSearchResponse>(null, "Query es requerido."));

        var tenantId = _tenantContext.TenantId;
        var allResults = new List<ContextSearchResult>();

        // Search across all source types
        var sourceTypes = new[] { "session_notes", "instrument_result", "objective", "report_section" };
        foreach (var sourceType in sourceTypes)
        {
            var embedResults = await _embeddingService.SearchAsync(tenantId, patientId, sourceType, query, limit, ct);
            foreach (var r in embedResults)
            {
                var sessionDate = r.Metadata?.RootElement.TryGetProperty("session_date", out var sd) == true ? sd.GetString() : null;
                var instrumentName = r.Metadata?.RootElement.TryGetProperty("instrument_name", out var iname) == true ? iname.GetString() : null;

                allResults.Add(new ContextSearchResult(
                    r.SourceType, r.ContentText, r.Similarity, r.Metadata, sessionDate, instrumentName));
            }
        }

        // Sort by similarity descending, take top results
        var sorted = allResults
            .OrderByDescending(r => r.Similarity ?? 0)
            .Take(limit)
            .ToArray();

        return Ok(new ApiResponse<ContextSearchResponse>(new ContextSearchResponse(sorted, query)));
    }

    // --- AI endpoints ---

    /// <summary>
    /// Process an inline AI action (expand/summarize/reformulate/clinify) on selected text.
    /// </summary>
    [HttpPost("reports/{id:guid}/ai/inline")]
    [EnableRateLimiting("generation")]
    public async Task<ActionResult<ApiResponse<InlineAiResponse>>> InlineAi(
        Guid id,
        [FromBody] InlineAiRequest request,
        CancellationToken ct)
    {
        var result = await _inlineAi.ProcessInlineAsync(id, request, ct);
        return Ok(new ApiResponse<InlineAiResponse>(result));
    }

    /// <summary>
    /// Generate a paragraph based on an instruction, using patient context.
    /// </summary>
    [HttpPost("reports/{id:guid}/ai/generate-paragraph")]
    [EnableRateLimiting("generation")]
    public async Task<ActionResult<ApiResponse<InlineAiResponse>>> GenerateParagraph(
        Guid id,
        [FromBody] GenerateParagraphRequest request,
        CancellationToken ct)
    {
        var result = await _inlineAi.GenerateParagraphAsync(id, request, ct);
        return Ok(new ApiResponse<InlineAiResponse>(result));
    }

    /// <summary>
    /// Autocomplete: suggest 1-2 sentences based on the text before the cursor.
    /// </summary>
    [HttpPost("reports/{id:guid}/ai/complete")]
    [EnableRateLimiting("generation")]
    public async Task<ActionResult<ApiResponse<AutocompleteResponse>>> Autocomplete(
        Guid id,
        [FromBody] AutocompleteRequest request,
        CancellationToken ct)
    {
        var result = await _inlineAi.AutocompleteAsync(id, request, ct);
        return Ok(new ApiResponse<AutocompleteResponse>(result));
    }
}
