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

    private static readonly string[] ReasoningModelPrefixes = ["o1", "o3", "o4", "gpt-5"];

    private static bool IsReasoningModel(string model) =>
        ReasoningModelPrefixes.Any(p => model.StartsWith(p, StringComparison.OrdinalIgnoreCase));

    public async Task<string> CompleteAsync(string model, string systemPrompt, string userMessage, int maxTokens = 4096, CancellationToken ct = default)
    {
        // Reasoning models (o1, o3, gpt-5-*) use reasoning_tokens that consume the
        // max_completion_tokens budget. Reserve extra headroom so the model can both
        // reason AND produce output tokens.
        var effectiveMaxTokens = IsReasoningModel(model) ? maxTokens * 4 : maxTokens;

        var request = new
        {
            model,
            max_completion_tokens = effectiveMaxTokens,
            messages = new object[]
            {
                new { role = "system", content = systemPrompt },
                new { role = "user", content = userMessage }
            }
        };

        _logger.LogInformation("OpenAI request: model={Model}, maxTokens={MaxTokens} (effective={EffectiveMaxTokens})", model, maxTokens, effectiveMaxTokens);

        var response = await _http.PostAsJsonAsync("v1/chat/completions", request, ct);
        if (!response.IsSuccessStatusCode)
        {
            var errorBody = await response.Content.ReadAsStringAsync(ct);
            _logger.LogError("OpenAI error {StatusCode}: {ErrorBody}", (int)response.StatusCode, errorBody);
            response.EnsureSuccessStatusCode();
        }

        var result = await response.Content.ReadFromJsonAsync<ChatCompletionResponse>(ct);
        var content = result?.Choices?.FirstOrDefault()?.Message?.Content ?? string.Empty;

        var reasoningTokens = result?.Usage?.CompletionTokensDetails?.ReasoningTokens ?? 0;
        _logger.LogInformation("OpenAI response: model={Model}, total={Usage}, reasoning={ReasoningTokens}, content_length={ContentLength}",
            model, result?.Usage?.TotalTokens, reasoningTokens, content.Length);

        if (string.IsNullOrEmpty(content) && reasoningTokens > 0)
        {
            _logger.LogWarning("OpenAI returned empty content with {ReasoningTokens} reasoning tokens — model may need higher max_completion_tokens", reasoningTokens);
        }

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

        [JsonPropertyName("completion_tokens_details")]
        public CompletionTokensDetails? CompletionTokensDetails { get; set; }
    }

    private class CompletionTokensDetails
    {
        [JsonPropertyName("reasoning_tokens")]
        public int ReasoningTokens { get; set; }
    }
}
