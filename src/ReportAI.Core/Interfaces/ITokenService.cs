using ReportAI.Core.Entities;

namespace ReportAI.Core.Interfaces;

public interface ITokenService
{
    string GenerateAccessToken(Professional professional);
    string GenerateRefreshToken();
    Guid? ValidateAccessToken(string token);
}
