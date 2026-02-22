using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using ReportAI.Core.Exceptions;
using ReportAI.Core.Interfaces;
using ReportAI.Infrastructure.Data;
using ReportAI.Infrastructure.ExternalServices;

namespace ReportAI.Infrastructure.Services;

public class AudioService : IAudioService
{
    private readonly AppDbContext _db;
    private readonly IStorageService _storage;
    private readonly WhisperClient _whisper;
    private readonly IEncryptionService _encryption;
    private readonly ILogger<AudioService> _logger;

    private const string AudioBucket = "reportai-audio";

    public AudioService(
        AppDbContext db,
        IStorageService storage,
        WhisperClient whisper,
        IEncryptionService encryption,
        ILogger<AudioService> logger)
    {
        _db = db;
        _storage = storage;
        _whisper = whisper;
        _encryption = encryption;
        _logger = logger;
    }

    public async Task<string> UploadAudioAsync(Guid sessionId, Stream audioStream, string fileName, CancellationToken ct = default)
    {
        var session = await _db.Sessions.FindAsync(new object[] { sessionId }, ct)
            ?? throw new NotFoundException("Session", sessionId);

        var key = $"sessions/{sessionId}/{Guid.NewGuid()}/{fileName}";
        var url = await _storage.UploadAsync(AudioBucket, key, audioStream, "audio/wav", ct);

        session.AudioUrl = url;
        session.InputMode = session.InputMode == "text" ? "mixed" : session.InputMode == "audio" ? "audio" : "mixed";
        await _db.SaveChangesAsync(ct);

        _logger.LogInformation("Audio uploaded for session {SessionId}", sessionId);
        return url;
    }

    public async Task<AudioTranscriptionResult> TranscribeAsync(Guid sessionId, CancellationToken ct = default)
    {
        var session = await _db.Sessions.FindAsync(new object[] { sessionId }, ct)
            ?? throw new NotFoundException("Session", sessionId);

        if (string.IsNullOrEmpty(session.AudioUrl))
            throw new DomainException("La sesion no tiene audio asociado", 400);

        // Download audio from storage
        var audioKey = new Uri(session.AudioUrl).AbsolutePath.TrimStart('/');
        var bucket = audioKey.Split('/')[0];
        var key = string.Join('/', audioKey.Split('/').Skip(1));
        using var audioStream = await _storage.DownloadAsync(bucket, key, ct);

        // Transcribe with Whisper
        var whisperResult = await _whisper.TranscribeAsync(audioStream, "audio.wav", ct);

        // Convert segments with confidence
        var segments = whisperResult.Segments.Select(s => new TranscriptionSegment(
            s.Start,
            s.End,
            s.Text,
            Math.Exp(s.AvgLogprob) // Convert log probability to confidence 0-1
        )).ToArray();

        // Apply dictionary correction
        var corrected = await ApplyDictionaryCorrectionAsync(whisperResult.Text, ct: ct);

        // Store encrypted transcription
        session.Transcription = _encryption.Encrypt(corrected);
        session.TranscriptionReviewed = false;
        await _db.SaveChangesAsync(ct);

        return new AudioTranscriptionResult(corrected, whisperResult.Duration, segments);
    }

    public async Task<string> ApplyDictionaryCorrectionAsync(string rawTranscription, string? specialty = null, Guid? tenantId = null, CancellationToken ct = default)
    {
        // Get relevant dictionary terms
        var query = _db.Set<ReportAI.Core.Entities.ClinicalDictionary>()
            .Where(d => d.Active);

        if (tenantId.HasValue)
            query = query.Where(d => d.TenantId == null || d.TenantId == tenantId);
        else
            query = query.Where(d => d.TenantId == null);

        if (!string.IsNullOrWhiteSpace(specialty))
            query = query.Where(d => d.SpecialtyTags.Contains(specialty));

        var terms = await query.ToListAsync(ct);

        var corrected = rawTranscription;
        foreach (var term in terms)
        {
            foreach (var variant in term.PhoneticVariants)
            {
                if (!string.IsNullOrWhiteSpace(variant) && corrected.Contains(variant, StringComparison.OrdinalIgnoreCase))
                {
                    corrected = corrected.Replace(variant, term.Term, StringComparison.OrdinalIgnoreCase);
                }
            }
        }

        return corrected;
    }
}
