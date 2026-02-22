using System.Text.Json;
using Microsoft.Extensions.Options;
using Moq;
using ReportAI.Core.Configuration;
using ReportAI.Core.Interfaces;
using ReportAI.Core.Services.Generation;

namespace ReportAI.UnitTests.Generation;

public class ValidationStepTests
{
    private readonly Mock<ILlmClient> _llmMock;
    private readonly ValidationStep _sut;

    public ValidationStepTests()
    {
        _llmMock = new Mock<ILlmClient>();
        var options = Options.Create(new LlmModelOptions
        {
            LightModel = "test-light",
            StrongModel = "test-strong"
        });
        _sut = new ValidationStep(_llmMock.Object, options);
    }

    [Fact]
    public void StepNumber_Is7()
    {
        Assert.Equal(7, _sut.StepNumber);
    }

    [Fact]
    public void StepName_IsValidacionAutomatica()
    {
        Assert.Equal("Validación automática", _sut.StepName);
    }

    [Fact]
    public async Task ExecuteAsync_CallsLlmWithLightModel()
    {
        var llmResponse = JsonSerializer.Serialize(new
        {
            valid = true,
            issues = Array.Empty<string>(),
            validation_questions = Array.Empty<string>()
        });

        _llmMock
            .Setup(x => x.CompleteAsync("test-light", It.IsAny<string>(), It.IsAny<string>(), It.IsAny<int>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(llmResponse);

        var input = JsonDocument.Parse(JsonSerializer.Serialize(new
        {
            final_json = new { sections = Array.Empty<object>() },
            session = new { notes = "Notas de prueba" },
            instruments_applied = Array.Empty<object>()
        }));

        var result = await _sut.ExecuteAsync(input);

        Assert.True(result.RootElement.TryGetProperty("validation_result", out var validation));
        Assert.True(validation.GetProperty("valid").GetBoolean());
        _llmMock.Verify(x => x.CompleteAsync("test-light", It.IsAny<string>(), It.IsAny<string>(), 2048, It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task ExecuteAsync_WithIssues_ReturnsIssuesList()
    {
        var llmResponse = JsonSerializer.Serialize(new
        {
            valid = false,
            issues = new[] { "Puntaje no coincide con datos ingresados" },
            validation_questions = new[] { "¿El puntaje MoCA de 26 es correcto?" }
        });

        _llmMock
            .Setup(x => x.CompleteAsync(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<int>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(llmResponse);

        var input = JsonDocument.Parse(JsonSerializer.Serialize(new
        {
            final_json = new { },
            session = new { notes = "MoCA: 26" }
        }));

        var result = await _sut.ExecuteAsync(input);
        var validation = result.RootElement.GetProperty("validation_result");

        Assert.False(validation.GetProperty("valid").GetBoolean());
        Assert.Equal(1, validation.GetProperty("issues").GetArrayLength());
    }

    [Fact]
    public async Task FallbackAsync_ReturnsSkippedValidation()
    {
        var input = JsonDocument.Parse(JsonSerializer.Serialize(new { reportId = Guid.NewGuid() }));

        var result = await _sut.FallbackAsync(input, new Exception("LLM error"));

        Assert.NotNull(result);
        var validation = result!.RootElement.GetProperty("validation_result");
        Assert.True(validation.GetProperty("valid").GetBoolean());
        Assert.True(validation.GetProperty("skipped").GetBoolean());
    }

    [Fact]
    public async Task FallbackAsync_PreservesOriginalInput()
    {
        var reportId = Guid.NewGuid();
        var input = JsonDocument.Parse(JsonSerializer.Serialize(new
        {
            reportId,
            final_json = new { sections = Array.Empty<object>() }
        }));

        var result = await _sut.FallbackAsync(input, new Exception("error"));

        Assert.NotNull(result);
        Assert.True(result!.RootElement.TryGetProperty("reportId", out var id));
        Assert.Equal(reportId, id.GetGuid());
    }
}
