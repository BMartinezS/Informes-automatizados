using System.Security.Claims;
using ReportAI.Infrastructure;

namespace ReportAI.API.Middleware;

public class TenantResolutionMiddleware
{
    private readonly RequestDelegate _next;

    public TenantResolutionMiddleware(RequestDelegate next)
    {
        _next = next;
    }

    public async Task InvokeAsync(HttpContext context, TenantContext tenantContext)
    {
        // Skip tenant resolution for non-authenticated endpoints
        if (context.User.Identity?.IsAuthenticated != true)
        {
            await _next(context);
            return;
        }

        // Extract tenant from header
        var tenantHeader = context.Request.Headers["X-Tenant-Id"].FirstOrDefault();
        var tenantClaim = context.User.FindFirst("tenant_id")?.Value;

        if (string.IsNullOrEmpty(tenantHeader) && string.IsNullOrEmpty(tenantClaim))
        {
            context.Response.StatusCode = 400;
            await context.Response.WriteAsync("Missing X-Tenant-Id header");
            return;
        }

        var tenantIdStr = tenantHeader ?? tenantClaim!;
        if (!Guid.TryParse(tenantIdStr, out var tenantId))
        {
            context.Response.StatusCode = 400;
            await context.Response.WriteAsync("Invalid X-Tenant-Id");
            return;
        }

        // Validate tenant matches JWT claim
        if (!string.IsNullOrEmpty(tenantClaim) && !string.IsNullOrEmpty(tenantHeader))
        {
            if (tenantClaim != tenantHeader)
            {
                context.Response.StatusCode = 403;
                await context.Response.WriteAsync("Tenant mismatch");
                return;
            }
        }

        tenantContext.TenantId = tenantId;

        var subClaim = context.User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                    ?? context.User.FindFirst("sub")?.Value;
        if (Guid.TryParse(subClaim, out var professionalId))
        {
            tenantContext.ProfessionalId = professionalId;
        }

        tenantContext.Role = context.User.FindFirst(ClaimTypes.Role)?.Value
                          ?? context.User.FindFirst("role")?.Value
                          ?? string.Empty;

        await _next(context);
    }
}
