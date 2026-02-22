using ReportAI.Core.DTOs;

namespace ReportAI.Core.Interfaces;

public interface IPatientService
{
    Task<PagedResponse<PatientListDto>> GetPatientsAsync(int page = 1, int pageSize = 20, string? search = null, string? status = null, string? diagnosis = null);
    Task<PatientDetailDto> GetPatientByIdAsync(Guid id);
    Task<PatientDetailDto> CreatePatientAsync(CreatePatientDto dto);
    Task<PatientDetailDto> UpdatePatientAsync(Guid id, UpdatePatientDto dto);
    Task DeletePatientAsync(Guid id);
}
