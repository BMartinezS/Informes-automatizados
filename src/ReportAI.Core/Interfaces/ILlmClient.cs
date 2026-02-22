namespace ReportAI.Core.Interfaces;

public interface ILlmClient
{
    Task<string> CompleteAsync(string model, string systemPrompt, string userMessage, int maxTokens = 4096, CancellationToken ct = default);
}
