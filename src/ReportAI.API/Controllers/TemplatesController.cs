using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ReportAI.Core.DTOs;
using ReportAI.Core.Interfaces;

namespace ReportAI.API.Controllers;

[ApiController]
[Route("api/v1/templates")]
[Authorize]
public class TemplatesController : ControllerBase
{
    private readonly ITemplateService _templateService;
    private readonly ITemplateInferenceService _templateInferenceService;

    public TemplatesController(ITemplateService templateService, ITemplateInferenceService templateInferenceService)
    {
        _templateService = templateService;
        _templateInferenceService = templateInferenceService;
    }

    [HttpGet]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<TemplateListDto>>>> GetTemplates(
        [FromQuery] string? reportType = null,
        [FromQuery] string? specialty = null)
    {
        var result = await _templateService.GetTemplatesAsync(reportType, specialty);
        return Ok(new ApiResponse<IReadOnlyList<TemplateListDto>>(result));
    }

    [HttpGet("system")]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<TemplateListDto>>>> GetSystemTemplates()
    {
        var result = await _templateService.GetSystemTemplatesAsync();
        return Ok(new ApiResponse<IReadOnlyList<TemplateListDto>>(result));
    }

    [HttpPost("infer")]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<TemplateInferenceResultDto>>>> InferTemplate(
        [FromBody] InferTemplateRequestDto dto)
    {
        var result = await _templateInferenceService.InferTemplateAsync(dto.PatientId, dto.SessionId);
        return Ok(new ApiResponse<IReadOnlyList<TemplateInferenceResultDto>>(result));
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ApiResponse<TemplateDetailDto>>> GetTemplate(Guid id)
    {
        var result = await _templateService.GetTemplateByIdAsync(id);
        return Ok(new ApiResponse<TemplateDetailDto>(result));
    }

    [HttpPost]
    public async Task<ActionResult<ApiResponse<TemplateDetailDto>>> CreateTemplate([FromBody] CreateTemplateDto dto)
    {
        var result = await _templateService.CreateTemplateAsync(dto);
        return CreatedAtAction(nameof(GetTemplate), new { id = result.Id }, new ApiResponse<TemplateDetailDto>(result));
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<ApiResponse<TemplateDetailDto>>> UpdateTemplate(Guid id, [FromBody] UpdateTemplateDto dto)
    {
        var result = await _templateService.UpdateTemplateAsync(id, dto);
        return Ok(new ApiResponse<TemplateDetailDto>(result));
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> DeleteTemplate(Guid id)
    {
        await _templateService.DeleteTemplateAsync(id);
        return NoContent();
    }

    [HttpPost("{id:guid}/duplicate")]
    public async Task<ActionResult<ApiResponse<TemplateDetailDto>>> DuplicateTemplate(Guid id)
    {
        var result = await _templateService.DuplicateTemplateAsync(id);
        return CreatedAtAction(nameof(GetTemplate), new { id = result.Id }, new ApiResponse<TemplateDetailDto>(result));
    }

    [HttpPost("{id:guid}/customize")]
    public async Task<ActionResult<ApiResponse<TemplateDetailDto>>> CustomizeTemplate(Guid id)
    {
        var result = await _templateService.CustomizeSystemTemplateAsync(id);
        return CreatedAtAction(nameof(GetTemplate), new { id = result.Id }, new ApiResponse<TemplateDetailDto>(result));
    }

    [HttpPost("{id:guid}/reset")]
    public async Task<ActionResult<ApiResponse<TemplateDetailDto>>> ResetTemplate(Guid id)
    {
        var result = await _templateService.ResetToSystemTemplateAsync(id);
        return Ok(new ApiResponse<TemplateDetailDto>(result));
    }
}
