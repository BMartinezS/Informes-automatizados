using ReportAI.Core.DTOs;

namespace ReportAI.Core.Interfaces;

public interface IInlineAiService
{
    /// <summary>
    /// Processes an inline AI action (expand/summarize/reformulate/clinify) on selected text.
    /// </summary>
    Task<InlineAiResponse> ProcessInlineAsync(Guid reportId, InlineAiRequest request, CancellationToken ct = default);

    /// <summary>
    /// Generates a paragraph based on an instruction, using patient context.
    /// </summary>
    Task<InlineAiResponse> GenerateParagraphAsync(Guid reportId, GenerateParagraphRequest request, CancellationToken ct = default);

    /// <summary>
    /// Generates a short autocomplete suggestion based on the text before the cursor.
    /// </summary>
    Task<AutocompleteResponse> AutocompleteAsync(Guid reportId, AutocompleteRequest request, CancellationToken ct = default);
}
