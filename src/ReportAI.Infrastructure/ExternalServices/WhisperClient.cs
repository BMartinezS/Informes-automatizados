using System.Net.Http.Headers;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using ReportAI.Core.Interfaces;

namespace ReportAI.Infrastructure.ExternalServices;

public class WhisperClient
{
    private readonly HttpClient _http;
    private readonly ILogger<WhisperClient> _logger;
    private readonly string _apiKey;

    public WhisperClient(HttpClient http, IConfiguration config, ILogger<WhisperClient> logger)
    {
        _http = http;
        _logger = logger;
        _apiKey = config["OpenAI:ApiKey"] ?? throw new InvalidOperationException("OpenAI API key not configured");
        _http.BaseAddress = new Uri("https://api.openai.com/");
        _http.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", _apiKey);
    }

    public async Task<WhisperResponse> TranscribeAsync(Stream audioStream, string fileName, CancellationToken ct = default)
    {
        using var form = new MultipartFormDataContent();
        var audioContent = new StreamContent(audioStream);
        audioContent.Headers.ContentType = new MediaTypeHeaderValue("audio/wav");
        form.Add(audioContent, "file", fileName);
        form.Add(new StringContent("whisper-1"), "model");
        form.Add(new StringContent("es"), "language");
        form.Add(new StringContent("verbose_json"), "response_format");
        form.Add(new StringContent("0"), "temperature");

        var response = await _http.PostAsync("v1/audio/transcriptions", form, ct);
        response.EnsureSuccessStatusCode();

        var json = await response.Content.ReadAsStringAsync(ct);
        return JsonSerializer.Deserialize<WhisperResponse>(json) ?? new WhisperResponse();
    }

    public class WhisperResponse
    {
        [JsonPropertyName("text")]
        public string Text { get; set; } = "";

        [JsonPropertyName("duration")]
        public double Duration { get; set; }

        [JsonPropertyName("segments")]
        public WhisperSegment[] Segments { get; set; } = [];
    }

    public class WhisperSegment
    {
        [JsonPropertyName("start")]
        public double Start { get; set; }

        [JsonPropertyName("end")]
        public double End { get; set; }

        [JsonPropertyName("text")]
        public string Text { get; set; } = "";

        [JsonPropertyName("avg_logprob")]
        public double AvgLogprob { get; set; }
    }
}
