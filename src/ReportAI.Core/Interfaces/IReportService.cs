using ReportAI.Core.DTOs;

namespace ReportAI.Core.Interfaces;

public interface IReportService
{
    Task<PagedResponse<ReportListDto>> GetReportsAsync(int page = 1, int pageSize = 20, string? status = null, Guid? patientId = null);
    Task<ReportDetailDto> GetReportByIdAsync(Guid id);
    Task<ReportDetailDto> CreateReportAsync(CreateReportDto dto);
    Task<ReportDetailDto> UpdateSectionAsync(Guid reportId, UpdateSectionDto dto);
    Task<ReportDetailDto> ConfirmSectionAsync(Guid reportId, ConfirmSectionDto dto);
    Task<ReportDetailDto> AdjustSectionAsync(Guid reportId, AdjustSectionDto dto);
    Task DeleteReportAsync(Guid id);
}

public interface ITemplateService
{
    Task<IReadOnlyList<TemplateListDto>> GetTemplatesAsync(string? reportType = null, string? specialty = null);
    Task<TemplateDetailDto> GetTemplateByIdAsync(Guid id);
    Task<TemplateDetailDto> CreateTemplateAsync(CreateTemplateDto dto);
    Task<TemplateDetailDto> UpdateTemplateAsync(Guid id, UpdateTemplateDto dto);
    Task DeleteTemplateAsync(Guid id);
    Task<TemplateDetailDto> DuplicateTemplateAsync(Guid id);
    Task<IReadOnlyList<TemplateListDto>> GetSystemTemplatesAsync();
    Task<TemplateDetailDto> CustomizeSystemTemplateAsync(Guid systemTemplateId);
    Task<TemplateDetailDto> ResetToSystemTemplateAsync(Guid customTemplateId);
}
