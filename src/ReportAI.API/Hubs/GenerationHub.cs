using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace ReportAI.API.Hubs;

[Authorize]
public class GenerationHub : Hub
{
    public async Task JoinReportGroup(string reportId)
    {
        await Groups.AddToGroupAsync(Context.ConnectionId, $"report_{reportId}");
    }

    public async Task LeaveReportGroup(string reportId)
    {
        await Groups.RemoveFromGroupAsync(Context.ConnectionId, $"report_{reportId}");
    }
}
