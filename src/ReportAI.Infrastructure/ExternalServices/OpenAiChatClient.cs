using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using ReportAI.Core.Interfaces;

namespace ReportAI.Infrastructure.ExternalServices;

public class OpenAiChatClient : ILlmClient
{
    private readonly HttpClient _http;
    private readonly ILogger<OpenAiChatClient> _logger;

    public OpenAiChatClient(HttpClient http, IConfiguration config, ILogger<OpenAiChatClient> logger)
    {
        _http = http;
        _logger = logger;
        var apiKey = config["OpenAI:ApiKey"] ?? throw new InvalidOperationException("OpenAI API key not configured");
        _http.BaseAddress = new Uri("https://api.openai.com/");
        _http.DefaultRequestHeaders.Authorization = new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", apiKey);
    }

    public async Task<string> CompleteAsync(string model, string systemPrompt, string userMessage, int maxTokens = 4096, CancellationToken ct = default)
    {
        var request = new
        {
            model,
            max_completion_tokens = maxTokens,
            messages = new object[]
            {
                new { role = "system", content = systemPrompt },
                new { role = "user", content = userMessage }
            }
        };

        _logger.LogInformation("OpenAI request: model={Model}, maxTokens={MaxTokens}", model, maxTokens);

        var response = await _http.PostAsJsonAsync("v1/chat/completions", request, ct);
        if (!response.IsSuccessStatusCode)
        {
            var errorBody = await response.Content.ReadAsStringAsync(ct);
            _logger.LogError("OpenAI error {StatusCode}: {ErrorBody}", (int)response.StatusCode, errorBody);
            response.EnsureSuccessStatusCode();
        }

        var result = await response.Content.ReadFromJsonAsync<ChatCompletionResponse>(ct);
        var content = result?.Choices?.FirstOrDefault()?.Message?.Content ?? string.Empty;

        _logger.LogInformation("OpenAI response: model={Model}, usage={Usage}", model, result?.Usage?.TotalTokens);

        return content;
    }

    private class ChatCompletionResponse
    {
        [JsonPropertyName("choices")]
        public List<Choice>? Choices { get; set; }

        [JsonPropertyName("usage")]
        public UsageInfo? Usage { get; set; }
    }

    private class Choice
    {
        [JsonPropertyName("message")]
        public MessageContent? Message { get; set; }
    }

    private class MessageContent
    {
        [JsonPropertyName("content")]
        public string? Content { get; set; }
    }

    private class UsageInfo
    {
        [JsonPropertyName("total_tokens")]
        public int TotalTokens { get; set; }
    }
}
