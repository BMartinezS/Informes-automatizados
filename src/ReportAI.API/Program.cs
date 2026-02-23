using System.Text;
using System.Threading.RateLimiting;
using Hangfire;
using Hangfire.Redis.StackExchange;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using ReportAI.API.Hubs;
using ReportAI.API.Middleware;
using ReportAI.API.Services;
using ReportAI.Core.Configuration;
using ReportAI.Core.Interfaces;
using ReportAI.Core.Services.Generation;
using ReportAI.Infrastructure;
using ReportAI.Infrastructure.Data;
using ReportAI.Infrastructure.Encryption;
using ReportAI.Infrastructure.ExternalServices;
using ReportAI.Infrastructure.Services;
using Serilog;
using StackExchange.Redis;

var builder = WebApplication.CreateBuilder(args);

// Serilog
builder.Host.UseSerilog((context, config) =>
    config.ReadFrom.Configuration(context.Configuration)
          .WriteTo.Console());

// Controllers
builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.PropertyNamingPolicy = System.Text.Json.JsonNamingPolicy.CamelCase;
    });

// Swagger
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo { Title = "ReportAI API", Version = "v1" });
    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Description = "JWT Authorization header. Example: \"Bearer {token}\"",
        Name = "Authorization",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.ApiKey,
        Scheme = "Bearer"
    });
    c.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" }
            },
            Array.Empty<string>()
        }
    });
});

// Database
builder.Services.AddDbContext<AppDbContext>((serviceProvider, options) =>
{
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection"));
});

// Redis
var redisConnectionString = builder.Configuration["Redis:ConnectionString"] ?? "localhost:6379";
var redisMultiplexer = ConnectionMultiplexer.Connect(redisConnectionString);
builder.Services.AddSingleton<IConnectionMultiplexer>(redisMultiplexer);
builder.Services.AddStackExchangeRedisCache(options =>
{
    options.ConnectionMultiplexerFactory = () => Task.FromResult<IConnectionMultiplexer>(redisMultiplexer);
});

// Hangfire (background jobs)
builder.Services.AddHangfire(config =>
{
    config.UseRedisStorage(redisMultiplexer, new RedisStorageOptions
    {
        Prefix = "reportai:hangfire:",
        Db = 1
    });
});
builder.Services.AddHangfireServer(options =>
{
    options.WorkerCount = builder.Configuration.GetValue("Hangfire:WorkerCount", 2);
    options.Queues = ["generation", "default"];
});

// LLM model configuration
builder.Services.Configure<LlmModelOptions>(
    builder.Configuration.GetSection(LlmModelOptions.SectionName));

// Tenant context (scoped per request)
builder.Services.AddScoped<TenantContext>();
builder.Services.AddScoped<ITenantContext>(sp => sp.GetRequiredService<TenantContext>());

// Application services
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddSingleton<ITokenService, TokenService>();
builder.Services.AddSingleton<IEncryptionService, EncryptionService>();
builder.Services.AddScoped<IPatientService, PatientService>();
builder.Services.AddScoped<IAuditService, AuditService>();
builder.Services.AddScoped<ISessionService, SessionService>();
builder.Services.AddScoped<IInstrumentService, InstrumentService>();
builder.Services.AddScoped<IReportService, ReportService>();
builder.Services.AddScoped<IGenerationQueryService, GenerationQueryService>();
builder.Services.AddScoped<ITemplateService, TemplateService>();
builder.Services.AddScoped<ITemplateInferenceService, TemplateInferenceService>();
builder.Services.AddScoped<INotificationService, NotificationService>();
builder.Services.AddScoped<ISupportService, SupportService>();
builder.Services.AddScoped<IAudioService, AudioService>();
builder.Services.AddHttpClient<IStorageService, ReportAI.Infrastructure.ExternalServices.MinioStorageService>();
builder.Services.AddHttpClient<ReportAI.Infrastructure.ExternalServices.WhisperClient>();
builder.Services.AddHttpClient<IEmbeddingService, EmbeddingService>();

// Generation pipeline
builder.Services.AddScoped<IContextDataProvider, ContextDataProvider>();
builder.Services.AddScoped<IGenerationNotifier, GenerationNotifier>();
builder.Services.AddScoped<IGenerationPipelineService, GenerationPipelineService>();
builder.Services.AddScoped<ISectionGenerationService, SectionGenerationService>();
builder.Services.AddScoped<ILivingBuilderService, LivingBuilderService>();
builder.Services.AddScoped<IInlineAiService, InlineAiService>();
builder.Services.AddScoped<IVectorizationService, VectorizationService>();
builder.Services.AddHttpClient("DocxImages");
builder.Services.AddSingleton<ITiptapToDocxConverter>(sp =>
    new TiptapToDocxConverter(sp.GetRequiredService<IHttpClientFactory>()));
builder.Services.AddHttpClient<ILlmClient, OpenAiChatClient>();

// Pipeline steps (registered as IEnumerable<IPipelineStep>)
builder.Services.AddScoped<IPipelineStep, ContextPreparationStep>();
builder.Services.AddScoped<IPipelineStep, StructuringStep>();
builder.Services.AddScoped<IPipelineStep, TableGenerationStep>();
builder.Services.AddScoped<IPipelineStep, ClinicalInterpretationStep>();
builder.Services.AddScoped<IPipelineStep, FinalRedactionStep>();
builder.Services.AddScoped<IPipelineStep, DocumentGenerationStep>();
builder.Services.AddScoped<IPipelineStep, ValidationStep>();

// SignalR
builder.Services.AddSignalR();

// JWT Authentication
var jwtSecret = builder.Configuration["Jwt:Secret"] ?? throw new InvalidOperationException("JWT secret not configured");
var jwtIssuer = builder.Configuration["Jwt:Issuer"] ?? "reportai";
var jwtAudience = builder.Configuration["Jwt:Audience"] ?? "reportai-web";

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSecret)),
            ValidateIssuer = true,
            ValidIssuer = jwtIssuer,
            ValidateAudience = true,
            ValidAudience = jwtAudience,
            ValidateLifetime = true,
            ClockSkew = TimeSpan.Zero
        };

        // SignalR: leer JWT desde query string porque WebSocket no soporta headers
        options.Events = new JwtBearerEvents
        {
            OnMessageReceived = context =>
            {
                var accessToken = context.Request.Query["access_token"];
                var path = context.HttpContext.Request.Path;
                if (!string.IsNullOrEmpty(accessToken) && path.StartsWithSegments("/hubs"))
                {
                    context.Token = accessToken;
                }
                return Task.CompletedTask;
            }
        };
    });

builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("Admin", policy =>
        policy.RequireRole("admin", "clinical_director"));
});

// Rate limiting (.NET 8 built-in)
var rateLimitPermitLimit = builder.Configuration.GetValue("RateLimiting:PermitLimit", 30);
var rateLimitWindowSeconds = builder.Configuration.GetValue("RateLimiting:WindowSeconds", 60);
var generationPermitLimit = builder.Configuration.GetValue("RateLimiting:GenerationPermitLimit", 5);
var generationWindowSeconds = builder.Configuration.GetValue("RateLimiting:GenerationWindowSeconds", 60);

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;

    // General per-user policy
    options.AddPolicy("per-user", context =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: context.User?.FindFirst("sub")?.Value ?? context.Connection.RemoteIpAddress?.ToString() ?? "anonymous",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = rateLimitPermitLimit,
                Window = TimeSpan.FromSeconds(rateLimitWindowSeconds)
            }));

    // Stricter policy for generation endpoint
    options.AddPolicy("generation", context =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: context.User?.FindFirst("sub")?.Value ?? "anonymous",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = generationPermitLimit,
                Window = TimeSpan.FromSeconds(generationWindowSeconds)
            }));
});

// CORS
builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        policy.WithOrigins(builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? ["http://localhost:4200"])
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials();
    });
});

var app = builder.Build();

// Middleware pipeline
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
    app.UseHangfireDashboard("/hangfire", new DashboardOptions
    {
        Authorization = [] // No auth in dev
    });
}

app.UseMiddleware<ExceptionHandlerMiddleware>();
app.UseRateLimiter();
app.UseCors();
app.UseAuthentication();
app.UseMiddleware<TenantResolutionMiddleware>();
app.UseAuthorization();
app.MapControllers();
app.MapHub<GenerationHub>("/hubs/generation");

// Auto-migrate in development
if (app.Environment.IsDevelopment())
{
    using var scope = app.Services.CreateScope();
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    await db.Database.MigrateAsync();
}

app.Run();
