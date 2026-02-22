# ARCHITECTURE.md — Arquitectura del Sistema

## Vista General

```
┌─────────────────────────────────────────────────────────────────┐
│                        FRONTEND                                  │
│                   Angular 18 + Tailwind                          │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────────┐   │
│  │Dashboard │ │Patients  │ │Reports   │ │Admin Panel       │   │
│  │          │ │Sessions  │ │Editor    │ │Metrics/Alerts    │   │
│  └──────────┘ └──────────┘ └──────────┘ └──────────────────┘   │
│         │            │            │               │              │
│         └────────────┴────────────┴───────────────┘              │
│                          │ HTTP + WebSocket                      │
└──────────────────────────┼───────────────────────────────────────┘
                           │
┌──────────────────────────┼───────────────────────────────────────┐
│                     API GATEWAY                                   │
│                   ASP.NET Core 8                                  │
│  ┌────────────┐ ┌────────────┐ ┌────────────┐ ┌──────────────┐ │
│  │Auth        │ │Tenant      │ │Rate Limit  │ │Error Handler │ │
│  │Middleware  │ │Resolution  │ │Middleware   │ │Middleware    │ │
│  └────────────┘ └────────────┘ └────────────┘ └──────────────┘ │
│         │                                                        │
│  ┌──────┴──────────────────────────────────────────────────┐    │
│  │                    CONTROLLERS                           │    │
│  │  Auth │ Patients │ Sessions │ Reports │ Admin │ Support  │    │
│  └──────────────────────────────────────────────────────────┘    │
│         │                                                        │
│  ┌──────┴──────────────────────────────────────────────────┐    │
│  │                   CORE (Domain Layer)                    │    │
│  │                                                         │    │
│  │  ┌─────────────────┐  ┌──────────────────────────┐      │    │
│  │  │  Services        │  │  Pipeline de Generación  │      │    │
│  │  │  ├─ PatientSvc   │  │  ├─ Step1: Context       │      │    │
│  │  │  ├─ SessionSvc   │  │  ├─ Step2: Structure     │      │    │
│  │  │  ├─ ReportSvc    │  │  ├─ Step3: Tables        │      │    │
│  │  │  ├─ TemplateSvc  │  │  ├─ Step4: Interpret     │      │    │
│  │  │  ├─ AudioSvc     │  │  ├─ Step5: Redact        │      │    │
│  │  │  ├─ NotifSvc     │  │  ├─ Step6: Document      │      │    │
│  │  │  └─ AuditSvc     │  │  └─ Step7: Validate      │      │    │
│  │  └─────────────────┘  └──────────────────────────┘      │    │
│  │                                                         │    │
│  │  ┌─────────────────┐  ┌──────────────────────────┐      │    │
│  │  │  Entities        │  │  Interfaces              │      │    │
│  │  │  (Domain Models) │  │  (Ports)                 │      │    │
│  │  └─────────────────┘  └──────────────────────────┘      │    │
│  └─────────────────────────────────────────────────────────┘    │
│         │                                                        │
│  ┌──────┴──────────────────────────────────────────────────┐    │
│  │              INFRASTRUCTURE (Adapters)                   │    │
│  │                                                         │    │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌───────────┐  │    │
│  │  │EF Core   │ │Anthropic │ │Whisper   │ │S3/MinIO   │  │    │
│  │  │Repos     │ │Client    │ │Client    │ │Client     │  │    │
│  │  └──────────┘ └──────────┘ └──────────┘ └───────────┘  │    │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐               │    │
│  │  │Redis     │ │Encryption│ │Document  │                │    │
│  │  │Cache     │ │Service   │ │Generator │                │    │
│  │  └──────────┘ └──────────┘ └──────────┘                │    │
│  └─────────────────────────────────────────────────────────┘    │
│         │                                                        │
│  ┌──────┴──────────┐  ┌────────────┐                            │
│  │  SignalR Hub     │  │  Hangfire   │                            │
│  │  (Gen Progress)  │  │  (Jobs)     │                            │
│  └─────────────────┘  └────────────┘                            │
└──────────────────────────────────────────────────────────────────┘
         │                      │
    ┌────┴────┐           ┌─────┴─────┐        ┌──────────┐
    │PostgreSQL│           │  Redis    │        │ S3/MinIO │
    │+pgvector │           │           │        │          │
    └─────────┘           └───────────┘        └──────────┘
```

## Capas de la Arquitectura

### 1. ReportAI.API (Presentation Layer)
Responsabilidades: recibir HTTP requests, validar input, resolver tenant, aplicar rate limiting, delegar a servicios del Core, retornar respuestas HTTP.

No debe contener lógica de negocio. Los controllers son delgados: reciben DTO, llaman servicio, retornan resultado.

Middleware pipeline (orden):
1. ExceptionHandlerMiddleware (global error handling)
2. AuthenticationMiddleware (JWT validation)
3. TenantResolutionMiddleware (extract + validate tenant)
4. RateLimitingMiddleware (Redis sliding window)
5. AuditLoggingMiddleware (log actions on patient data)

### 2. ReportAI.Core (Domain Layer)
Responsabilidades: toda la lógica de negocio, reglas de dominio, orquestación del pipeline de generación.

No tiene dependencias de infraestructura. Solo define interfaces (ports) que la capa de infraestructura implementa.

Servicios principales:
- `IPatientService` — CRUD de pacientes, búsqueda, alta/reactivación
- `ISessionService` — CRUD de sesiones, objectives, instruments
- `IReportService` — CRUD de informes, confirmación de secciones, exportación
- `IGenerationPipelineService` — Orquestación de los 7 pasos
- `IAudioService` — Transcripción, corrección, diccionario clínico
- `ITemplateService` — CRUD de templates con versionamiento
- `INotificationService` — Crear y gestionar notificaciones
- `IAuditService` — Registro de audit log
- `IAutosaveService` — Guardado automático de borradores

### 3. ReportAI.Infrastructure (Data & External Services)
Responsabilidades: implementar interfaces del Core, persistencia, comunicación con APIs externas.

Implementaciones:
- `AppDbContext` — EF Core context con global query filters (tenant_id, soft delete)
- `PatientRepository`, `ReportRepository`, etc.
- `AnthropicClient` — Wrapper para API de Claude (Sonnet y Haiku)
- `WhisperClient` — Wrapper para Whisper API
- `S3StorageClient` — Wrapper para S3/MinIO
- `EncryptionService` — AES-256 encrypt/decrypt
- `EmbeddingService` — Generación de embeddings para RAG
- `DocumentGeneratorService` — Generación de DOCX con OpenXml

## Multi-tenancy

Estrategia: Row-Level Security lógica con `tenant_id` en cada tabla.

```csharp
// EF Core Global Query Filter en AppDbContext
protected override void OnModelCreating(ModelBuilder modelBuilder)
{
    // Aplica automáticamente WHERE tenant_id = current a todas las queries
    modelBuilder.Entity<Patient>()
        .HasQueryFilter(p => p.TenantId == _tenantContext.TenantId && p.DeletedAt == null);
    // ... repetir para todas las entidades con tenant
}
```

Resolución de tenant:
1. Frontend envía `X-Tenant-Id` header en cada request
2. TenantResolutionMiddleware extrae el header
3. Valida que el usuario autenticado pertenezca a ese tenant
4. Inyecta `TenantContext` en el DI container (scoped per request)
5. AppDbContext usa TenantContext para los query filters

## Autenticación y Autorización

- Login: email + password → JWT (1h) + refresh token (7d)
- Roles: `professional`, `admin`, `clinical_director`
- Claims en JWT: `sub` (professional_id), `tenant_id`, `role`, `specialty`
- Authorization policies por endpoint:
  - `[Authorize]` — cualquier usuario autenticado del tenant
  - `[Authorize(Policy = "Admin")]` — solo admin y clinical_director
  - `[Authorize(Policy = "ReportOwner")]` — solo el profesional dueño del informe

## Background Jobs (Hangfire)

Jobs principales:
- `GenerateReportJob` — ejecuta el pipeline de 7 pasos
- `DailyAlertsJob` — genera alertas admin (drafts viejos, pacientes inactivos, zero edit)
- `MonthlyReportDueJob` — notifica informes mensuales pendientes (día 25)
- `CleanupAutosavesJob` — limpia autosaves huérfanos (diario)
- `CleanupAudiosJob` — elimina audios > 24h (diario)
- `PurgeDeletedRecordsJob` — elimina registros con deleted_at > 1 año (semanal)
- `BackupJob` — trigger de backup lógico por tenant (diario)

## Comunicación en Tiempo Real (SignalR)

Hub: `GenerationHub`
- Canal: `/hubs/generation`
- Grupos: por `generation_id`
- Eventos:
  - `StepStarted(stepNumber, stepName)`
  - `StepCompleted(stepNumber, stepName, durationMs)`
  - `StepFallback(stepNumber, stepName, fallbackReason)`
  - `GenerationComplete(reportId)`
  - `GenerationFailed(errorMessage)`

## Health Checks

Endpoint: `GET /health`

```json
{
  "status": "healthy",
  "checks": {
    "database": { "status": "up", "latency_ms": 12 },
    "redis": { "status": "up", "latency_ms": 3 },
    "llm_api": { "status": "up", "latency_ms": 450 },
    "storage": { "status": "up", "latency_ms": 85 }
  },
  "version": "1.0.0"
}
```

## Entornos

| Entorno | Base de datos | LLM | Storage |
|---------|--------------|-----|---------|
| Local (Docker) | PostgreSQL container | Anthropic API (dev key) | MinIO container |
| Staging | PostgreSQL managed | Anthropic API | S3 |
| Producción | PostgreSQL managed (encrypted) | Anthropic API | S3 (encrypted) |
