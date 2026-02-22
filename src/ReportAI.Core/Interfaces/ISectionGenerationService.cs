using System.Text.Json;
using ReportAI.Core.DTOs;

namespace ReportAI.Core.Interfaces;

public interface ISectionGenerationService
{
    /// <summary>
    /// Initializes the builder: creates report, links sessions, prepares context bundle (Steps 1+3).
    /// </summary>
    Task<BuilderInitResult> InitializeBuilderAsync(InitializeBuilderDto dto, CancellationToken ct = default);

    /// <summary>
    /// Returns the source context for the left panel (patient, sessions, objectives).
    /// </summary>
    Task<BuilderContextDto> GetBuilderContextAsync(Guid reportId, CancellationToken ct = default);

    /// <summary>
    /// Generates AI content for a single section (combines Steps 2+4+5 scoped to 1 section).
    /// </summary>
    Task<SectionGenerationResult> GenerateSectionAsync(Guid reportId, string sectionKey, CancellationToken ct = default);

    /// <summary>
    /// Regenerates a section with an optional instruction from the professional.
    /// </summary>
    Task<SectionGenerationResult> RegenerateSectionAsync(Guid reportId, string sectionKey, string? instruction, CancellationToken ct = default);

    /// <summary>
    /// Runs Step 7 validation on confirmed sections.
    /// </summary>
    Task<FinalizeBuilderResult> FinalizeReportAsync(Guid reportId, CancellationToken ct = default);

    /// <summary>
    /// Suggests sessions for a patient based on report type.
    /// </summary>
    Task<IReadOnlyList<SuggestedSessionDto>> SuggestSessionsAsync(Guid patientId, string? reportType, CancellationToken ct = default);
}
