using System.Text.Json;
using DocumentFormat.OpenXml;
using DocumentFormat.OpenXml.Packaging;
using DocumentFormat.OpenXml.Wordprocessing;
using ReportAI.Core.Interfaces;

namespace ReportAI.Infrastructure.Services;

public class TiptapToDocxConverter : ITiptapToDocxConverter
{
    public byte[] Convert(JsonDocument tiptapJson, string title, string? patientInitials = null)
    {
        using var memoryStream = new MemoryStream();
        using (var wordDoc = WordprocessingDocument.Create(memoryStream, WordprocessingDocumentType.Document, true))
        {
            var mainPart = wordDoc.AddMainDocumentPart();
            mainPart.Document = new Document();
            var body = mainPart.Document.AppendChild(new Body());

            AddStylesPart(mainPart);

            // Title
            body.AppendChild(CreateStyledParagraph(title, "Heading1"));

            // Process TipTap JSON content
            if (tiptapJson.RootElement.TryGetProperty("content", out var content) &&
                content.ValueKind == JsonValueKind.Array)
            {
                foreach (var node in content.EnumerateArray())
                {
                    ProcessNode(body, node);
                }
            }

            // Footer
            body.AppendChild(CreateStyledParagraph("", "Normal"));
            body.AppendChild(CreateStyledParagraph(
                $"Documento generado el {DateTime.UtcNow:yyyy-MM-dd HH:mm} UTC. Requiere revisión profesional.",
                "Normal"));
        }

        return memoryStream.ToArray();
    }

    private static void ProcessNode(Body body, JsonElement node)
    {
        var type = node.TryGetProperty("type", out var t) ? t.GetString() ?? "" : "";

        switch (type)
        {
            case "heading":
                ProcessHeading(body, node);
                break;
            case "paragraph":
                ProcessParagraph(body, node);
                break;
            case "bulletList":
                ProcessList(body, node, isBullet: true);
                break;
            case "orderedList":
                ProcessList(body, node, isBullet: false);
                break;
            case "table":
                ProcessTable(body, node);
                break;
            case "horizontalRule":
            case "pageBreak":
                body.AppendChild(CreateHorizontalRule());
                break;
            case "patientDataCard":
                ProcessCustomBlock(body, node, "Datos del Paciente");
                break;
            case "instrumentTable":
                ProcessCustomBlock(body, node, "Resultados de Instrumentos");
                break;
            case "objectiveSummary":
                ProcessCustomBlock(body, node, "Resumen de Objetivos");
                break;
            case "aiParagraph":
                ProcessParagraph(body, node);
                break;
            default:
                // Fallback: try to extract text content
                if (node.TryGetProperty("content", out var fallbackContent))
                {
                    var text = ExtractTextFromContent(fallbackContent);
                    if (!string.IsNullOrWhiteSpace(text))
                        body.AppendChild(CreateStyledParagraph(text, "Normal"));
                }
                break;
        }
    }

    private static void ProcessHeading(Body body, JsonElement node)
    {
        var level = 1;
        if (node.TryGetProperty("attrs", out var attrs) &&
            attrs.TryGetProperty("level", out var levelEl))
        {
            level = levelEl.GetInt32();
        }

        var styleId = level switch
        {
            1 => "Heading1",
            2 => "Heading2",
            _ => "Heading3"
        };

        var paragraph = new Paragraph();
        paragraph.ParagraphProperties = new ParagraphProperties(
            new ParagraphStyleId { Val = styleId });

        if (node.TryGetProperty("content", out var content))
        {
            AddInlineContent(paragraph, content);
        }

        body.AppendChild(paragraph);
    }

    private static void ProcessParagraph(Body body, JsonElement node)
    {
        var paragraph = new Paragraph();

        // Check text alignment
        if (node.TryGetProperty("attrs", out var attrs) &&
            attrs.TryGetProperty("textAlign", out var align))
        {
            var alignValue = align.GetString();
            if (!string.IsNullOrEmpty(alignValue) && alignValue != "left")
            {
                var justification = alignValue switch
                {
                    "center" => JustificationValues.Center,
                    "right" => JustificationValues.Right,
                    "justify" => JustificationValues.Both,
                    _ => JustificationValues.Left
                };
                paragraph.ParagraphProperties = new ParagraphProperties(
                    new Justification { Val = justification });
            }
        }

        if (node.TryGetProperty("content", out var content))
        {
            AddInlineContent(paragraph, content);
        }

        body.AppendChild(paragraph);
    }

    private static void ProcessList(Body body, JsonElement node, bool isBullet)
    {
        if (!node.TryGetProperty("content", out var items)) return;

        var index = 1;
        foreach (var item in items.EnumerateArray())
        {
            var itemType = item.TryGetProperty("type", out var it) ? it.GetString() : "";
            if (itemType != "listItem") continue;

            if (item.TryGetProperty("content", out var itemContent))
            {
                foreach (var child in itemContent.EnumerateArray())
                {
                    var text = ExtractTextFromNode(child);
                    var prefix = isBullet ? "•  " : $"{index}.  ";
                    var paragraph = new Paragraph();
                    paragraph.ParagraphProperties = new ParagraphProperties(
                        new Indentation { Left = "720" });
                    paragraph.AppendChild(new Run(new Text(prefix + text) { Space = SpaceProcessingModeValues.Preserve }));
                    body.AppendChild(paragraph);
                }
            }
            index++;
        }
    }

    private static void ProcessTable(Body body, JsonElement node)
    {
        if (!node.TryGetProperty("content", out var rows)) return;

        var table = new Table();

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

        foreach (var row in rows.EnumerateArray())
        {
            var rowType = row.TryGetProperty("type", out var rt) ? rt.GetString() : "";
            if (rowType != "tableRow") continue;

            var tableRow = new TableRow();

            if (row.TryGetProperty("content", out var cells))
            {
                foreach (var cell in cells.EnumerateArray())
                {
                    var cellType = cell.TryGetProperty("type", out var ct) ? ct.GetString() : "";
                    var isHeader = cellType == "tableHeader";
                    var cellText = ExtractTextFromNode(cell);

                    var run = new Run(new Text(cellText) { Space = SpaceProcessingModeValues.Preserve });
                    if (isHeader)
                    {
                        run.RunProperties = new RunProperties(new Bold());
                    }

                    var tableCell = new TableCell(new Paragraph(run));
                    tableRow.AppendChild(tableCell);
                }
            }

            table.AppendChild(tableRow);
        }

        if (table.ChildElements.Count > 1)
            body.AppendChild(table);
    }

    private static void ProcessCustomBlock(Body body, JsonElement node, string blockTitle)
    {
        // Render custom blocks as a heading + content from attrs
        body.AppendChild(CreateStyledParagraph(blockTitle, "Heading2"));

        if (node.TryGetProperty("attrs", out var attrs))
        {
            if (attrs.TryGetProperty("data", out var data) && data.ValueKind == JsonValueKind.Object)
            {
                foreach (var prop in data.EnumerateObject())
                {
                    var value = prop.Value.ValueKind == JsonValueKind.String
                        ? prop.Value.GetString() ?? ""
                        : prop.Value.GetRawText();
                    body.AppendChild(CreateStyledParagraph($"{prop.Name}: {value}", "Normal"));
                }
            }
        }
    }

    private static void AddInlineContent(Paragraph paragraph, JsonElement content)
    {
        foreach (var inline in content.EnumerateArray())
        {
            var inlineType = inline.TryGetProperty("type", out var it) ? it.GetString() ?? "" : "";

            if (inlineType == "text")
            {
                var text = inline.TryGetProperty("text", out var textEl) ? textEl.GetString() ?? "" : "";
                var run = new Run(new Text(text) { Space = SpaceProcessingModeValues.Preserve });

                // Apply marks (bold, italic, underline, highlight)
                if (inline.TryGetProperty("marks", out var marks))
                {
                    var runProps = new RunProperties();
                    foreach (var mark in marks.EnumerateArray())
                    {
                        var markType = mark.TryGetProperty("type", out var mt) ? mt.GetString() : "";
                        switch (markType)
                        {
                            case "bold":
                                runProps.AppendChild(new Bold());
                                break;
                            case "italic":
                                runProps.AppendChild(new Italic());
                                break;
                            case "underline":
                                runProps.AppendChild(new Underline { Val = UnderlineValues.Single });
                                break;
                            case "highlight":
                                runProps.AppendChild(new Highlight { Val = HighlightColorValues.Yellow });
                                break;
                        }
                    }
                    if (runProps.HasChildren)
                        run.RunProperties = runProps;
                }

                paragraph.AppendChild(run);
            }
            else if (inlineType == "hardBreak")
            {
                paragraph.AppendChild(new Run(new Break()));
            }
        }
    }

    private static string ExtractTextFromNode(JsonElement node)
    {
        if (node.TryGetProperty("content", out var content))
        {
            return ExtractTextFromContent(content);
        }
        if (node.TryGetProperty("text", out var text))
        {
            return text.GetString() ?? "";
        }
        return "";
    }

    private static string ExtractTextFromContent(JsonElement content)
    {
        if (content.ValueKind != JsonValueKind.Array) return "";

        var parts = new List<string>();
        foreach (var item in content.EnumerateArray())
        {
            var type = item.TryGetProperty("type", out var t) ? t.GetString() : "";
            if (type == "text")
            {
                parts.Add(item.TryGetProperty("text", out var txt) ? txt.GetString() ?? "" : "");
            }
            else
            {
                // Recursively extract text from nested content
                parts.Add(ExtractTextFromNode(item));
            }
        }
        return string.Join("", parts);
    }

    private static Paragraph CreateHorizontalRule()
    {
        var paragraph = new Paragraph();
        paragraph.ParagraphProperties = new ParagraphProperties(
            new ParagraphBorders(
                new BottomBorder { Val = BorderValues.Single, Size = 6, Color = "CCCCCC", Space = 1 }));
        return paragraph;
    }

    private static void AddStylesPart(MainDocumentPart mainPart)
    {
        var stylesPart = mainPart.AddNewPart<StyleDefinitionsPart>();
        var styles = new Styles();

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

        styles.AppendChild(new Style
        {
            Type = StyleValues.Paragraph,
            StyleId = "Heading3",
            StyleName = new StyleName { Val = "heading 3" },
            StyleRunProperties = new StyleRunProperties(
                new Bold(),
                new FontSize { Val = "24" },
                new Color { Val = "4472C4" })
        });

        stylesPart.Styles = styles;
    }

    private static Paragraph CreateStyledParagraph(string text, string styleId)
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
}
