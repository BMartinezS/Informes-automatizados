using System.Text.Json;

namespace ReportAI.Core.Entities;

public class Template : BaseEntity
{
    public Guid TenantId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string ReportType { get; set; } = string.Empty; // session, evaluation, progress, discharge, custom
    public string[] SpecialtyTags { get; set; } = [];
    public int Version { get; set; } = 1;
    public Guid? ParentTemplateId { get; set; }
    public bool IsCurrent { get; set; } = true;
    public JsonDocument Sections { get; set; } = null!;
    public string? DocxTemplateUrl { get; set; }
    public bool Active { get; set; } = true;
    public Guid? CreatedBy { get; set; }
    public bool IsSystemTemplate { get; set; }
    public string? Description { get; set; }
    public JsonDocument? AutoSelectRules { get; set; }
    public string? ExamplePreview { get; set; }

    public Template? ParentTemplate { get; set; }
}
