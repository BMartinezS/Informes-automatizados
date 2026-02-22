namespace ReportAI.Core.DTOs;

public record InlineAiRequest(
    string Action, // expand, summarize, reformulate, clinify
    string SelectedText,
    string? SurroundingContext
);

public record InlineAiResponse(
    string Result,
    long DurationMs
);

public record GenerateParagraphRequest(
    string Instruction,
    string? ContextHint
);

public record AutocompleteRequest(
    string TextBefore
);

public record AutocompleteResponse(
    string Suggestion,
    long DurationMs
);
