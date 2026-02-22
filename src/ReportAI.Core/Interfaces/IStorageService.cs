namespace ReportAI.Core.Interfaces;

public interface IStorageService
{
    Task<string> UploadAsync(string bucket, string key, Stream stream, string contentType, CancellationToken ct = default);
    Task<Stream> DownloadAsync(string bucket, string key, CancellationToken ct = default);
    Task DeleteAsync(string bucket, string key, CancellationToken ct = default);
    Task<string> GetPresignedUrlAsync(string bucket, string key, TimeSpan expiry, CancellationToken ct = default);
    Task<bool> BucketExistsAsync(string bucket, CancellationToken ct = default);
}
