using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using ReportAI.Core.DTOs;
using ReportAI.Core.Entities;
using ReportAI.Core.Exceptions;
using ReportAI.Core.Interfaces;
using ReportAI.Infrastructure.Data;

namespace ReportAI.Infrastructure.Services;

public class AuthService : IAuthService
{
    private readonly AppDbContext _db;
    private readonly ITokenService _tokenService;
    private readonly ITenantContext _tenantContext;
    private readonly int _refreshTokenExpirationDays;

    public AuthService(
        AppDbContext db,
        ITokenService tokenService,
        ITenantContext tenantContext,
        IConfiguration configuration)
    {
        _db = db;
        _tokenService = tokenService;
        _tenantContext = tenantContext;
        _refreshTokenExpirationDays = int.Parse(
            configuration["Jwt:RefreshTokenExpirationDays"] ?? "7");
    }

    public async Task<LoginResponse> LoginAsync(LoginRequest request)
    {
        // Query without global filter to validate tenant
        var professional = await _db.Professionals
            .IgnoreQueryFilters()
            .Include(p => p.Tenant)
            .FirstOrDefaultAsync(p =>
                p.Email == request.Email &&
                p.TenantId == request.TenantId &&
                p.Active);

        if (professional == null || !BCrypt.Net.BCrypt.Verify(request.Password, professional.PasswordHash))
        {
            throw new UnauthorizedException("Credenciales inválidas");
        }

        if (!professional.Tenant.Active)
        {
            throw new ForbiddenException("La organización no está activa");
        }

        return await GenerateAuthResponse(professional);
    }

    public async Task<LoginResponse> RegisterAsync(RegisterRequest request)
    {
        // Verify tenant exists
        var tenant = await _db.Tenants.FindAsync(request.TenantId);
        if (tenant == null || !tenant.Active)
        {
            throw new NotFoundException("Tenant", request.TenantId);
        }

        // Check email uniqueness within tenant
        var exists = await _db.Professionals
            .IgnoreQueryFilters()
            .AnyAsync(p => p.Email == request.Email && p.TenantId == request.TenantId);

        if (exists)
        {
            throw new ConflictException("Ya existe un profesional con ese correo electrónico");
        }

        var professional = new Professional
        {
            TenantId = request.TenantId,
            Name = request.Name,
            Email = request.Email,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
            Specialty = request.Specialty,
            Rut = request.Rut,
            LicenseNumber = request.LicenseNumber,
            Role = "professional",
        };

        _db.Professionals.Add(professional);
        await _db.SaveChangesAsync();

        return await GenerateAuthResponse(professional);
    }

    public async Task<LoginResponse> RefreshTokenAsync(RefreshTokenRequest request)
    {
        var professional = await _db.Professionals
            .IgnoreQueryFilters()
            .FirstOrDefaultAsync(p =>
                p.RefreshToken == request.RefreshToken &&
                p.TenantId == request.TenantId &&
                p.Active &&
                p.RefreshTokenExpires > DateTime.UtcNow);

        if (professional == null)
        {
            throw new UnauthorizedException("Refresh token inválido o expirado");
        }

        return await GenerateAuthResponse(professional);
    }

    public async Task<ProfessionalDto> GetCurrentProfessionalAsync()
    {
        var professional = await _db.Professionals
            .IgnoreQueryFilters()
            .FirstOrDefaultAsync(p =>
                p.Id == _tenantContext.ProfessionalId &&
                p.TenantId == _tenantContext.TenantId &&
                p.Active)
            ?? throw new NotFoundException("Professional", _tenantContext.ProfessionalId);

        return new ProfessionalDto(
            Id: professional.Id,
            Name: professional.Name,
            Email: professional.Email,
            Specialty: professional.Specialty,
            Role: professional.Role,
            TenantId: professional.TenantId,
            OnboardingCompleted: professional.OnboardingCompleted
        );
    }

    private async Task<LoginResponse> GenerateAuthResponse(Professional professional)
    {
        var accessToken = _tokenService.GenerateAccessToken(professional);
        var refreshToken = _tokenService.GenerateRefreshToken();

        professional.RefreshToken = refreshToken;
        professional.RefreshTokenExpires = DateTime.UtcNow.AddDays(_refreshTokenExpirationDays);
        await _db.SaveChangesAsync();

        return new LoginResponse(
            AccessToken: accessToken,
            RefreshToken: refreshToken,
            ExpiresAt: DateTime.UtcNow.AddMinutes(60),
            Professional: new ProfessionalDto(
                Id: professional.Id,
                Name: professional.Name,
                Email: professional.Email,
                Specialty: professional.Specialty,
                Role: professional.Role,
                TenantId: professional.TenantId,
                OnboardingCompleted: professional.OnboardingCompleted
            )
        );
    }
}
