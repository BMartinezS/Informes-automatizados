using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ReportAI.Core.DTOs;
using ReportAI.Core.Interfaces;

namespace ReportAI.API.Controllers;

[ApiController]
[Route("api/v1/support")]
[Authorize]
public class SupportController : ControllerBase
{
    private readonly ISupportService _supportService;

    public SupportController(ISupportService supportService)
    {
        _supportService = supportService;
    }

    [HttpGet("tickets")]
    public async Task<ActionResult<PagedResponse<SupportTicketDto>>> GetTickets(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        [FromQuery] string? status = null)
    {
        var result = await _supportService.GetTicketsAsync(page, pageSize, status);
        return Ok(result);
    }

    [HttpGet("tickets/{id:guid}")]
    public async Task<ActionResult<ApiResponse<SupportTicketDto>>> GetTicket(Guid id)
    {
        var result = await _supportService.GetTicketByIdAsync(id);
        return Ok(new ApiResponse<SupportTicketDto>(result));
    }

    [HttpPost("tickets")]
    public async Task<ActionResult<ApiResponse<SupportTicketDto>>> CreateTicket([FromBody] CreateSupportTicketDto dto)
    {
        var result = await _supportService.CreateTicketAsync(dto);
        return StatusCode(201, new ApiResponse<SupportTicketDto>(result));
    }
}
