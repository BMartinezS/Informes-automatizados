using System.Text.Json;
using Moq;
using ReportAI.Core.Interfaces;
using ReportAI.Core.Services.Generation;

namespace ReportAI.UnitTests.Generation;

public class ContextPreparationStepTests
{
    private readonly Mock<IContextDataProvider> _contextProviderMock;
    private readonly ContextPreparationStep _sut;

    public ContextPreparationStepTests()
    {
        _contextProviderMock = new Mock<IContextDataProvider>();
        _sut = new ContextPreparationStep(_contextProviderMock.Object);
    }

    [Fact]
    public void StepNumber_Is1()
    {
        Assert.Equal(1, _sut.StepNumber);
    }

    [Fact]
    public void StepName_IsPreparacionDeContexto()
    {
        Assert.Equal("Preparación de contexto", _sut.StepName);
    }

    [Fact]
    public async Task ExecuteAsync_ReturnsContextBundle()
    {
        var reportId = Guid.NewGuid();
        var input = JsonDocument.Parse(JsonSerializer.Serialize(new { reportId }));
        var expectedBundle = JsonDocument.Parse(JsonSerializer.Serialize(new
        {
            reportId,
            session = new { notes = "Notas de prueba", date = "2026-01-15" },
            patient = new { initials = "J.P.G.", diagnosis = "DI Leve" }
        }));

        _contextProviderMock
            .Setup(x => x.GetContextBundleAsync(reportId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(expectedBundle);

        var result = await _sut.ExecuteAsync(input);

        Assert.NotNull(result);
        Assert.True(result.RootElement.TryGetProperty("session", out _));
        Assert.True(result.RootElement.TryGetProperty("patient", out _));
    }

    [Fact]
    public async Task FallbackAsync_ReturnsLimitedContext()
    {
        var reportId = Guid.NewGuid();
        var input = JsonDocument.Parse(JsonSerializer.Serialize(new { reportId }));
        var error = new Exception("DB connection failed");

        var result = await _sut.FallbackAsync(input, error);

        Assert.NotNull(result);
        Assert.True(result!.RootElement.TryGetProperty("context_limited", out var limited));
        Assert.True(limited.GetBoolean());
        Assert.True(result.RootElement.TryGetProperty("error", out var errorProp));
        Assert.Equal("DB connection failed", errorProp.GetString());
    }

    [Fact]
    public async Task FallbackAsync_PreservesReportId()
    {
        var reportId = Guid.NewGuid();
        var input = JsonDocument.Parse(JsonSerializer.Serialize(new { reportId }));

        var result = await _sut.FallbackAsync(input, new Exception("error"));

        Assert.NotNull(result);
        var actualId = result!.RootElement.GetProperty("reportId").GetGuid();
        Assert.Equal(reportId, actualId);
    }
}
