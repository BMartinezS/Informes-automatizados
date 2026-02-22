using System.Text.Json;
using ReportAI.Core.Services.Generation;

namespace ReportAI.UnitTests.Generation;

public class DocumentGenerationStepTests
{
    private readonly DocumentGenerationStep _sut = new();

    [Fact]
    public void StepNumber_Is6()
    {
        Assert.Equal(6, _sut.StepNumber);
    }

    [Fact]
    public void StepName_IsGeneracionDeDocumento()
    {
        Assert.Equal("Generación de documento", _sut.StepName);
    }

    [Fact]
    public async Task ExecuteAsync_WithSections_GeneratesDocx()
    {
        var input = JsonDocument.Parse(JsonSerializer.Serialize(new
        {
            patient = new { initials = "D.F.A.R." },
            session = new { date = "2026-01-15" },
            report_type = "Informe de Sesión",
            final_json = new
            {
                sections = new[]
                {
                    new { key = "summary", title = "Resumen", content = "El paciente asistió a la sesión.", has_table = false }
                }
            }
        }));

        var result = await _sut.ExecuteAsync(input);

        Assert.True(result.RootElement.TryGetProperty("document_generated", out var docGen));
        Assert.Equal("completed", docGen.GetProperty("status").GetString());
        Assert.Equal("docx", docGen.GetProperty("format").GetString());
        Assert.True(docGen.GetProperty("size_bytes").GetInt32() > 0);

        // Validate base64 DOCX
        var base64 = docGen.GetProperty("docx_base64").GetString()!;
        var bytes = Convert.FromBase64String(base64);
        Assert.True(bytes.Length > 0);
    }

    [Fact]
    public async Task ExecuteAsync_WithoutFinalJson_StillGeneratesDocument()
    {
        var input = JsonDocument.Parse(JsonSerializer.Serialize(new
        {
            patient = new { initials = "T.E." },
            session = new { date = "2026-02-01" }
        }));

        var result = await _sut.ExecuteAsync(input);

        Assert.True(result.RootElement.TryGetProperty("document_generated", out var docGen));
        Assert.Equal("completed", docGen.GetProperty("status").GetString());
    }

    [Fact]
    public async Task ExecuteAsync_PreservesOriginalInput()
    {
        var input = JsonDocument.Parse(JsonSerializer.Serialize(new
        {
            patient = new { initials = "J.P." },
            session = new { date = "2026-01-01" },
            final_json = new { sections = Array.Empty<object>() },
            some_other_key = "preserved"
        }));

        var result = await _sut.ExecuteAsync(input);

        Assert.True(result.RootElement.TryGetProperty("some_other_key", out var val));
        Assert.Equal("preserved", val.GetString());
    }

    [Fact]
    public async Task ExecuteAsync_GeneratesValidDocxBase64()
    {
        var input = JsonDocument.Parse(JsonSerializer.Serialize(new
        {
            patient = new { initials = "A.B." },
            final_json = new
            {
                sections = new[]
                {
                    new { key = "test", title = "Test", content = "Content", has_table = false }
                }
            }
        }));

        var result = await _sut.ExecuteAsync(input);

        var base64 = result.RootElement
            .GetProperty("document_generated")
            .GetProperty("docx_base64")
            .GetString()!;

        var bytes = Convert.FromBase64String(base64);
        // DOCX files start with PK (ZIP magic bytes: 0x50, 0x4B)
        Assert.Equal(0x50, bytes[0]);
        Assert.Equal(0x4B, bytes[1]);
    }

    [Fact]
    public async Task FallbackAsync_ReturnsSkippedStatus()
    {
        var input = JsonDocument.Parse(JsonSerializer.Serialize(new { reportId = Guid.NewGuid() }));
        var error = new Exception("DOCX generation failed");

        var result = await _sut.FallbackAsync(input, error);

        Assert.NotNull(result);
        var docGen = result!.RootElement.GetProperty("document_generated");
        Assert.Equal("skipped", docGen.GetProperty("status").GetString());
        Assert.Equal("DOCX generation failed", docGen.GetProperty("error").GetString());
    }
}
