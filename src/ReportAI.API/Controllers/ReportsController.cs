using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ReportAI.Core.DTOs;
using ReportAI.Core.Interfaces;

namespace ReportAI.API.Controllers;

[ApiController]
[Route("api/v1/reports")]
[Authorize]
public class ReportsController : ControllerBase
{
    private readonly IReportService _reportService;

    public ReportsController(IReportService reportService)
    {
        _reportService = reportService;
    }

    [HttpGet]
    public async Task<ActionResult<PagedResponse<ReportListDto>>> GetReports(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        [FromQuery] string? status = null,
        [FromQuery] Guid? patientId = null)
    {
        var result = await _reportService.GetReportsAsync(page, pageSize, status, patientId);
        return Ok(result);
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ApiResponse<ReportDetailDto>>> GetReport(Guid id)
    {
        var result = await _reportService.GetReportByIdAsync(id);
        return Ok(new ApiResponse<ReportDetailDto>(result));
    }

    [HttpPost]
    public async Task<ActionResult<ApiResponse<ReportDetailDto>>> CreateReport([FromBody] CreateReportDto dto)
    {
        var result = await _reportService.CreateReportAsync(dto);
        return StatusCode(201, new ApiResponse<ReportDetailDto>(result));
    }

    [HttpPut("{id:guid}/sections")]
    public async Task<ActionResult<ApiResponse<ReportDetailDto>>> UpdateSection(Guid id, [FromBody] UpdateSectionDto dto)
    {
        var result = await _reportService.UpdateSectionAsync(id, dto);
        return Ok(new ApiResponse<ReportDetailDto>(result));
    }

    [HttpPost("{id:guid}/sections/confirm")]
    public async Task<ActionResult<ApiResponse<ReportDetailDto>>> ConfirmSection(Guid id, [FromBody] ConfirmSectionDto dto)
    {
        var result = await _reportService.ConfirmSectionAsync(id, dto);
        return Ok(new ApiResponse<ReportDetailDto>(result));
    }

    [HttpPost("{id:guid}/sections/adjust")]
    public async Task<ActionResult<ApiResponse<ReportDetailDto>>> AdjustSection(Guid id, [FromBody] AdjustSectionDto dto)
    {
        var result = await _reportService.AdjustSectionAsync(id, dto);
        return Ok(new ApiResponse<ReportDetailDto>(result));
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> DeleteReport(Guid id)
    {
        await _reportService.DeleteReportAsync(id);
        return NoContent();
    }
}
