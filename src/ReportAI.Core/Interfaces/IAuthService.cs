using ReportAI.Core.DTOs;

namespace ReportAI.Core.Interfaces;

public interface IAuthService
{
    Task<LoginResponse> LoginAsync(LoginRequest request);
    Task<LoginResponse> RegisterAsync(RegisterRequest request);
    Task<LoginResponse> RefreshTokenAsync(RefreshTokenRequest request);
    Task<ProfessionalDto> GetCurrentProfessionalAsync();
}
