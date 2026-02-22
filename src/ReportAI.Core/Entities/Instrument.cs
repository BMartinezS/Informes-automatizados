using System.Text.Json;

namespace ReportAI.Core.Entities;

public class Instrument : BaseEntity
{
    public Guid? TenantId { get; set; } // NULL = global instrument
    public string Name { get; set; } = string.Empty;
    public string Category { get; set; } = "standardized"; // standardized, custom
    public string[] SpecialtyTags { get; set; } = [];
    public string? Description { get; set; }
    public JsonDocument Schema { get; set; } = null!; // instrument structure
    public JsonDocument? NormativeData { get; set; }
    public bool Active { get; set; } = true;
}
