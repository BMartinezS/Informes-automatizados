using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using ReportAI.Core.DTOs;
using ReportAI.Core.Interfaces;
using ReportAI.Infrastructure.Data;

namespace ReportAI.Infrastructure.Services;

public class TemplateInferenceService : ITemplateInferenceService
{
    private readonly AppDbContext _db;
    private readonly ITenantContext _tenantContext;

    public TemplateInferenceService(AppDbContext db, ITenantContext tenantContext)
    {
        _db = db;
        _tenantContext = tenantContext;
    }

    public async Task<IReadOnlyList<TemplateInferenceResultDto>> InferTemplateAsync(Guid patientId, Guid? sessionId = null)
    {
        // 1. Gather context
        var context = await GatherContextAsync(patientId, sessionId);

        // 2. Get candidate templates: tenant templates + system templates not overridden by tenant
        var tenantTemplates = await _db.Templates
            .Where(t => t.TenantId == _tenantContext.TenantId && t.IsCurrent && t.Active)
            .ToListAsync();

        var tenantOverriddenSystemIds = tenantTemplates
            .Where(t => t.ParentTemplateId.HasValue)
            .Select(t => t.ParentTemplateId!.Value)
            .ToHashSet();

        var systemTemplates = await _db.Templates
            .IgnoreQueryFilters()
            .Where(t => t.IsSystemTemplate && t.IsCurrent && t.Active)
            .ToListAsync();

        var candidates = tenantTemplates
            .Concat(systemTemplates.Where(st => !tenantOverriddenSystemIds.Contains(st.Id)))
            .ToList();

        // 3. Evaluate auto_select_rules for each candidate
        var results = new List<TemplateInferenceResultDto>();

        foreach (var template in candidates)
        {
            var (confidence, reason) = EvaluateRules(template, context);
            if (confidence > 0)
            {
                results.Add(new TemplateInferenceResultDto(
                    template.Id,
                    template.Name,
                    template.ReportType,
                    confidence,
                    reason
                ));
            }
        }

        // 4. Return ranked by confidence descending
        return results.OrderByDescending(r => r.Confidence).ToList();
    }

    private async Task<InferenceContext> GatherContextAsync(Guid patientId, Guid? sessionId)
    {
        var patient = await _db.Patients.FirstOrDefaultAsync(p => p.Id == patientId);

        var sessionCount = await _db.Sessions
            .Where(s => s.PatientId == patientId)
            .CountAsync();

        var existingReportTypes = await _db.Reports
            .Where(r => r.PatientId == patientId)
            .Select(r => r.ReportType)
            .Distinct()
            .ToListAsync();

        var professional = await _db.Professionals
            .IgnoreQueryFilters()
            .FirstOrDefaultAsync(p => p.Id == _tenantContext.ProfessionalId);

        return new InferenceContext
        {
            PatientStatus = patient?.Status ?? "unknown",
            SessionCount = sessionCount,
            ExistingReportTypes = existingReportTypes.ToHashSet(),
            ProfessionalSpecialty = professional?.Specialty ?? ""
        };
    }

    private static (double Confidence, string Reason) EvaluateRules(
        Core.Entities.Template template,
        InferenceContext context)
    {
        if (template.AutoSelectRules is null)
            return (0, string.Empty);

        var root = template.AutoSelectRules.RootElement;

        if (!root.TryGetProperty("conditions", out var conditionsElement) ||
            conditionsElement.ValueKind != JsonValueKind.Array)
            return (0, string.Empty);

        var conditions = conditionsElement.EnumerateArray().ToList();
        if (conditions.Count == 0)
            return (0, string.Empty);

        int matched = 0;
        var reasons = new List<string>();

        foreach (var condition in conditions)
        {
            var field = condition.GetProperty("field").GetString() ?? "";
            var op = condition.GetProperty("operator").GetString() ?? "";
            var value = condition.GetProperty("value");

            bool result = EvaluateCondition(field, op, value, context);
            if (result)
            {
                matched++;
                reasons.Add($"{field} {op} {FormatValue(value)}");
            }
        }

        if (matched == 0)
            return (0, string.Empty);

        // Base confidence from matched conditions ratio
        double conditionRatio = (double)matched / conditions.Count;

        // Priority boost from template rules
        double priority = 5;
        if (root.TryGetProperty("priority", out var priorityElement) &&
            priorityElement.TryGetInt32(out var p))
        {
            priority = p;
        }

        // Confidence = condition match ratio * priority weight (normalized to 0-1)
        double confidence = Math.Round(conditionRatio * (priority / 10.0), 2);
        confidence = Math.Min(confidence, 1.0);

        string reason = string.Join("; ", reasons);

        return (confidence, reason);
    }

    private static bool EvaluateCondition(string field, string op, JsonElement value, InferenceContext context)
    {
        return field switch
        {
            "patient_status" => EvaluateStringCondition(context.PatientStatus, op, value),
            "session_count" => EvaluateIntCondition(context.SessionCount, op, value),
            "has_prior_reports_of_type" => EvaluateHasPriorReports(context.ExistingReportTypes, op, value),
            "professional_specialty" => EvaluateStringInCondition(context.ProfessionalSpecialty, op, value),
            _ => false
        };
    }

    private static bool EvaluateStringCondition(string actual, string op, JsonElement value)
    {
        var expected = value.GetString() ?? "";
        return op switch
        {
            "eq" => string.Equals(actual, expected, StringComparison.OrdinalIgnoreCase),
            "neq" => !string.Equals(actual, expected, StringComparison.OrdinalIgnoreCase),
            _ => false
        };
    }

    private static bool EvaluateIntCondition(int actual, string op, JsonElement value)
    {
        if (!value.TryGetInt32(out var expected))
            return false;

        return op switch
        {
            "eq" => actual == expected,
            "neq" => actual != expected,
            "gt" => actual > expected,
            "gte" => actual >= expected,
            "lt" => actual < expected,
            "lte" => actual <= expected,
            _ => false
        };
    }

    private static bool EvaluateHasPriorReports(HashSet<string> existingTypes, string op, JsonElement value)
    {
        var reportType = value.GetString() ?? "";
        bool has = existingTypes.Contains(reportType);
        return op switch
        {
            "eq" => has,
            "neq" => !has,
            _ => false
        };
    }

    private static bool EvaluateStringInCondition(string actual, string op, JsonElement value)
    {
        if (op == "in" && value.ValueKind == JsonValueKind.Array)
        {
            return value.EnumerateArray()
                .Any(v => string.Equals(v.GetString(), actual, StringComparison.OrdinalIgnoreCase));
        }

        if (op == "eq")
            return string.Equals(actual, value.GetString(), StringComparison.OrdinalIgnoreCase);

        return false;
    }

    private static string FormatValue(JsonElement value)
    {
        return value.ValueKind switch
        {
            JsonValueKind.String => value.GetString() ?? "",
            JsonValueKind.Number => value.GetRawText(),
            JsonValueKind.Array => $"[{string.Join(", ", value.EnumerateArray().Select(v => v.GetString()))}]",
            _ => value.GetRawText()
        };
    }

    private class InferenceContext
    {
        public string PatientStatus { get; init; } = "";
        public int SessionCount { get; init; }
        public HashSet<string> ExistingReportTypes { get; init; } = [];
        public string ProfessionalSpecialty { get; init; } = "";
    }
}
