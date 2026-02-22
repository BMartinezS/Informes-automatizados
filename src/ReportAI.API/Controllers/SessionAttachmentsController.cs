using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ReportAI.Core.DTOs;
using ReportAI.Core.Entities;
using ReportAI.Core.Interfaces;
using ReportAI.Infrastructure.Data;

namespace ReportAI.API.Controllers;

[ApiController]
[Route("api/v1/sessions/{sessionId:guid}/attachments")]
[Authorize]
public class SessionAttachmentsController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly IStorageService _storage;
    private readonly ITenantContext _tenantContext;

    private const string Bucket = "attachments";
    private const long MaxFileSizeBytes = 10 * 1024 * 1024; // 10MB

    private static readonly HashSet<string> AllowedMimeTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        "application/pdf",
        "image/jpeg",
        "image/png",
        "image/webp"
    };

    public SessionAttachmentsController(
        AppDbContext db,
        IStorageService storage,
        ITenantContext tenantContext)
    {
        _db = db;
        _storage = storage;
        _tenantContext = tenantContext;
    }

    /// <summary>
    /// Upload an attachment to a session (max 10MB, pdf/jpg/png/webp).
    /// </summary>
    [HttpPost]
    [RequestSizeLimit(11_000_000)]
    public async Task<ActionResult<ApiResponse<UploadAttachmentResult>>> Upload(
        Guid sessionId,
        IFormFile file,
        [FromForm] string? description,
        CancellationToken ct)
    {
        if (file == null || file.Length == 0)
            return BadRequest(new ApiResponse<UploadAttachmentResult>(null, "Archivo es requerido."));

        if (file.Length > MaxFileSizeBytes)
            return BadRequest(new ApiResponse<UploadAttachmentResult>(null, "El archivo excede 10MB."));

        if (!AllowedMimeTypes.Contains(file.ContentType))
            return BadRequest(new ApiResponse<UploadAttachmentResult>(null, "Tipo de archivo no permitido. Use PDF, JPG, PNG o WebP."));

        var session = await _db.Sessions.FirstOrDefaultAsync(s => s.Id == sessionId, ct);
        if (session == null)
            return NotFound(new ApiResponse<UploadAttachmentResult>(null, "Sesion no encontrada."));

        var tenantId = _tenantContext.TenantId;
        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        var storageKey = $"attachments/{tenantId}/{sessionId}/{Guid.NewGuid()}{ext}";

        await using var stream = file.OpenReadStream();
        await _storage.UploadAsync(Bucket, storageKey, stream, file.ContentType, ct);

        var fileType = file.ContentType.StartsWith("image/") ? "image" :
                       file.ContentType == "application/pdf" ? "pdf" : "other";

        var attachment = new SessionAttachment
        {
            SessionId = sessionId,
            ProfessionalId = session.ProfessionalId,
            FileName = file.FileName,
            FileType = fileType,
            MimeType = file.ContentType,
            FileSizeBytes = file.Length,
            StorageKey = storageKey,
            Description = description,
        };

        _db.SessionAttachments.Add(attachment);
        await _db.SaveChangesAsync(ct);

        var url = await _storage.GetPresignedUrlAsync(Bucket, storageKey, TimeSpan.FromHours(1), ct);

        return StatusCode(201, new ApiResponse<UploadAttachmentResult>(
            new UploadAttachmentResult(attachment.Id, attachment.FileName, attachment.FileType, url)));
    }

    /// <summary>
    /// List attachments for a session with presigned URLs.
    /// </summary>
    [HttpGet]
    public async Task<ActionResult<ApiResponse<AttachmentSummary[]>>> List(
        Guid sessionId,
        CancellationToken ct)
    {
        var attachments = await _db.SessionAttachments
            .Where(a => a.SessionId == sessionId)
            .OrderByDescending(a => a.CreatedAt)
            .ToListAsync(ct);

        var summaries = new List<AttachmentSummary>();
        foreach (var a in attachments)
        {
            var url = await _storage.GetPresignedUrlAsync(Bucket, a.StorageKey, TimeSpan.FromHours(1), ct);
            summaries.Add(new AttachmentSummary(
                a.Id, a.FileName, a.FileType, a.MimeType, a.FileSizeBytes, a.Description, url, a.CreatedAt));
        }

        return Ok(new ApiResponse<AttachmentSummary[]>(summaries.ToArray()));
    }

    /// <summary>
    /// Delete an attachment.
    /// </summary>
    [HttpDelete("{id:guid}")]
    public async Task<ActionResult<ApiResponse<object>>> Delete(
        Guid sessionId,
        Guid id,
        CancellationToken ct)
    {
        var attachment = await _db.SessionAttachments
            .FirstOrDefaultAsync(a => a.Id == id && a.SessionId == sessionId, ct);

        if (attachment == null)
            return NotFound(new ApiResponse<object>(null, "Adjunto no encontrado."));

        await _storage.DeleteAsync(Bucket, attachment.StorageKey, ct);
        _db.SessionAttachments.Remove(attachment);
        await _db.SaveChangesAsync(ct);

        return Ok(new ApiResponse<object>(new { deleted = true }));
    }

    /// <summary>
    /// Get a presigned URL for a specific attachment.
    /// </summary>
    [HttpGet("{id:guid}/url")]
    public async Task<ActionResult<ApiResponse<object>>> GetUrl(
        Guid sessionId,
        Guid id,
        CancellationToken ct)
    {
        var attachment = await _db.SessionAttachments
            .FirstOrDefaultAsync(a => a.Id == id && a.SessionId == sessionId, ct);

        if (attachment == null)
            return NotFound(new ApiResponse<object>(null, "Adjunto no encontrado."));

        var url = await _storage.GetPresignedUrlAsync(Bucket, attachment.StorageKey, TimeSpan.FromHours(1), ct);

        return Ok(new ApiResponse<object>(new { url }));
    }
}
