using System.Text.Json;
using Microsoft.Extensions.Options;
using Moq;
using ReportAI.Core.Configuration;
using ReportAI.Core.Interfaces;
using ReportAI.Core.Services.Generation;

namespace ReportAI.UnitTests.Generation;

public class FinalRedactionStepTests
{
    private readonly Mock<ILlmClient> _llmMock;
    private readonly FinalRedactionStep _sut;

    public FinalRedactionStepTests()
    {
        _llmMock = new Mock<ILlmClient>();
        var options = Options.Create(new LlmModelOptions
        {
            LightModel = "test-light",
            StrongModel = "test-strong"
        });
        _sut = new FinalRedactionStep(_llmMock.Object, options);
    }

    [Fact]
    public void StepNumber_Is5()
    {
        Assert.Equal(5, _sut.StepNumber);
    }

    [Fact]
    public void StepName_IsRedaccionFinal()
    {
        Assert.Equal("Redacción final", _sut.StepName);
    }

    [Fact]
    public async Task ExecuteAsync_CallsLlmWithStrongModel()
    {
        var llmResponse = JsonSerializer.Serialize(new
        {
            sections = new[]
            {
                new { key = "session_summary", title = "Resumen de sesión", content = "El paciente asistió...", has_table = false }
            }
        });

        _llmMock
            .Setup(x => x.CompleteAsync("test-strong", It.IsAny<string>(), It.IsAny<string>(), It.IsAny<int>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(llmResponse);

        var input = JsonDocument.Parse(JsonSerializer.Serialize(new
        {
            reportId = Guid.NewGuid(),
            structured_sections = new { sections = Array.Empty<object>() },
            table_data = new { },
            clinical_interpretations = new { },
            patient = new { initials = "J.P." },
            session = new { notes = "test" },
            writing_preferences = new { }
        }));

        var result = await _sut.ExecuteAsync(input);

        Assert.True(result.RootElement.TryGetProperty("final_json", out var finalJson));
        Assert.True(finalJson.TryGetProperty("sections", out _));
        _llmMock.Verify(x => x.CompleteAsync("test-strong", It.IsAny<string>(), It.IsAny<string>(), 4096, It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task FallbackAsync_WhenAllFail_UsesStructuredSectionsAsIs()
    {
        _llmMock
            .Setup(x => x.CompleteAsync(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<int>(), It.IsAny<CancellationToken>()))
            .ThrowsAsync(new Exception("All LLM calls failed"));

        var input = JsonDocument.Parse(JsonSerializer.Serialize(new
        {
            structured_sections = new
            {
                sections = new[]
                {
                    new { key = "objectives", raw_content = "Objetivo 1: logrado", has_content = true }
                }
            }
        }));

        var result = await _sut.FallbackAsync(input, new Exception("error"));

        Assert.NotNull(result);
        Assert.True(result!.RootElement.TryGetProperty("final_json", out var finalJson));
        Assert.True(finalJson.TryGetProperty("sections", out var sections));
        Assert.Equal(1, sections.GetArrayLength());
        Assert.Equal("Objetivo 1: logrado", sections[0].GetProperty("content").GetString());
    }

    [Fact]
    public async Task FallbackAsync_WhenNoStructuredSections_ReturnsEmptySections()
    {
        _llmMock
            .Setup(x => x.CompleteAsync(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<int>(), It.IsAny<CancellationToken>()))
            .ThrowsAsync(new Exception("fail"));

        var input = JsonDocument.Parse(JsonSerializer.Serialize(new { reportId = Guid.NewGuid() }));

        var result = await _sut.FallbackAsync(input, new Exception("error"));

        Assert.NotNull(result);
        Assert.True(result!.RootElement.TryGetProperty("final_json", out var finalJson));
        Assert.True(finalJson.TryGetProperty("sections", out var sections));
        Assert.Equal(0, sections.GetArrayLength());
    }
}
