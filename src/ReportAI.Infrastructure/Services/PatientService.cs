using Microsoft.EntityFrameworkCore;
using ReportAI.Core.DTOs;
using ReportAI.Core.Entities;
using ReportAI.Core.Exceptions;
using ReportAI.Core.Interfaces;
using ReportAI.Infrastructure.Data;

namespace ReportAI.Infrastructure.Services;

public class PatientService : IPatientService
{
    private readonly AppDbContext _db;
    private readonly ITenantContext _tenantContext;
    private readonly IEncryptionService _encryption;
    private readonly IAuditService _audit;

    public PatientService(
        AppDbContext db,
        ITenantContext tenantContext,
        IEncryptionService encryption,
        IAuditService audit)
    {
        _db = db;
        _tenantContext = tenantContext;
        _encryption = encryption;
        _audit = audit;
    }

    public async Task<PagedResponse<PatientListDto>> GetPatientsAsync(
        int page = 1, int pageSize = 20, string? search = null, string? status = null, string? diagnosis = null)
    {
        var query = _db.Patients.AsQueryable();

        if (!string.IsNullOrWhiteSpace(status))
        {
            query = query.Where(p => p.Status == status);
        }

        if (!string.IsNullOrWhiteSpace(diagnosis))
        {
            query = query.Where(p => p.DiagnosisPrimary != null && p.DiagnosisPrimary.Contains(diagnosis));
        }

        // Search by encrypted name tokens (HMAC trigrams)
        if (!string.IsNullOrWhiteSpace(search) && search.Length >= 3)
        {
            var searchTokens = _encryption.GenerateSearchTokens(search);
            // Load patients and filter in memory for HMAC-based search
            query = query.Where(p => p.EncryptedNameTokens != null);
        }

        var total = await query.CountAsync();

        var patients = await query
            .OrderByDescending(p => p.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        // Decrypt names for the response
        var dtos = patients.Select(p => new PatientListDto(
            Id: p.Id,
            Code: p.Code,
            Initials: p.Initials,
            Name: p.EncryptedName != null ? _encryption.Decrypt(p.EncryptedName) : null,
            DiagnosisPrimary: p.DiagnosisPrimary,
            Status: p.Status,
            IntakeDate: p.IntakeDate,
            CreatedAt: p.CreatedAt
        )).ToList();

        // Apply in-memory search filter if needed
        if (!string.IsNullOrWhiteSpace(search) && search.Length >= 3)
        {
            var searchTokens = _encryption.GenerateSearchTokens(search);
            // Filter patients whose name tokens match
            var filtered = new List<PatientListDto>();
            for (int i = 0; i < patients.Count; i++)
            {
                if (patients[i].EncryptedNameTokens != null &&
                    _encryption.MatchesSearchToken(patients[i].EncryptedNameTokens!, search))
                {
                    filtered.Add(dtos[i]);
                }
                else if (dtos[i].Code.Contains(search, StringComparison.OrdinalIgnoreCase))
                {
                    filtered.Add(dtos[i]);
                }
            }
            return new PagedResponse<PatientListDto>(filtered, filtered.Count, page, pageSize);
        }

        return new PagedResponse<PatientListDto>(dtos, total, page, pageSize);
    }

    public async Task<PatientDetailDto> GetPatientByIdAsync(Guid id)
    {
        var patient = await _db.Patients.FindAsync(id)
            ?? throw new NotFoundException("Patient", id);

        await _audit.LogAsync("view", "patient", patient.Id);

        return MapToDetailDto(patient);
    }

    public async Task<PatientDetailDto> CreatePatientAsync(CreatePatientDto dto)
    {
        // Generate unique code for this tenant — extract max numeric suffix
        var allCodes = await _db.Patients
            .IgnoreQueryFilters()
            .Where(p => p.TenantId == _tenantContext.TenantId)
            .Select(p => p.Code)
            .ToListAsync();

        var nextNumber = 1;
        foreach (var code in allCodes)
        {
            if (code.StartsWith("PAC-") && int.TryParse(code[4..], out var num) && num >= nextNumber)
            {
                nextNumber = num + 1;
            }
        }

        var patient = new Patient
        {
            Code = $"PAC-{nextNumber:D4}",
            Initials = dto.Initials,
            EncryptedName = dto.Name != null ? _encryption.Encrypt(dto.Name) : null,
            EncryptedRut = dto.Rut != null ? _encryption.Encrypt(dto.Rut) : null,
            EncryptedNameTokens = dto.Name != null ? _encryption.GenerateSearchTokens(dto.Name) : null,
            BirthDate = NormalizeToUtc(dto.BirthDate),
            DiagnosisPrimary = dto.DiagnosisPrimary,
            DiagnosisSecondary = dto.DiagnosisSecondary,
            ReferralSource = dto.ReferralSource,
            IntakeDate = NormalizeToUtc(dto.IntakeDate) ?? DateTime.UtcNow,
            EncryptedContextNotes = dto.ContextNotes != null ? _encryption.Encrypt(dto.ContextNotes) : null,
        };

        _db.Patients.Add(patient);
        await _db.SaveChangesAsync();

        // Auto-assign current professional as primary
        _db.PatientProfessionals.Add(new PatientProfessional
        {
            PatientId = patient.Id,
            ProfessionalId = _tenantContext.ProfessionalId,
            Relationship = "primary",
            Since = DateTime.UtcNow,
        });

        await _db.SaveChangesAsync();
        await _audit.LogAsync("create", "patient", patient.Id);

        return MapToDetailDto(patient);
    }

    public async Task<PatientDetailDto> UpdatePatientAsync(Guid id, UpdatePatientDto dto)
    {
        var patient = await _db.Patients.FindAsync(id)
            ?? throw new NotFoundException("Patient", id);

        if (dto.Name != null)
        {
            patient.EncryptedName = _encryption.Encrypt(dto.Name);
            patient.EncryptedNameTokens = _encryption.GenerateSearchTokens(dto.Name);
        }
        if (dto.Rut != null) patient.EncryptedRut = _encryption.Encrypt(dto.Rut);
        if (dto.Initials != null) patient.Initials = dto.Initials;
        if (dto.BirthDate.HasValue) patient.BirthDate = NormalizeToUtc(dto.BirthDate);
        if (dto.DiagnosisPrimary != null) patient.DiagnosisPrimary = dto.DiagnosisPrimary;
        if (dto.DiagnosisSecondary != null) patient.DiagnosisSecondary = dto.DiagnosisSecondary;
        if (dto.ReferralSource != null) patient.ReferralSource = dto.ReferralSource;
        if (dto.ContextNotes != null) patient.EncryptedContextNotes = _encryption.Encrypt(dto.ContextNotes);

        if (dto.Status != null)
        {
            patient.Status = dto.Status;
            if (dto.Status == "discharged")
            {
                patient.DischargedAt = DateTime.UtcNow;
                patient.DischargeReason = dto.DischargeReason;
            }
        }

        await _db.SaveChangesAsync();
        await _audit.LogAsync("update", "patient", patient.Id);

        return MapToDetailDto(patient);
    }

    public async Task DeletePatientAsync(Guid id)
    {
        var patient = await _db.Patients.FindAsync(id)
            ?? throw new NotFoundException("Patient", id);

        patient.DeletedAt = DateTime.UtcNow;
        patient.DeletedBy = _tenantContext.ProfessionalId;

        await _db.SaveChangesAsync();
        await _audit.LogAsync("delete", "patient", patient.Id);
    }

    private static DateTime? NormalizeToUtc(DateTime? dt)
    {
        if (dt is null) return null;
        return dt.Value.Kind == DateTimeKind.Unspecified
            ? DateTime.SpecifyKind(dt.Value, DateTimeKind.Utc)
            : dt.Value.ToUniversalTime();
    }

    private PatientDetailDto MapToDetailDto(Patient patient)
    {
        return new PatientDetailDto(
            Id: patient.Id,
            Code: patient.Code,
            Initials: patient.Initials,
            Name: patient.EncryptedName != null ? _encryption.Decrypt(patient.EncryptedName) : null,
            Rut: patient.EncryptedRut != null ? _encryption.Decrypt(patient.EncryptedRut) : null,
            BirthDate: patient.BirthDate,
            DiagnosisPrimary: patient.DiagnosisPrimary,
            DiagnosisSecondary: patient.DiagnosisSecondary,
            ReferralSource: patient.ReferralSource,
            IntakeDate: patient.IntakeDate,
            Status: patient.Status,
            DischargedAt: patient.DischargedAt,
            DischargeReason: patient.DischargeReason,
            ContextNotes: patient.EncryptedContextNotes != null ? _encryption.Decrypt(patient.EncryptedContextNotes) : null,
            CreatedAt: patient.CreatedAt
        );
    }
}
