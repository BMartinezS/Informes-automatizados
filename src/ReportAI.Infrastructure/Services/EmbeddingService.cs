using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using ReportAI.Core.Entities;
using ReportAI.Core.Interfaces;
using ReportAI.Infrastructure.Data;

namespace ReportAI.Infrastructure.Services;

public class EmbeddingService : IEmbeddingService
{
    private readonly AppDbContext _db;
    private readonly HttpClient _http;
    private readonly ILogger<EmbeddingService> _logger;
    private readonly string _apiKey;

    public EmbeddingService(AppDbContext db, HttpClient http, IConfiguration config, ILogger<EmbeddingService> logger)
    {
        _db = db;
        _http = http;
        _logger = logger;
        _apiKey = config["OpenAI:ApiKey"] ?? "";
        _http.BaseAddress = new Uri("https://api.openai.com/");
        if (!string.IsNullOrEmpty(_apiKey))
            _http.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", _apiKey);
    }

    public async Task GenerateEmbeddingAsync(Guid tenantId, string sourceType, Guid sourceId, Guid patientId, Guid? professionalId, string contentText, Dictionary<string, object>? metadata = null, CancellationToken ct = default)
    {
        float[]? vector = null;

        if (!string.IsNullOrEmpty(_apiKey))
        {
            try
            {
                vector = await GetEmbeddingVectorAsync(contentText, ct);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Failed to generate embedding vector, storing without vector");
            }
        }

        var embedding = new Embedding
        {
            TenantId = tenantId,
            SourceType = sourceType,
            SourceId = sourceId,
            PatientId = patientId,
            ProfessionalId = professionalId,
            ContentText = contentText,
            EmbeddingVector = vector,
            Metadata = metadata != null ? JsonDocument.Parse(JsonSerializer.Serialize(metadata)) : null
        };

        _db.Set<Embedding>().Add(embedding);
        await _db.SaveChangesAsync(ct);
    }

    public async Task<List<EmbeddingSearchResult>> SearchAsync(Guid tenantId, Guid patientId, string sourceType, string query, int limit = 5, CancellationToken ct = default)
    {
        // Try vector search if API key is available
        if (!string.IsNullOrEmpty(_apiKey))
        {
            try
            {
                var queryVector = await GetEmbeddingVectorAsync(query, ct);
                return await SearchByVectorAsync(tenantId, patientId, sourceType, queryVector, limit, ct);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Vector search failed, falling back to metadata search");
            }
        }

        return await SearchByMetadataAsync(tenantId, patientId, sourceType, null, limit, ct);
    }

    private async Task<List<EmbeddingSearchResult>> SearchByVectorAsync(
        Guid tenantId, Guid patientId, string sourceType, float[] queryVector, int limit, CancellationToken ct)
    {
        // Build a pgvector literal string: '[0.1,0.2,...]'
        var vectorLiteral = "[" + string.Join(",", queryVector.Select(v => v.ToString(System.Globalization.CultureInfo.InvariantCulture))) + "]";

        // Inline the vector literal with an explicit cast to avoid real[] <=> vector mismatch.
        // The other parameters remain parameterized for safety.
        var sql = $@"
            SELECT source_id, source_type, content_text, metadata,
                   1 - (embedding::vector <=> '{vectorLiteral}'::vector) AS similarity
            FROM embeddings
            WHERE tenant_id = @tenantId
              AND patient_id = @patientId
              AND source_type = @sourceType
              AND embedding IS NOT NULL
            ORDER BY embedding::vector <=> '{vectorLiteral}'::vector
            LIMIT @limit";

        var results = new List<EmbeddingSearchResult>();
        var conn = _db.Database.GetDbConnection();
        await conn.OpenAsync(ct);
        try
        {
            using var cmd = conn.CreateCommand();
            cmd.CommandText = sql;

            var pTenant = cmd.CreateParameter();
            pTenant.ParameterName = "@tenantId";
            pTenant.Value = tenantId;
            cmd.Parameters.Add(pTenant);

            var pPatient = cmd.CreateParameter();
            pPatient.ParameterName = "@patientId";
            pPatient.Value = patientId;
            cmd.Parameters.Add(pPatient);

            var pSource = cmd.CreateParameter();
            pSource.ParameterName = "@sourceType";
            pSource.Value = sourceType;
            cmd.Parameters.Add(pSource);

            var pLimit = cmd.CreateParameter();
            pLimit.ParameterName = "@limit";
            pLimit.Value = limit;
            cmd.Parameters.Add(pLimit);

            using var reader = await cmd.ExecuteReaderAsync(ct);
            while (await reader.ReadAsync(ct))
            {
                var metadataStr = reader.IsDBNull(3) ? null : reader.GetString(3);
                results.Add(new EmbeddingSearchResult(
                    reader.GetGuid(0),
                    reader.GetString(1),
                    reader.GetString(2),
                    metadataStr != null ? System.Text.Json.JsonDocument.Parse(metadataStr) : null,
                    reader.IsDBNull(4) ? null : reader.GetDouble(4)
                ));
            }
        }
        finally
        {
            if (conn.State == System.Data.ConnectionState.Open)
                await conn.CloseAsync();
        }

        return results;
    }

    public async Task<List<EmbeddingSearchResult>> SearchByMetadataAsync(Guid tenantId, Guid patientId, string sourceType, Dictionary<string, string>? metadataFilters = null, int limit = 10, CancellationToken ct = default)
    {
        var query = _db.Set<Embedding>()
            .Where(e => e.TenantId == tenantId && e.PatientId == patientId && e.SourceType == sourceType);

        var results = await query
            .OrderByDescending(e => e.CreatedAt)
            .Take(limit)
            .Select(e => new EmbeddingSearchResult(
                e.SourceId,
                e.SourceType,
                e.ContentText,
                e.Metadata,
                null
            ))
            .ToListAsync(ct);

        return results;
    }

    private async Task<float[]> GetEmbeddingVectorAsync(string text, CancellationToken ct)
    {
        var request = new { model = "text-embedding-3-small", input = text };
        var response = await _http.PostAsJsonAsync("v1/embeddings", request, ct);
        response.EnsureSuccessStatusCode();

        var result = await response.Content.ReadFromJsonAsync<OpenAIEmbeddingResponse>(ct);
        return result?.Data?.FirstOrDefault()?.Embedding ?? [];
    }

    private class OpenAIEmbeddingResponse
    {
        [JsonPropertyName("data")]
        public List<EmbeddingData>? Data { get; set; }
    }

    private class EmbeddingData
    {
        [JsonPropertyName("embedding")]
        public float[] Embedding { get; set; } = [];
    }
}
