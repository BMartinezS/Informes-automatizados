using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ReportAI.Core.DTOs;
using ReportAI.Core.Interfaces;
using ReportAI.Infrastructure.Data;

namespace ReportAI.API.Controllers;

[ApiController]
[Route("api/v1/admin")]
[Authorize(Policy = "Admin")]
public class AdminController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly ITenantContext _tenantContext;

    public AdminController(AppDbContext db, ITenantContext tenantContext)
    {
        _db = db;
        _tenantContext = tenantContext;
    }

    [HttpGet("stats")]
    public async Task<ActionResult<ApiResponse<object>>> GetStats()
    {
        var tenantId = _tenantContext.TenantId;

        var totalPatients = await _db.Patients.CountAsync();
        var activePatients = await _db.Patients.CountAsync(p => p.Status == "active");
        var totalReports = await _db.Reports.CountAsync();
        var monthStart = new DateTime(DateTime.UtcNow.Year, DateTime.UtcNow.Month, 1);
        var reportsThisMonth = await _db.Reports.CountAsync(r => r.CreatedAt >= monthStart);
        var totalProfessionals = await _db.Professionals.CountAsync();
        var totalSessions = await _db.Sessions.CountAsync();

        return Ok(new ApiResponse<object>(new
        {
            totalPatients,
            activePatients,
            totalReports,
            reportsThisMonth,
            totalProfessionals,
            totalSessions
        }));
    }

    [HttpGet("professionals")]
    public async Task<ActionResult<ApiResponse<object>>> GetProfessionals()
    {
        var professionals = await _db.Professionals
            .Select(p => new
            {
                p.Id,
                p.Email,
                p.Name,
                p.Specialty,
                p.Role,
                p.Active,
                p.CreatedAt,
                reportsCount = _db.Reports.Count(r => r.ProfessionalId == p.Id),
                patientsCount = _db.Set<ReportAI.Core.Entities.PatientProfessional>().Count(pp => pp.ProfessionalId == p.Id && pp.Active)
            })
            .OrderBy(p => p.Name)
            .ToListAsync();

        return Ok(new ApiResponse<object>(professionals));
    }
}
