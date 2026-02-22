using System.Text.Json;
using ReportAI.Core.Services.Generation;

namespace ReportAI.UnitTests.Generation;

public class TableGenerationStepTests
{
    private readonly TableGenerationStep _sut = new();

    [Fact]
    public void StepNumber_Is3()
    {
        Assert.Equal(3, _sut.StepNumber);
    }

    [Fact]
    public void StepName_IsGeneracionDeTablas()
    {
        Assert.Equal("Generación de tablas", _sut.StepName);
    }

    [Fact]
    public async Task ExecuteAsync_WithInstruments_BuildsTableData()
    {
        var input = JsonDocument.Parse(JsonSerializer.Serialize(new
        {
            reportId = Guid.NewGuid(),
            instruments_applied = new object[]
            {
                new { name = "ACIS", scores = new { comunicacion = 3, interaccion = 4 } },
                new { name = "MoCA", scores = new { total = 26 } }
            }
        }));

        var result = await _sut.ExecuteAsync(input);

        Assert.True(result.RootElement.TryGetProperty("table_data", out var tableData));
        Assert.True(tableData.TryGetProperty("tables", out var tables));
        Assert.Equal(2, tables.GetArrayLength());
    }

    [Fact]
    public async Task ExecuteAsync_WithoutInstruments_ReturnsEmptyTables()
    {
        var input = JsonDocument.Parse(JsonSerializer.Serialize(new
        {
            reportId = Guid.NewGuid()
        }));

        var result = await _sut.ExecuteAsync(input);

        Assert.True(result.RootElement.TryGetProperty("table_data", out var tableData));
        Assert.True(tableData.TryGetProperty("tables", out var tables));
        Assert.Equal(0, tables.GetArrayLength());
    }

    [Fact]
    public async Task ExecuteAsync_PreservesOriginalInput()
    {
        var reportId = Guid.NewGuid();
        var input = JsonDocument.Parse(JsonSerializer.Serialize(new
        {
            reportId,
            session = new { notes = "test" }
        }));

        var result = await _sut.ExecuteAsync(input);

        Assert.True(result.RootElement.TryGetProperty("reportId", out var id));
        Assert.Equal(reportId, id.GetGuid());
        Assert.True(result.RootElement.TryGetProperty("session", out _));
    }

    [Fact]
    public async Task ExecuteAsync_InstrumentNameExtractedCorrectly()
    {
        var input = JsonDocument.Parse(JsonSerializer.Serialize(new
        {
            instruments_applied = new[]
            {
                new { name = "Test Instrument", scores = new { value = 5 } }
            }
        }));

        var result = await _sut.ExecuteAsync(input);
        var tables = result.RootElement.GetProperty("table_data").GetProperty("tables");
        var firstTable = tables[0];
        Assert.Equal("Test Instrument", firstTable.GetProperty("instrument_name").GetString());
    }

    [Fact]
    public async Task FallbackAsync_ReturnsEmptyTablesWithWarning()
    {
        var input = JsonDocument.Parse(JsonSerializer.Serialize(new { reportId = Guid.NewGuid() }));
        var error = new Exception("Processing error");

        var result = await _sut.FallbackAsync(input, error);

        Assert.NotNull(result);
        Assert.True(result!.RootElement.TryGetProperty("table_data", out var tableData));
        Assert.True(tableData.TryGetProperty("warning", out var warning));
        Assert.Equal("Verifique los puntajes ingresados.", warning.GetString());
    }
}
