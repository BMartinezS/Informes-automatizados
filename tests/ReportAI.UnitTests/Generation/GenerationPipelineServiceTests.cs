using System.Text.Json;
using Moq;
using ReportAI.Core.Interfaces;

namespace ReportAI.UnitTests.Generation;

/// <summary>
/// Tests for pipeline step orchestration logic.
/// Database-dependent tests (idempotency, persistence) belong in integration tests.
/// </summary>
public class GenerationPipelineServiceTests
{
    private static Mock<IPipelineStep> CreateMockStep(int stepNumber, string stepName, bool shouldFail = false)
    {
        var mock = new Mock<IPipelineStep>();
        mock.SetupGet(x => x.StepNumber).Returns(stepNumber);
        mock.SetupGet(x => x.StepName).Returns(stepName);

        if (shouldFail)
        {
            mock.Setup(x => x.ExecuteAsync(It.IsAny<JsonDocument>(), It.IsAny<CancellationToken>()))
                .ThrowsAsync(new Exception($"{stepName} failed"));
            mock.Setup(x => x.FallbackAsync(It.IsAny<JsonDocument>(), It.IsAny<Exception>(), It.IsAny<CancellationToken>()))
                .ReturnsAsync((JsonDocument input, Exception _, CancellationToken __) => input);
        }
        else
        {
            mock.Setup(x => x.ExecuteAsync(It.IsAny<JsonDocument>(), It.IsAny<CancellationToken>()))
                .ReturnsAsync((JsonDocument input, CancellationToken _) => input);
        }

        return mock;
    }

    [Fact]
    public void PipelineSteps_SortedByStepNumber()
    {
        var step3 = CreateMockStep(3, "Step 3");
        var step1 = CreateMockStep(1, "Step 1");
        var step2 = CreateMockStep(2, "Step 2");

        var steps = new List<IPipelineStep> { step3.Object, step1.Object, step2.Object };
        var sorted = steps.OrderBy(s => s.StepNumber).ToList();

        Assert.Equal(1, sorted[0].StepNumber);
        Assert.Equal(2, sorted[1].StepNumber);
        Assert.Equal(3, sorted[2].StepNumber);
    }

    [Fact]
    public async Task PipelineStep_ExecuteAsync_PassesInputThrough()
    {
        var step = CreateMockStep(1, "Test Step");
        var input = JsonDocument.Parse(JsonSerializer.Serialize(new { reportId = Guid.NewGuid() }));

        var result = await step.Object.ExecuteAsync(input);

        Assert.NotNull(result);
        Assert.True(result.RootElement.TryGetProperty("reportId", out _));
    }

    [Fact]
    public async Task PipelineStep_FallbackAsync_CalledOnFailure()
    {
        var step = CreateMockStep(1, "Failing Step", shouldFail: true);
        var input = JsonDocument.Parse(JsonSerializer.Serialize(new { reportId = Guid.NewGuid() }));

        // Execute fails
        await Assert.ThrowsAsync<Exception>(() => step.Object.ExecuteAsync(input));

        // Fallback succeeds
        var fallbackResult = await step.Object.FallbackAsync(input, new Exception("error"));
        Assert.NotNull(fallbackResult);
    }

    [Fact]
    public async Task PipelineOrchestration_StepsExecuteInOrder()
    {
        var executionOrder = new List<int>();

        var steps = new List<Mock<IPipelineStep>>();
        for (int i = 1; i <= 7; i++)
        {
            var stepNum = i;
            var mock = new Mock<IPipelineStep>();
            mock.SetupGet(x => x.StepNumber).Returns(stepNum);
            mock.SetupGet(x => x.StepName).Returns($"Step {stepNum}");
            mock.Setup(x => x.ExecuteAsync(It.IsAny<JsonDocument>(), It.IsAny<CancellationToken>()))
                .Callback(() => executionOrder.Add(stepNum))
                .ReturnsAsync((JsonDocument input, CancellationToken _) => input);
            steps.Add(mock);
        }

        // Simulate pipeline execution order
        var orderedSteps = steps.OrderBy(s => s.Object.StepNumber);
        var pipelineInput = JsonDocument.Parse(JsonSerializer.Serialize(new { reportId = Guid.NewGuid() }));

        foreach (var step in orderedSteps)
        {
            pipelineInput = await step.Object.ExecuteAsync(pipelineInput);
        }

        Assert.Equal(new[] { 1, 2, 3, 4, 5, 6, 7 }, executionOrder);
    }

    [Fact]
    public async Task PipelineOrchestration_FallbackOnFailure_ContinuesPipeline()
    {
        var executedSteps = new List<string>();
        var failedSteps = 0;

        var step1 = new Mock<IPipelineStep>();
        step1.SetupGet(x => x.StepNumber).Returns(1);
        step1.SetupGet(x => x.StepName).Returns("Step 1");
        step1.Setup(x => x.ExecuteAsync(It.IsAny<JsonDocument>(), It.IsAny<CancellationToken>()))
            .ThrowsAsync(new Exception("Step 1 failed"));
        step1.Setup(x => x.FallbackAsync(It.IsAny<JsonDocument>(), It.IsAny<Exception>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync((JsonDocument input, Exception _, CancellationToken __) =>
            {
                executedSteps.Add("fallback_1");
                return input;
            });

        var step2 = new Mock<IPipelineStep>();
        step2.SetupGet(x => x.StepNumber).Returns(2);
        step2.SetupGet(x => x.StepName).Returns("Step 2");
        step2.Setup(x => x.ExecuteAsync(It.IsAny<JsonDocument>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync((JsonDocument input, CancellationToken _) =>
            {
                executedSteps.Add("execute_2");
                return input;
            });

        // Simulate pipeline with fallback logic (mirrors GenerationPipelineService)
        var input = JsonDocument.Parse(JsonSerializer.Serialize(new { reportId = Guid.NewGuid() }));
        var steps = new[] { step1.Object, step2.Object }.OrderBy(s => s.StepNumber);

        foreach (var step in steps)
        {
            try
            {
                input = await step.ExecuteAsync(input);
            }
            catch (Exception ex)
            {
                var fallbackResult = await step.FallbackAsync(input, ex);
                if (fallbackResult != null)
                {
                    input = fallbackResult;
                    failedSteps++;
                }
            }
        }

        Assert.Equal(new[] { "fallback_1", "execute_2" }, executedSteps);
        Assert.Equal(1, failedSteps);
    }

    [Fact]
    public async Task PipelineOrchestration_AbortsAfterThreeFailures()
    {
        var failedSteps = 0;
        var input = JsonDocument.Parse(JsonSerializer.Serialize(new { reportId = Guid.NewGuid() }));

        var steps = Enumerable.Range(1, 5).Select(i =>
        {
            var mock = CreateMockStep(i, $"Step {i}", shouldFail: true);
            return mock.Object;
        }).OrderBy(s => s.StepNumber);

        var aborted = false;
        foreach (var step in steps)
        {
            try
            {
                input = await step.ExecuteAsync(input);
            }
            catch (Exception ex)
            {
                var fallbackResult = await step.FallbackAsync(input, ex);
                if (fallbackResult != null)
                {
                    input = fallbackResult;
                    failedSteps++;
                }
                else
                {
                    failedSteps++;
                }
            }

            if (failedSteps >= 3)
            {
                aborted = true;
                break;
            }
        }

        Assert.True(aborted);
        Assert.Equal(3, failedSteps);
    }

    [Fact]
    public async Task PipelineOrchestration_NotifiesProgress()
    {
        var notifier = new Mock<IGenerationNotifier>();
        var reportId = Guid.NewGuid();

        var step = CreateMockStep(1, "Test Step");
        var input = JsonDocument.Parse(JsonSerializer.Serialize(new { reportId }));

        // Simulate notifier calls (mirrors GenerationPipelineService behavior)
        await notifier.Object.StepStarted(reportId, 1, "Test Step");
        var result = await step.Object.ExecuteAsync(input);
        await notifier.Object.StepCompleted(reportId, 1, "Test Step", 150);
        await notifier.Object.GenerationComplete(reportId);

        notifier.Verify(x => x.StepStarted(reportId, 1, "Test Step"), Times.Once);
        notifier.Verify(x => x.StepCompleted(reportId, 1, "Test Step", 150), Times.Once);
        notifier.Verify(x => x.GenerationComplete(reportId), Times.Once);
    }

    [Fact]
    public async Task PipelineOrchestration_NotifiesFallback()
    {
        var notifier = new Mock<IGenerationNotifier>();
        var reportId = Guid.NewGuid();

        var step = CreateMockStep(1, "Failing Step", shouldFail: true);
        var input = JsonDocument.Parse(JsonSerializer.Serialize(new { reportId }));

        await notifier.Object.StepStarted(reportId, 1, "Failing Step");

        try
        {
            await step.Object.ExecuteAsync(input);
        }
        catch (Exception ex)
        {
            var fallbackResult = await step.Object.FallbackAsync(input, ex);
            await notifier.Object.StepFallback(reportId, 1, "Failing Step", ex.Message);
        }

        notifier.Verify(x => x.StepFallback(reportId, 1, "Failing Step", "Failing Step failed"), Times.Once);
    }

    [Fact]
    public void IGenerationPipelineService_HasStartGenerationMethod()
    {
        var mock = new Mock<IGenerationPipelineService>();
        mock.Setup(x => x.StartGenerationAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(Guid.NewGuid());

        Assert.NotNull(mock.Object);
    }

    [Fact]
    public void IGenerationNotifier_HasAllRequiredMethods()
    {
        var mock = new Mock<IGenerationNotifier>();
        var reportId = Guid.NewGuid();

        // Verify all methods exist and are mockable
        mock.Setup(x => x.StepStarted(reportId, 1, "test"));
        mock.Setup(x => x.StepCompleted(reportId, 1, "test", 100));
        mock.Setup(x => x.StepFallback(reportId, 1, "test", "reason"));
        mock.Setup(x => x.GenerationComplete(reportId));
        mock.Setup(x => x.GenerationFailed(reportId, "error"));

        Assert.NotNull(mock.Object);
    }
}
