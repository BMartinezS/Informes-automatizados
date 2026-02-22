using System.Text.Json;

namespace ReportAI.Core.Entities;

public class Professional : TenantEntity
{
    public string Name { get; set; } = string.Empty;
    public string? Rut { get; set; }
    public string Email { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public string Specialty { get; set; } = string.Empty;
    public string? LicenseNumber { get; set; }
    public string Role { get; set; } = "professional";
    public string ReviewMode { get; set; } = "full";
    public int ConfirmedReportsCount { get; set; }
    public int ZeroEditStreak { get; set; }
    public DateTime? ReviewModeLockedUntil { get; set; }
    public JsonDocument? WritingPreferences { get; set; }
    public string? SignatureImageUrl { get; set; }
    public bool AutoInsertSignature { get; set; }
    public bool OnboardingCompleted { get; set; }
    public DateTime? TosAcceptedAt { get; set; }
    public bool Active { get; set; } = true;
    public string? RefreshToken { get; set; }
    public DateTime? RefreshTokenExpires { get; set; }

    // Navigation properties
    public Tenant Tenant { get; set; } = null!;
}
