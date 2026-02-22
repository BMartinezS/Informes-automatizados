using System.Text.Json;
using ReportAI.Core.DTOs;

namespace ReportAI.UnitTests.DTOs;

public class ApiResponseTests
{
    [Fact]
    public void ApiResponse_WithData_SerializesCorrectly()
    {
        var response = new ApiResponse<string>("hello");
        var json = JsonSerializer.Serialize(response);
        var deserialized = JsonSerializer.Deserialize<ApiResponse<string>>(json);

        Assert.Equal("hello", deserialized!.Data);
        Assert.Null(deserialized.Error);
        Assert.Null(deserialized.Metadata);
    }

    [Fact]
    public void ApiResponse_WithError_SerializesCorrectly()
    {
        var response = new ApiResponse<string>(null, "Not found");
        var json = JsonSerializer.Serialize(response);
        var deserialized = JsonSerializer.Deserialize<ApiResponse<string>>(json);

        Assert.Null(deserialized!.Data);
        Assert.Equal("Not found", deserialized.Error);
    }

    [Fact]
    public void ApiResponse_WithMetadata_SerializesCorrectly()
    {
        var metadata = new { requestId = "abc-123" };
        var response = new ApiResponse<int>(42, null, metadata);

        Assert.Equal(42, response.Data);
        Assert.Null(response.Error);
        Assert.NotNull(response.Metadata);
    }

    [Fact]
    public void PagedResponse_SerializesCorrectly()
    {
        var items = new List<string> { "a", "b", "c" };
        var response = new PagedResponse<string>(items, 10, 1, 3);

        Assert.Equal(3, response.Data.Count);
        Assert.Equal(10, response.Total);
        Assert.Equal(1, response.Page);
        Assert.Equal(3, response.PageSize);
        Assert.Null(response.Error);
    }

    [Fact]
    public void PagedResponse_WithError_SerializesCorrectly()
    {
        var response = new PagedResponse<string>([], 0, 1, 20, "Unauthorized");

        Assert.Empty(response.Data);
        Assert.Equal("Unauthorized", response.Error);
    }

    [Fact]
    public void ApiResponse_RecordEquality_WorksCorrectly()
    {
        var r1 = new ApiResponse<int>(42);
        var r2 = new ApiResponse<int>(42);

        Assert.Equal(r1, r2);
    }

    [Fact]
    public void PagedResponse_RecordEquality_WorksCorrectly()
    {
        var items = new List<string> { "a" };
        var r1 = new PagedResponse<string>(items, 1, 1, 20);
        var r2 = new PagedResponse<string>(items, 1, 1, 20);

        Assert.Equal(r1, r2);
    }
}
