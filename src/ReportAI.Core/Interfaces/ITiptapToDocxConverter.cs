using System.Text.Json;

namespace ReportAI.Core.Interfaces;

public interface ITiptapToDocxConverter
{
    /// <summary>
    /// Converts TipTap JSON document to a DOCX byte array.
    /// </summary>
    byte[] Convert(JsonDocument tiptapJson, string title, string? patientInitials = null);
}
