# CLAUDE.md — ReportAI (Nombre tentativo)

## Descripción del Proyecto

Sistema SaaS multi-tenant para generación asistida por IA de informes profesionales. El producto ofrece un editor copiloto (Living Builder) donde los profesionales componen informes insertando bloques de datos, texto libre y párrafos generados por IA inline. Exporta documentos Word/PDF con tablas, interpretaciones y formato institucional.

El primer cliente es NeuroIni (Instituto Neurociencias e Investigación), un centro de neurorrehabilitación en Chile. El producto está diseñado para escalar a otras verticales: psicología, fonoaudiología, educación especial, legal, trabajo social.

## Stack Tecnológico

### Frontend
- **Framework:** Angular 18+ (standalone components, signals)
- **Estilos:** Tailwind CSS 3+
- **Estado:** Angular Signals + RxJS para streams reactivos
- **HTTP:** HttpClient con interceptores para auth y tenant
- **Realtime:** WebSocket nativo para progreso de generación
- **Testing:** Jest (unit), Cypress (e2e)

### Backend
- **Framework:** .NET 8+ (ASP.NET Core Web API)
- **ORM:** Entity Framework Core con PostgreSQL provider
- **Auth:** JWT Bearer tokens + refresh tokens
- **Realtime:** SignalR para WebSocket
- **Background jobs:** Hangfire para tareas asíncronas
- **Caché/Rate limiting:** Redis via StackExchange.Redis
- **Testing:** xUnit + Moq + Testcontainers

### Base de Datos
- **Principal:** PostgreSQL 16+ con pgvector para embeddings
- **Caché/Queues:** Redis 7+
- **Encriptación:** AES-256 a nivel de aplicación, llaves en env vars (producción: AWS KMS)

### Infraestructura
- **Contenedores:** Docker + Docker Compose para desarrollo local
- **Archivos:** MinIO (local) / S3 (producción) para templates, audios, documentos exportados
- **LLM:** API de OpenAI (gpt-5-nano para generación inline de párrafos y asistencia IA)
- **Audio:** OpenAI Whisper API para transcripción
- **Documentos:** Generación de DOCX vía biblioteca compatible con .NET (DocumentFormat.OpenXml o similar)

## Estructura del Proyecto

```
reportai/
├── CLAUDE.md
├── docker-compose.yml
├── docs/
│   ├── ARCHITECTURE.md          # Arquitectura detallada
│   ├── DATA_MODEL.md            # Modelo de datos completo
│   ├── PIPELINE.md              # [DEPRECADO] Pipeline batch — reemplazado por editor copiloto inline
│   ├── RAG_STRATEGY.md          # Estrategia de RAG
│   ├── PRIVACY.md               # Política de privacidad y seguridad
│   ├── UI_FLOWS.md              # Flujos de UI y wireframes ASCII
│   ├── BUSINESS.md              # Modelo de negocio, pricing, ROI
│   └── ADOPTION.md              # Estrategia de adopción y onboarding
├── src/
│   ├── ReportAI.API/            # ASP.NET Core Web API
│   │   ├── Controllers/
│   │   ├── Middleware/           # Tenant resolution, error handling, rate limiting
│   │   ├── Hubs/                # SignalR hubs (generation progress)
│   │   └── Program.cs
│   ├── ReportAI.Core/           # Dominio y lógica de negocio
│   │   ├── Entities/
│   │   ├── Interfaces/
│   │   ├── Services/
│   │   │   ├── Generation/      # Generación inline (párrafos IA, ghost-text)
│   │   │   ├── RAG/             # Búsqueda de contexto
│   │   │   ├── Audio/           # Transcripción y corrección
│   │   │   ├── Documents/       # Generación DOCX/PDF
│   │   │   └── Notifications/
│   │   └── DTOs/
│   ├── ReportAI.Infrastructure/ # Implementaciones de persistencia y servicios externos
│   │   ├── Data/
│   │   │   ├── AppDbContext.cs
│   │   │   ├── Configurations/  # EF Core entity configurations
│   │   │   └── Migrations/
│   │   ├── Repositories/
│   │   ├── ExternalServices/    # OpenAI, Whisper, S3
│   │   └── Encryption/          # AES-256 service
│   └── ReportAI.Web/            # Angular frontend
│       ├── src/
│       │   ├── app/
│       │   │   ├── core/        # Guards, interceptors, services singleton
│       │   │   ├── shared/      # Componentes reutilizables
│       │   │   ├── features/
│       │   │   │   ├── auth/
│       │   │   │   ├── dashboard/
│       │   │   │   ├── patients/
│       │   │   │   ├── sessions/
│       │   │   │   ├── reports/
│       │   │   │   ├── admin/
│       │   │   │   └── onboarding/
│       │   │   └── app.routes.ts
│       │   ├── assets/
│       │   └── environments/
│       ├── tailwind.config.js
│       └── angular.json
├── tests/
│   ├── ReportAI.UnitTests/
│   ├── ReportAI.IntegrationTests/
│   └── ReportAI.E2E/
└── scripts/
    ├── seed-instruments.sql     # Carga inicial de instrumentos
    ├── seed-dictionary.sql      # Diccionario clínico base
    └── seed-demo.sql            # Datos de demo para desarrollo
```

## Convenciones de Código

### General
- Idioma del código: inglés (variables, clases, métodos)
- Idioma de contenido/UI: español (Chile)
- Comentarios: español para lógica de negocio clínica, inglés para código técnico
- Commits: Conventional Commits en inglés (`feat:`, `fix:`, `docs:`, `refactor:`)

### Backend (.NET)
- Usar records para DTOs
- Usar interfaces para todos los servicios (inyección de dependencias)
- Repository pattern sobre EF Core
- Todas las queries incluyen `WHERE deleted_at IS NULL` por defecto (soft delete)
- Todas las queries de datos de pacientes incluyen filtro `tenant_id` (RLS lógico)
- Encriptar campos sensibles antes de persistir (name, rut, context_notes)
- Async/await en todos los métodos de I/O
- Logging estructurado con Serilog
- Excepciones de dominio personalizadas (no lanzar Exception genérica)
- Naming: PascalCase para clases/métodos, camelCase para variables locales

### Frontend (Angular)
- Standalone components (no NgModules)
- Signals para estado local del componente
- RxJS solo para streams HTTP y WebSocket
- Lazy loading por feature module
- Smart/dumb component pattern (containers vs presentational)
- Reactive forms (no template-driven)
- Tailwind utility classes, no CSS custom salvo excepciones justificadas
- Naming: kebab-case para archivos, PascalCase para clases, camelCase para propiedades

### Base de Datos
- Naming de tablas: snake_case plural (patients, reports, sessions)
- Naming de columnas: snake_case (created_at, tenant_id)
- Todas las tablas tienen: id (UUID PK), created_at, tenant_id (excepto audit_log)
- Tablas con soft delete tienen: deleted_at, deleted_by
- JSONB para datos semi-estructurados (scores, sections, metadata)
- Índices explícitos para todas las queries frecuentes
- Migraciones con EF Core Migrations, nunca SQL manual en producción

### API REST
- Versionado: `/api/v1/`
- Formato de respuesta consistente: `{ data: T, error: string?, metadata: {} }`
- HTTP status codes estándar (200, 201, 400, 401, 403, 404, 422, 500)
- Paginación: `?page=1&pageSize=20` con respuesta `{ data: [], total: N, page: N }`
- Filtros: query params (`?status=active&search=mart`)
- IDs en rutas: `/api/v1/patients/{patientId}/sessions/{sessionId}`

## Multi-tenancy

- Resolución de tenant: header `X-Tenant-Id` en cada request, validado contra el JWT del usuario
- Middleware de tenant en el pipeline de ASP.NET que inyecta `TenantContext`
- Todas las queries filtran por `tenant_id` automáticamente (EF Core global query filter)
- Un usuario solo puede pertenecer a un tenant

## Seguridad

- JWT con expiración de 1 hora + refresh token de 7 días
- Rate limiting por profesional y por tenant (Redis sliding window)
- Encriptación AES-256 para datos sensibles de pacientes
- HMAC-SHA256 trigramas para búsqueda segura por nombre
- Audit log append-only para todas las acciones sobre datos de pacientes
- CORS restringido al dominio del frontend
- Input sanitization en todos los endpoints
- No loggear datos de pacientes en logs de aplicación

## Generación de Contenido IA

La generación de contenido ocurre **inline dentro del editor copiloto** (Living Builder), no mediante un pipeline batch.

- **Párrafo IA:** El profesional escribe un prompt, el sistema llama a OpenAI con contexto del paciente/sesiones y genera un párrafo que se puede Aceptar/Regenerar/Descartar.
- **Ghost-text:** Sugerencias predictivas mientras el profesional escribe.
- **AI Toolbar:** Acciones contextuales sobre texto seleccionado (reformular, expandir, resumir).

Los modelos se configuran en `appsettings.json` sección `LlmModels` (StrongModel y LightModel). Actualmente ambos usan `gpt-5-nano` (reasoning model).

> **Nota:** `docs/PIPELINE.md` describe un pipeline batch de 7 pasos que fue descartado. No implementar. El enfoque actual es generación inline dentro del editor.

## Docker Compose (desarrollo local)

```yaml
services:
  api        → .NET 8 API en puerto 5000
  web        → Angular dev server en puerto 4200
  db         → PostgreSQL 16 + pgvector en puerto 5432
  redis      → Redis 7 en puerto 6379
  minio      → MinIO (S3 compatible) en puerto 9000
```

## Comandos frecuentes

```bash
# Levantar todo
docker compose up -d

# Migraciones EF Core
dotnet ef migrations add MigrationName --project src/ReportAI.Infrastructure --startup-project src/ReportAI.API
dotnet ef database update --project src/ReportAI.Infrastructure --startup-project src/ReportAI.API

# Frontend
cd src/ReportAI.Web && ng serve
cd src/ReportAI.Web && ng test
cd src/ReportAI.Web && ng build --configuration production

# Tests
dotnet test tests/ReportAI.UnitTests
dotnet test tests/ReportAI.IntegrationTests

# Seed data
docker exec -i reportai-db psql -U reportai -d reportai < scripts/seed-instruments.sql
docker exec -i reportai-db psql -U reportai -d reportai < scripts/seed-dictionary.sql
```

## Variables de Entorno Requeridas

```env
# Base de datos
DATABASE_URL=Host=localhost;Port=5432;Database=reportai;Username=reportai;Password=dev_password

# Redis
REDIS_URL=localhost:6379

# OpenAI (LLM + Whisper)
OPENAI_API_KEY=sk-...

# Storage
MINIO_ENDPOINT=localhost:9000
MINIO_ACCESS_KEY=minioadmin
MINIO_SECRET_KEY=minioadmin

# Encriptación
ENCRYPTION_MASTER_KEY=base64-encoded-256-bit-key

# JWT
JWT_SECRET=dev-jwt-secret-min-32-chars-long!!
JWT_ISSUER=reportai
JWT_AUDIENCE=reportai-web
```

## Notas para Claude Code

- Antes de implementar cualquier feature, leer el doc relevante en `docs/`
- El modelo de datos completo está en `docs/DATA_MODEL.md` — no inventar tablas
- `docs/PIPELINE.md` está DEPRECADO — la generación es inline en el editor, no hay pipeline batch de 7 pasos
- Los flujos de UI están en `docs/UI_FLOWS.md` — respetar los wireframes
- Siempre escribir tests para lógica de negocio (servicios del Core)
- Nunca hardcodear tenant_id, siempre obtenerlo del TenantContext
- Nunca loggear datos sensibles de pacientes
- Preferir composición sobre herencia
- Mantener los controllers delgados, la lógica va en servicios del Core
