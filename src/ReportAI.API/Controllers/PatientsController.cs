using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ReportAI.Core.DTOs;
using ReportAI.Core.Interfaces;

namespace ReportAI.API.Controllers;

[ApiController]
[Route("api/v1/patients")]
[Authorize]
public class PatientsController : ControllerBase
{
    private readonly IPatientService _patientService;

    public PatientsController(IPatientService patientService)
    {
        _patientService = patientService;
    }

    [HttpGet]
    public async Task<ActionResult<PagedResponse<PatientListDto>>> GetPatients(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        [FromQuery] string? search = null,
        [FromQuery] string? status = null,
        [FromQuery] string? diagnosis = null)
    {
        var result = await _patientService.GetPatientsAsync(page, pageSize, search, status, diagnosis);
        return Ok(result);
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ApiResponse<PatientDetailDto>>> GetPatient(Guid id)
    {
        var result = await _patientService.GetPatientByIdAsync(id);
        return Ok(new ApiResponse<PatientDetailDto>(result));
    }

    [HttpPost]
    public async Task<ActionResult<ApiResponse<PatientDetailDto>>> CreatePatient([FromBody] CreatePatientDto dto)
    {
        var result = await _patientService.CreatePatientAsync(dto);
        return StatusCode(201, new ApiResponse<PatientDetailDto>(result));
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<ApiResponse<PatientDetailDto>>> UpdatePatient(Guid id, [FromBody] UpdatePatientDto dto)
    {
        var result = await _patientService.UpdatePatientAsync(id, dto);
        return Ok(new ApiResponse<PatientDetailDto>(result));
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> DeletePatient(Guid id)
    {
        await _patientService.DeletePatientAsync(id);
        return NoContent();
    }
}
