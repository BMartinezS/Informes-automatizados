namespace ReportAI.Core.DTOs;

public record LoginRequest(string Email, string Password, Guid TenantId);

public record RegisterRequest(
    string Name,
    string Email,
    string Password,
    string Specialty,
    Guid TenantId,
    string? Rut = null,
    string? LicenseNumber = null
);

public record RefreshTokenRequest(string RefreshToken, Guid TenantId);

public record LoginResponse(
    string AccessToken,
    string RefreshToken,
    DateTime ExpiresAt,
    ProfessionalDto Professional
);

public record ProfessionalDto(
    Guid Id,
    string Name,
    string Email,
    string Specialty,
    string Role,
    Guid TenantId,
    bool OnboardingCompleted
);
