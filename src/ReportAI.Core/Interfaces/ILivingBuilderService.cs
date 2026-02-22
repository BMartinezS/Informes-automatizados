using System.Text.Json;
using ReportAI.Core.DTOs;

namespace ReportAI.Core.Interfaces;

public interface ILivingBuilderService
{
    /// <summary>
    /// Creates a report with ContentFormat="document" and BuilderMode="document", prepares context.
    /// </summary>
    Task<LivingBuilderInitResult> InitializeAsync(InitializeBuilderDto dto, CancellationToken ct = default);

    /// <summary>
    /// Returns the TipTap document JSON content.
    /// </summary>
    Task<DocumentContentDto> GetContentAsync(Guid reportId, CancellationToken ct = default);

    /// <summary>
    /// Saves TipTap JSON + plain text (autosave).
    /// </summary>
    Task SaveContentAsync(Guid reportId, SaveDocumentContentDto dto, CancellationToken ct = default);

    /// <summary>
    /// Returns the builder context (patient, sessions, objectives) for the smart context panel.
    /// </summary>
    Task<BuilderContextDto> GetContextAsync(Guid reportId, CancellationToken ct = default);

    /// <summary>
    /// Validates content and generates DOCX from TipTap JSON.
    /// </summary>
    Task<FinalizeBuilderResult> FinalizeAsync(Guid reportId, CancellationToken ct = default);
}
