using System.Text.Json;
using DocumentFormat.OpenXml;
using DocumentFormat.OpenXml.Packaging;
using DocumentFormat.OpenXml.Wordprocessing;
using ReportAI.Core.Interfaces;

namespace ReportAI.Core.Services.Generation;

public class DocumentGenerationStep : IPipelineStep
{
    public int StepNumber => 6;
    public string StepName => "Generación de documento";

    public Task<JsonDocument> ExecuteAsync(JsonDocument input, CancellationToken ct = default)
    {
        var root = input.RootElement;

        // Extract data from pipeline context
        var patientInitials = "";
        var sessionDate = "";
        var reportType = "";

        if (root.TryGetProperty("patient", out var patient))
            patientInitials = patient.TryGetProperty("initials", out var ini) ? ini.GetString() ?? "" : "";

        if (root.TryGetProperty("session", out var session))
            sessionDate = session.TryGetProperty("date", out var d) ? d.GetString() ?? "" : "";

        if (root.TryGetProperty("report_type", out var rt))
            reportType = rt.GetString() ?? "Informe";

        // Build DOCX
        using var memoryStream = new MemoryStream();
        using (var wordDoc = WordprocessingDocument.Create(memoryStream, WordprocessingDocumentType.Document, true))
        {
            var mainPart = wordDoc.AddMainDocumentPart();
            mainPart.Document = new Document();
            var body = mainPart.Document.AppendChild(new Body());

            // Add styles part
            AddStylesPart(mainPart);

            // Title
            var title = $"{reportType} — {patientInitials}";
            if (!string.IsNullOrEmpty(sessionDate))
                title += $" — {sessionDate}";

            body.AppendChild(CreateParagraph(title, "Heading1"));

            // Process sections from final_json
            if (root.TryGetProperty("final_json", out var finalJson) &&
                finalJson.TryGetProperty("sections", out var sections))
            {
                foreach (var section in sections.EnumerateArray())
                {
                    var sectionTitle = section.TryGetProperty("title", out var t) ? t.GetString() ?? "" : "";
                    var content = section.TryGetProperty("content", out var c) ? c.GetString() ?? "" : "";
                    var hasTable = section.TryGetProperty("has_table", out var ht) && ht.GetBoolean();
                    var sectionKey = section.TryGetProperty("key", out var k) ? k.GetString() ?? "" : "";

                    // Section heading
                    if (!string.IsNullOrEmpty(sectionTitle))
                        body.AppendChild(CreateParagraph(sectionTitle, "Heading2"));

                    // Section content (split by newlines for proper paragraphs)
                    if (!string.IsNullOrEmpty(content))
                    {
                        foreach (var line in content.Split('\n', StringSplitOptions.RemoveEmptyEntries))
                        {
                            body.AppendChild(CreateParagraph(line.Trim(), "Normal"));
                        }
                    }

                    // Table data for this section
                    if (hasTable && root.TryGetProperty("table_data", out var tableData))
                    {
                        var table = TryBuildTable(tableData, sectionKey);
                        if (table != null)
                            body.AppendChild(table);
                    }
                }
            }

            // Footer with generation timestamp
            body.AppendChild(CreateParagraph("", "Normal"));
            body.AppendChild(CreateParagraph(
                $"Documento generado automáticamente el {DateTime.UtcNow:yyyy-MM-dd HH:mm} UTC. Requiere revisión profesional.",
                "Normal"));
        }

        // Convert to base64 for pipeline transport
        var docxBytes = memoryStream.ToArray();
        var docxBase64 = Convert.ToBase64String(docxBytes);

        var result = MergeJson(input, "document_generated", JsonDocument.Parse(JsonSerializer.Serialize(new
        {
            status = "completed",
            format = "docx",
            size_bytes = docxBytes.Length,
            docx_base64 = docxBase64
        })));

        return Task.FromResult(result);
    }

    public Task<JsonDocument?> FallbackAsync(JsonDocument input, Exception error, CancellationToken ct = default)
    {
        // Skip document generation on failure — user can export later
        var result = MergeJson(input, "document_generated", JsonDocument.Parse(JsonSerializer.Serialize(new
        {
            status = "skipped",
            message = "La generación del documento falló. Puede exportar manualmente desde la vista de revisión.",
            error = error.Message
        })));
        return Task.FromResult<JsonDocument?>(result);
    }

    private static void AddStylesPart(MainDocumentPart mainPart)
    {
        var stylesPart = mainPart.AddNewPart<StyleDefinitionsPart>();
        var styles = new Styles();

        // Heading1 style
        styles.AppendChild(new Style
        {
            Type = StyleValues.Paragraph,
            StyleId = "Heading1",
            StyleName = new StyleName { Val = "heading 1" },
            StyleRunProperties = new StyleRunProperties(
                new Bold(),
                new FontSize { Val = "32" },
                new Color { Val = "1F3864" })
        });

        // Heading2 style
        styles.AppendChild(new Style
        {
            Type = StyleValues.Paragraph,
            StyleId = "Heading2",
            StyleName = new StyleName { Val = "heading 2" },
            StyleRunProperties = new StyleRunProperties(
                new Bold(),
                new FontSize { Val = "26" },
                new Color { Val = "2E5090" })
        });

        stylesPart.Styles = styles;
    }

    private static Paragraph CreateParagraph(string text, string styleId)
    {
        var paragraph = new Paragraph();

        if (styleId != "Normal")
        {
            paragraph.ParagraphProperties = new ParagraphProperties(
                new ParagraphStyleId { Val = styleId });
        }

        var run = new Run(new Text(text) { Space = SpaceProcessingModeValues.Preserve });
        paragraph.AppendChild(run);
        return paragraph;
    }

    private static Table? TryBuildTable(JsonElement tableData, string sectionKey)
    {
        // table_data may have instruments with name, scores, etc.
        if (tableData.ValueKind != JsonValueKind.Object && tableData.ValueKind != JsonValueKind.Array)
            return null;

        // Try to find table data matching this section
        JsonElement instruments;
        if (tableData.TryGetProperty("instruments", out instruments) ||
            tableData.TryGetProperty("tables", out instruments))
        {
            // instruments is an array
        }
        else if (tableData.ValueKind == JsonValueKind.Array)
        {
            instruments = tableData;
        }
        else
        {
            return null;
        }

        if (instruments.ValueKind != JsonValueKind.Array || instruments.GetArrayLength() == 0)
            return null;

        var table = new Table();

        // Table properties (borders)
        var tblProperties = new TableProperties(
            new TableBorders(
                new TopBorder { Val = BorderValues.Single, Size = 4, Color = "999999" },
                new BottomBorder { Val = BorderValues.Single, Size = 4, Color = "999999" },
                new LeftBorder { Val = BorderValues.Single, Size = 4, Color = "999999" },
                new RightBorder { Val = BorderValues.Single, Size = 4, Color = "999999" },
                new InsideHorizontalBorder { Val = BorderValues.Single, Size = 4, Color = "CCCCCC" },
                new InsideVerticalBorder { Val = BorderValues.Single, Size = 4, Color = "CCCCCC" }),
            new TableWidth { Type = TableWidthUnitValues.Pct, Width = "5000" });
        table.AppendChild(tblProperties);

        foreach (var instrument in instruments.EnumerateArray())
        {
            var name = instrument.TryGetProperty("name", out var n) ? n.GetString() ?? "" : "";

            // Header row with instrument name
            if (!string.IsNullOrEmpty(name))
            {
                var headerRow = new TableRow();
                var headerCell = new TableCell(
                    new TableCellProperties(new GridSpan { Val = 2 }),
                    new Paragraph(new Run(new RunProperties(new Bold()), new Text(name))));
                headerRow.AppendChild(headerCell);
                table.AppendChild(headerRow);
            }

            // Score rows
            if (instrument.TryGetProperty("scores", out var scores) && scores.ValueKind == JsonValueKind.Object)
            {
                foreach (var score in scores.EnumerateObject())
                {
                    var row = new TableRow();
                    row.AppendChild(new TableCell(new Paragraph(new Run(new Text(score.Name)))));
                    row.AppendChild(new TableCell(new Paragraph(new Run(new Text(score.Value.ToString())))));
                    table.AppendChild(row);
                }
            }
        }

        return table.ChildElements.Count > 1 ? table : null;
    }

    private static JsonDocument MergeJson(JsonDocument original, string newKey, JsonDocument newValue)
    {
        var dict = JsonSerializer.Deserialize<Dictionary<string, JsonElement>>(original.RootElement.GetRawText())
            ?? new Dictionary<string, JsonElement>();
        dict[newKey] = newValue.RootElement;
        return JsonDocument.Parse(JsonSerializer.Serialize(dict));
    }
}
