using System.Net;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using ReportAI.Core.Interfaces;

namespace ReportAI.Infrastructure.ExternalServices;

public class MinioStorageService : IStorageService
{
    private readonly HttpClient _http;
    private readonly string _endpoint;
    private readonly string _accessKey;
    private readonly string _secretKey;
    private readonly ILogger<MinioStorageService> _logger;

    public MinioStorageService(HttpClient http, IConfiguration config, ILogger<MinioStorageService> logger)
    {
        _http = http;
        _logger = logger;
        _endpoint = config["Minio:Endpoint"] ?? "localhost:9000";
        _accessKey = config["Minio:AccessKey"] ?? "minioadmin";
        _secretKey = config["Minio:SecretKey"] ?? "minioadmin";
        _http.BaseAddress = new Uri($"http://{_endpoint}");
    }

    public async Task<string> UploadAsync(string bucket, string key, Stream stream, string contentType, CancellationToken ct = default)
    {
        // Ensure bucket exists
        await EnsureBucketAsync(bucket, ct);

        var content = new StreamContent(stream);
        content.Headers.ContentType = new System.Net.Http.Headers.MediaTypeHeaderValue(contentType);

        var request = new HttpRequestMessage(HttpMethod.Put, $"/{bucket}/{key}")
        {
            Content = content
        };

        // Basic auth for MinIO
        var credentials = Convert.ToBase64String(System.Text.Encoding.UTF8.GetBytes($"{_accessKey}:{_secretKey}"));
        request.Headers.Authorization = new System.Net.Http.Headers.AuthenticationHeaderValue("Basic", credentials);

        var response = await _http.SendAsync(request, ct);
        response.EnsureSuccessStatusCode();

        _logger.LogInformation("Uploaded {Key} to {Bucket}", key, bucket);
        return $"http://{_endpoint}/{bucket}/{key}";
    }

    public async Task<Stream> DownloadAsync(string bucket, string key, CancellationToken ct = default)
    {
        var response = await _http.GetAsync($"/{bucket}/{key}", ct);
        response.EnsureSuccessStatusCode();
        return await response.Content.ReadAsStreamAsync(ct);
    }

    public async Task DeleteAsync(string bucket, string key, CancellationToken ct = default)
    {
        var request = new HttpRequestMessage(HttpMethod.Delete, $"/{bucket}/{key}");
        var credentials = Convert.ToBase64String(System.Text.Encoding.UTF8.GetBytes($"{_accessKey}:{_secretKey}"));
        request.Headers.Authorization = new System.Net.Http.Headers.AuthenticationHeaderValue("Basic", credentials);

        var response = await _http.SendAsync(request, ct);
        if (response.StatusCode != HttpStatusCode.NoContent && response.StatusCode != HttpStatusCode.NotFound)
            response.EnsureSuccessStatusCode();

        _logger.LogInformation("Deleted {Key} from {Bucket}", key, bucket);
    }

    public Task<string> GetPresignedUrlAsync(string bucket, string key, TimeSpan expiry, CancellationToken ct = default)
    {
        // Simple URL for development - in production would use proper presigned URLs
        return Task.FromResult($"http://{_endpoint}/{bucket}/{key}");
    }

    public async Task<bool> BucketExistsAsync(string bucket, CancellationToken ct = default)
    {
        try
        {
            var response = await _http.SendAsync(new HttpRequestMessage(HttpMethod.Head, $"/{bucket}"), ct);
            return response.IsSuccessStatusCode;
        }
        catch
        {
            return false;
        }
    }

    private async Task EnsureBucketAsync(string bucket, CancellationToken ct)
    {
        try
        {
            var request = new HttpRequestMessage(HttpMethod.Put, $"/{bucket}");
            var credentials = Convert.ToBase64String(System.Text.Encoding.UTF8.GetBytes($"{_accessKey}:{_secretKey}"));
            request.Headers.Authorization = new System.Net.Http.Headers.AuthenticationHeaderValue("Basic", credentials);
            await _http.SendAsync(request, ct);
        }
        catch
        {
            // Bucket may already exist
        }
    }
}
