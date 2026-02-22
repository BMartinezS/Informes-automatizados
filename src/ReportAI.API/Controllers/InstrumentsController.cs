using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ReportAI.Core.DTOs;
using ReportAI.Core.Interfaces;

namespace ReportAI.API.Controllers;

[ApiController]
[Route("api/v1/instruments")]
[Authorize]
public class InstrumentsController : ControllerBase
{
    private readonly IInstrumentService _instrumentService;

    public InstrumentsController(IInstrumentService instrumentService)
    {
        _instrumentService = instrumentService;
    }

    [HttpGet]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<InstrumentListDto>>>> GetInstruments(
        [FromQuery] string? specialty = null)
    {
        var result = await _instrumentService.GetInstrumentsAsync(specialty);
        return Ok(new ApiResponse<IReadOnlyList<InstrumentListDto>>(result));
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ApiResponse<InstrumentDetailDto>>> GetInstrument(Guid id)
    {
        var result = await _instrumentService.GetInstrumentByIdAsync(id);
        return Ok(new ApiResponse<InstrumentDetailDto>(result));
    }
}
