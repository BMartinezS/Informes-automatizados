namespace ReportAI.Core.Configuration;

public class LlmModelOptions
{
    public const string SectionName = "LlmModels";

    /// <summary>Model for heavy tasks: interpretation, final redaction</summary>
    public string StrongModel { get; set; } = "gpt-5-mini";

    /// <summary>Model for lighter tasks: structuring, validation, fallbacks</summary>
    public string LightModel { get; set; } = "gpt-5-mini";
}
