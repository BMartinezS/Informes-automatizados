namespace ReportAI.Core.Interfaces;

public interface IAudioService
{
    Task<string> UploadAudioAsync(Guid sessionId, Stream audioStream, string fileName, CancellationToken ct = default);
    Task<AudioTranscriptionResult> TranscribeAsync(Guid sessionId, CancellationToken ct = default);
    Task<string> ApplyDictionaryCorrectionAsync(string rawTranscription, string? specialty = null, Guid? tenantId = null, CancellationToken ct = default);
}

public record AudioTranscriptionResult(
    string Transcription,
    double DurationSeconds,
    TranscriptionSegment[] Segments
);

public record TranscriptionSegment(
    double Start,
    double End,
    string Text,
    double Confidence
);
