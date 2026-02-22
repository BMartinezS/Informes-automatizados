using Microsoft.AspNetCore.Mvc;
using ReportAI.Core.Interfaces;
using ReportAI.Infrastructure.Data;
using StackExchange.Redis;

namespace ReportAI.API.Controllers;

[ApiController]
[Route("health")]
public class HealthController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly IConnectionMultiplexer _redis;
    private readonly IStorageService _storage;

    public HealthController(AppDbContext db, IConnectionMultiplexer redis, IStorageService storage)
    {
        _db = db;
        _redis = redis;
        _storage = storage;
    }

    [HttpGet]
    public async Task<IActionResult> GetHealth()
    {
        var checks = new Dictionary<string, object>();
        var allHealthy = true;

        // Database check
        try
        {
            await _db.Database.CanConnectAsync();
            checks["database"] = new { status = "healthy" };
        }
        catch (Exception ex)
        {
            checks["database"] = new { status = "unhealthy", error = ex.Message };
            allHealthy = false;
        }

        // Redis check
        try
        {
            var db = _redis.GetDatabase();
            var pong = await db.PingAsync();
            checks["redis"] = new { status = "healthy", latencyMs = pong.TotalMilliseconds };
        }
        catch (Exception ex)
        {
            checks["redis"] = new { status = "unhealthy", error = ex.Message };
            allHealthy = false;
        }

        // Storage (MinIO/S3) check
        try
        {
            await _storage.BucketExistsAsync("reportai");
            checks["storage"] = new { status = "healthy" };
        }
        catch (Exception ex)
        {
            checks["storage"] = new { status = "unhealthy", error = ex.Message };
            allHealthy = false;
        }

        checks["api"] = new { status = "healthy", version = "1.0.0" };
        checks["timestamp"] = DateTime.UtcNow;

        return allHealthy ? Ok(checks) : StatusCode(503, checks);
    }
}
