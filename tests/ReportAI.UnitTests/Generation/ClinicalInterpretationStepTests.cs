using System.Text.Json;
using Microsoft.Extensions.Options;
using Moq;
using ReportAI.Core.Configuration;
using ReportAI.Core.Interfaces;
using ReportAI.Core.Services.Generation;

namespace ReportAI.UnitTests.Generation;

public class ClinicalInterpretationStepTests
{
    private readonly Mock<ILlmClient> _llmMock;
    private readonly ClinicalInterpretationStep _sut;

    public ClinicalInterpretationStepTests()
    {
        _llmMock = new Mock<ILlmClient>();
        var options = Options.Create(new LlmModelOptions
        {
            LightModel = "test-light",
            StrongModel = "test-strong"
        });
        _sut = new ClinicalInterpretationStep(_llmMock.Object, options);
    }

    [Fact]
    public void StepNumber_Is4()
    {
        Assert.Equal(4, _sut.StepNumber);
    }

    [Fact]
    public void StepName_IsInterpretacionClinica()
    {
        Assert.Equal("Interpretación clínica", _sut.StepName);
    }

    [Fact]
    public async Task ExecuteAsync_CallsLlmWithStrongModel()
    {
        var llmResponse = JsonSerializer.Serialize(new
        {
            interpretations = new[]
            {
                new { section_key = "clinical_interpretation", content = "El paciente muestra progreso...", confidence_markers = Array.Empty<string>() }
            }
        });

        _llmMock
            .Setup(x => x.CompleteAsync("test-strong", It.IsAny<string>(), It.IsAny<string>(), It.IsAny<int>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(llmResponse);

        var input = JsonDocument.Parse(JsonSerializer.Serialize(new
        {
            reportId = Guid.NewGuid(),
            structured_sections = new { sections = Array.Empty<object>() },
            table_data = new { tables = Array.Empty<object>() }
        }));

        var result = await _sut.ExecuteAsync(input);

        Assert.True(result.RootElement.TryGetProperty("clinical_interpretations", out _));
        _llmMock.Verify(x => x.CompleteAsync("test-strong", It.IsAny<string>(), It.IsAny<string>(), 4096, It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task FallbackAsync_TriesLightModelAfterRetryFails()
    {
        _llmMock
            .Setup(x => x.CompleteAsync("test-strong", It.IsAny<string>(), It.IsAny<string>(), It.IsAny<int>(), It.IsAny<CancellationToken>()))
            .ThrowsAsync(new Exception("Strong model error"));

        var lightResponse = JsonSerializer.Serialize(new
        {
            interpretations = new[]
            {
                new { section_key = "fallback", content = "Interpretación limitada", confidence_markers = Array.Empty<string>() }
            }
        });

        _llmMock
            .Setup(x => x.CompleteAsync("test-light", It.IsAny<string>(), It.IsAny<string>(), It.IsAny<int>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(lightResponse);

        var input = JsonDocument.Parse(JsonSerializer.Serialize(new
        {
            structured_sections = new { },
            table_data = new { }
        }));

        var result = await _sut.FallbackAsync(input, new Exception("error"));

        Assert.NotNull(result);
        Assert.True(result!.RootElement.TryGetProperty("clinical_interpretations", out _));
    }

    [Fact]
    public async Task FallbackAsync_WhenAllModelsFail_ReturnsPlaceholder()
    {
        _llmMock
            .Setup(x => x.CompleteAsync(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<int>(), It.IsAny<CancellationToken>()))
            .ThrowsAsync(new Exception("All models failed"));

        var input = JsonDocument.Parse(JsonSerializer.Serialize(new
        {
            structured_sections = new { },
            table_data = new { }
        }));

        var result = await _sut.FallbackAsync(input, new Exception("error"));

        Assert.NotNull(result);
        var interpretations = result!.RootElement.GetProperty("clinical_interpretations").GetProperty("interpretations");
        var first = interpretations[0];
        Assert.Equal("Complete la interpretación clínica manualmente.", first.GetProperty("content").GetString());
    }
}
