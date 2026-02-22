using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using ReportAI.Core.DTOs;
using ReportAI.Core.Interfaces;

namespace ReportAI.API.Controllers;

[ApiController]
[Route("api/v1")]
[Authorize]
public class ReportBuilderController : ControllerBase
{
    private readonly ISectionGenerationService _builderService;

    public ReportBuilderController(ISectionGenerationService builderService)
    {
        _builderService = builderService;
    }

    /// <summary>
    /// Initialize the interactive builder: creates report, links sessions, prepares context.
    /// </summary>
    [HttpPost("reports/builder/initialize")]
    [EnableRateLimiting("generation")]
    public async Task<ActionResult<ApiResponse<BuilderInitResult>>> Initialize(
        [FromBody] InitializeBuilderDto dto,
        CancellationToken ct)
    {
        var result = await _builderService.InitializeBuilderAsync(dto, ct);
        return StatusCode(201, new ApiResponse<BuilderInitResult>(result));
    }

    /// <summary>
    /// Get the source context for the builder left panel (patient data, session notes, objectives).
    /// </summary>
    [HttpGet("reports/{id:guid}/builder/context")]
    public async Task<ActionResult<ApiResponse<BuilderContextDto>>> GetContext(
        Guid id,
        CancellationToken ct)
    {
        var result = await _builderService.GetBuilderContextAsync(id, ct);
        return Ok(new ApiResponse<BuilderContextDto>(result));
    }

    /// <summary>
    /// Generate AI content for a single section.
    /// </summary>
    [HttpPost("reports/{id:guid}/builder/section")]
    [EnableRateLimiting("generation")]
    public async Task<ActionResult<ApiResponse<SectionGenerationResult>>> GenerateSection(
        Guid id,
        [FromBody] SectionGenerationRequest request,
        CancellationToken ct)
    {
        var result = await _builderService.GenerateSectionAsync(id, request.SectionKey, ct);
        return Ok(new ApiResponse<SectionGenerationResult>(result));
    }

    /// <summary>
    /// Regenerate a section with an optional adjustment instruction.
    /// </summary>
    [HttpPost("reports/{id:guid}/builder/regenerate")]
    [EnableRateLimiting("generation")]
    public async Task<ActionResult<ApiResponse<SectionGenerationResult>>> RegenerateSection(
        Guid id,
        [FromBody] RegenerateSectionRequest request,
        CancellationToken ct)
    {
        var result = await _builderService.RegenerateSectionAsync(id, request.SectionKey, request.Instruction, ct);
        return Ok(new ApiResponse<SectionGenerationResult>(result));
    }

    /// <summary>
    /// Finalize: validate confirmed sections and prepare for export.
    /// </summary>
    [HttpPost("reports/{id:guid}/builder/finalize")]
    public async Task<ActionResult<ApiResponse<FinalizeBuilderResult>>> Finalize(
        Guid id,
        CancellationToken ct)
    {
        var result = await _builderService.FinalizeReportAsync(id, ct);
        return Ok(new ApiResponse<FinalizeBuilderResult>(result));
    }

    /// <summary>
    /// Auto-suggest sessions for a patient based on report type.
    /// </summary>
    [HttpGet("patients/{patientId:guid}/sessions/suggest")]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<SuggestedSessionDto>>>> SuggestSessions(
        Guid patientId,
        [FromQuery] string? reportType,
        CancellationToken ct)
    {
        var result = await _builderService.SuggestSessionsAsync(patientId, reportType, ct);
        return Ok(new ApiResponse<IReadOnlyList<SuggestedSessionDto>>(result));
    }
}
