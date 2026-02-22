using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ReportAI.Core.DTOs;
using ReportAI.Core.Interfaces;

namespace ReportAI.API.Controllers;

[ApiController]
[Route("api/v1/patients/{patientId:guid}/sessions")]
[Authorize]
public class SessionsController : ControllerBase
{
    private readonly ISessionService _sessionService;
    private readonly IAudioService _audioService;

    public SessionsController(ISessionService sessionService, IAudioService audioService)
    {
        _sessionService = sessionService;
        _audioService = audioService;
    }

    [HttpGet]
    public async Task<ActionResult<PagedResponse<SessionListDto>>> GetSessions(
        Guid patientId,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20)
    {
        var result = await _sessionService.GetSessionsByPatientAsync(patientId, page, pageSize);
        return Ok(result);
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ApiResponse<SessionDetailDto>>> GetSession(Guid patientId, Guid id)
    {
        var result = await _sessionService.GetSessionByIdAsync(id);
        return Ok(new ApiResponse<SessionDetailDto>(result));
    }

    [HttpPost]
    public async Task<ActionResult<ApiResponse<SessionDetailDto>>> CreateSession(
        Guid patientId,
        [FromBody] CreateSessionDto dto)
    {
        var result = await _sessionService.CreateSessionAsync(dto with { PatientId = patientId });
        return StatusCode(201, new ApiResponse<SessionDetailDto>(result));
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<ApiResponse<SessionDetailDto>>> UpdateSession(
        Guid patientId,
        Guid id,
        [FromBody] UpdateSessionDto dto)
    {
        var result = await _sessionService.UpdateSessionAsync(id, dto);
        return Ok(new ApiResponse<SessionDetailDto>(result));
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> DeleteSession(Guid patientId, Guid id)
    {
        await _sessionService.DeleteSessionAsync(id);
        return NoContent();
    }

    [HttpPost("{sessionId:guid}/objectives")]
    public async Task<ActionResult<ApiResponse<SessionObjectiveDto>>> UpsertObjective(
        Guid patientId,
        Guid sessionId,
        [FromBody] UpsertSessionObjectiveDto dto)
    {
        var result = await _sessionService.UpsertSessionObjectiveAsync(sessionId, dto);
        return Ok(new ApiResponse<SessionObjectiveDto>(result));
    }

    [HttpPost("{sessionId:guid}/instruments")]
    public async Task<ActionResult<ApiResponse<SessionInstrumentDto>>> AddInstrument(
        Guid patientId,
        Guid sessionId,
        [FromBody] CreateSessionInstrumentDto dto)
    {
        var result = await _sessionService.AddSessionInstrumentAsync(sessionId, dto);
        return StatusCode(201, new ApiResponse<SessionInstrumentDto>(result));
    }

    [HttpPost("{sessionId:guid}/audio")]
    public async Task<ActionResult<ApiResponse<object>>> UploadAudio(Guid patientId, Guid sessionId, IFormFile file)
    {
        using var stream = file.OpenReadStream();
        var url = await _audioService.UploadAudioAsync(sessionId, stream, file.FileName);
        return Ok(new ApiResponse<object>(new { audioUrl = url }));
    }

    [HttpPost("{sessionId:guid}/transcribe")]
    public async Task<ActionResult<ApiResponse<AudioTranscriptionResult>>> Transcribe(Guid patientId, Guid sessionId)
    {
        var result = await _audioService.TranscribeAsync(sessionId);
        return Ok(new ApiResponse<AudioTranscriptionResult>(result));
    }
}
