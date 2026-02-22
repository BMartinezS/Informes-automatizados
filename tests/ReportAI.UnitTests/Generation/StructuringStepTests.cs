using System.Text.Json;
using Microsoft.Extensions.Options;
using Moq;
using ReportAI.Core.Configuration;
using ReportAI.Core.Interfaces;
using ReportAI.Core.Services.Generation;

namespace ReportAI.UnitTests.Generation;

public class StructuringStepTests
{
    private readonly Mock<ILlmClient> _llmMock;
    private readonly StructuringStep _sut;

    public StructuringStepTests()
    {
        _llmMock = new Mock<ILlmClient>();
        var options = Options.Create(new LlmModelOptions
        {
            LightModel = "test-light-model",
            StrongModel = "test-strong-model"
        });
        _sut = new StructuringStep(_llmMock.Object, options);
    }

    [Fact]
    public void StepNumber_Is2()
    {
        Assert.Equal(2, _sut.StepNumber);
    }

    [Fact]
    public void StepName_IsEstructuracion()
    {
        Assert.Equal("Estructuración", _sut.StepName);
    }

    [Fact]
    public async Task ExecuteAsync_CallsLlmWithLightModel()
    {
        var llmResponse = JsonSerializer.Serialize(new
        {
            sections = new[]
            {
                new { key = "objectives", raw_content = "Seguimiento de instrucciones", has_content = true }
            }
        });

        _llmMock
            .Setup(x => x.CompleteAsync(
                "test-light-model",
                It.IsAny<string>(),
                It.IsAny<string>(),
                It.IsAny<int>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(llmResponse);

        var input = JsonDocument.Parse(JsonSerializer.Serialize(new
        {
            reportId = Guid.NewGuid(),
            session = new { notes = "Paciente trabajó en seguimiento de instrucciones" },
            template_sections = new[] { new { key = "objectives", title = "Objetivos" } }
        }));

        var result = await _sut.ExecuteAsync(input);

        Assert.True(result.RootElement.TryGetProperty("structured_sections", out _));
        _llmMock.Verify(x => x.CompleteAsync(
            "test-light-model",
            It.IsAny<string>(),
            It.IsAny<string>(),
            2048,
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task ExecuteAsync_MergesResultIntoInput()
    {
        var llmResponse = JsonSerializer.Serialize(new
        {
            sections = new[]
            {
                new { key = "content", raw_content = "test", has_content = true }
            }
        });

        _llmMock
            .Setup(x => x.CompleteAsync(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<int>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(llmResponse);

        var reportId = Guid.NewGuid();
        var input = JsonDocument.Parse(JsonSerializer.Serialize(new { reportId }));

        var result = await _sut.ExecuteAsync(input);

        // Original data preserved
        Assert.True(result.RootElement.TryGetProperty("reportId", out var id));
        Assert.Equal(reportId, id.GetGuid());
        // New data added
        Assert.True(result.RootElement.TryGetProperty("structured_sections", out _));
    }

    [Fact]
    public async Task FallbackAsync_WhenLlmFails_ReturnsRawNotesInSection()
    {
        // Both attempts fail
        _llmMock
            .Setup(x => x.CompleteAsync(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<int>(), It.IsAny<CancellationToken>()))
            .ThrowsAsync(new Exception("LLM error"));

        var input = JsonDocument.Parse(JsonSerializer.Serialize(new
        {
            reportId = Guid.NewGuid(),
            session = new { notes = "Notas sin procesar" }
        }));

        var result = await _sut.FallbackAsync(input, new Exception("original error"));

        Assert.NotNull(result);
        Assert.True(result!.RootElement.TryGetProperty("structured_sections", out var sections));
        var sectionArray = sections.GetProperty("sections");
        Assert.Equal(1, sectionArray.GetArrayLength());
        Assert.Equal("Notas sin procesar", sectionArray[0].GetProperty("raw_content").GetString());
    }
}
