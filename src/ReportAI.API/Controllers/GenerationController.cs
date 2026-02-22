using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using ReportAI.Core.DTOs;
using ReportAI.Core.Interfaces;

namespace ReportAI.API.Controllers;

[ApiController]
[Route("api/v1/reports/{reportId:guid}")]
[Authorize]
public class GenerationController : ControllerBase
{
    private readonly IGenerationQueryService _generationService;

    public GenerationController(IGenerationQueryService generationService)
    {
        _generationService = generationService;
    }

    [HttpPost("generate")]
    [EnableRateLimiting("generation")]
    public async Task<ActionResult<ApiResponse<object>>> StartGeneration(Guid reportId)
    {
        var hangfireJobId = await _generationService.EnqueueGenerationAsync(reportId);
        return Ok(new ApiResponse<object>(new { jobId = hangfireJobId, reportId }));
    }

    [HttpGet("generation-status")]
    public async Task<ActionResult<ApiResponse<GenerationStatusDto>>> GetGenerationStatus(Guid reportId)
    {
        var result = await _generationService.GetGenerationStatusAsync(reportId);
        return Ok(new ApiResponse<GenerationStatusDto>(result));
    }

    [HttpGet("export")]
    public async Task<IActionResult> ExportDocx(Guid reportId)
    {
        var stream = await _generationService.ExportReportDocxAsync(reportId);
        return File(stream, "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            $"report-{reportId}.docx");
    }
}
