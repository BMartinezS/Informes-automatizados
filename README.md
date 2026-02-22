# ReportAI

**Sistema SaaS multi-tenant para generacion asistida por IA de informes profesionales**

![.NET 8](https://img.shields.io/badge/.NET-8.0-512BD4?logo=dotnet)
![Angular 18](https://img.shields.io/badge/Angular-18+-DD0031?logo=angular)
![PostgreSQL 16](https://img.shields.io/badge/PostgreSQL-16_+_pgvector-4169E1?logo=postgresql)
![Redis 7](https://img.shields.io/badge/Redis-7-DC382D?logo=redis)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3+-06B6D4?logo=tailwindcss)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker)
![License](https://img.shields.io/badge/License-Proprietary-lightgrey)

---

## Descripcion

ReportAI toma notas desestructuradas de profesionales clinicos (texto, audio o formularios), las procesa a traves de un pipeline de LLM de 7 pasos y genera documentos Word/PDF profesionales con tablas, interpretaciones y formato institucional.

**Problema que resuelve:** los profesionales de salud dedican entre 30 y 45 minutos por informe de sesion, tiempo que podrian invertir en atencion directa. ReportAI reduce ese tiempo a 5-10 minutos manteniendo la calidad clinica mediante revision obligatoria del profesional.

**Cliente anchor:** [NeuroIni](https://neuroini.cl) (Instituto Neurociencias e Investigacion), centro de neurorrehabilitacion en Chile con 12 profesionales de 7 especialidades.

**Verticales target:** neurorrehabilitacion, psicologia, fonoaudiologia, educacion especial, legal, trabajo social.

---

## Features

### Core
- Ingreso de notas por texto libre, dictado por audio (Whisper) o formulario estructurado
- Pipeline de generacion de 7 pasos con progreso en tiempo real (SignalR)
- Generacion idempotente con fallbacks por paso
- Templates configurables por tipo de informe y especialidad con versionamiento
- Exportacion a Word (.docx) y PDF con formato institucional (logo, firma, timbre)

### Pacientes
- Ficha clinica con encriptacion AES-256 para datos sensibles
- Busqueda segura por nombre via HMAC-SHA256 trigramas
- Plan de intervencion con objetivos jerarquicos (transversal, corto, mediano, largo plazo)
- Seguimiento de objetivos por sesion con nivel de logro
- Alta con verificacion de informes pendientes y resumen de logros

### Informes
- Modo de revision completo (por seccion) y modo agil (revision global)
- Marcadores `[INFERIDO]` para afirmaciones inferidas por la IA
- Validacion automatica de consistencia entre informe y datos fuente
- Campos manuales obligatorios (interpretacion clinica) que la IA no puede saltar
- Edicion inline, regeneracion por seccion y ajustes con instruccion libre
- Comparacion con sesiones anteriores y evolucion de puntajes (RAG)
- Diff de ediciones del profesional vs borrador generado

### Instrumentos de Evaluacion
- Catalogo de instrumentos estandarizados (ACIS, COSA, WISC-V, etc.)
- Schema JSONB con dominios, subcategorias, rangos e interpretaciones
- Puntajes con interpretacion automatica basada en schema y datos normativos
- Comparativa historica de puntajes (delta entre sesiones)

### Administracion
- Panel admin con metricas de uso, productividad y calidad
- Alertas de automation bias (0% edicion -> reversion a modo completo)
- Alertas de borradores estancados, pacientes inactivos, informes mensuales pendientes
- Gestion de profesionales, templates, instrumentos y configuracion del tenant
- Audit log append-only para todas las acciones sobre datos de pacientes

### Seguridad y Privacidad
- Multi-tenancy con aislamiento logico por `tenant_id` (EF Core global query filters)
- Encriptacion AES-256-GCM a nivel de aplicacion para datos sensibles
- JWT + refresh tokens con rate limiting por profesional y tenant (Redis sliding window)
- Modo cloud y modo anonimizado (tokenizacion antes del envio al LLM)
- Cumplimiento normativo chileno: Ley 19.628, Ley 20.584, Ley 19.799

---

## Arquitectura

```
┌─────────────────────────────────────────────────────────────────┐
│                        FRONTEND                                  │
│                   Angular 18 + Tailwind                          │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────────┐   │
│  │Dashboard │ │Patients  │ │Reports   │ │Admin Panel       │   │
│  │          │ │Sessions  │ │Editor    │ │Metrics/Alerts    │   │
│  └──────────┘ └──────────┘ └──────────┘ └──────────────────┘   │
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
│                                                                  │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │                    CONTROLLERS                             │  │
│  │  Auth │ Patients │ Sessions │ Reports │ Admin │ Support    │  │
│  └───────────────────────────────────────────────────────────┘  │
│                                                                  │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │                   CORE (Domain Layer)                       │  │
│  │                                                            │  │
│  │  ┌─────────────────┐  ┌──────────────────────────┐         │  │
│  │  │  Services        │  │  Pipeline de Generacion  │         │  │
│  │  │  ├─ PatientSvc   │  │  ├─ Step1: Context       │         │  │
│  │  │  ├─ SessionSvc   │  │  ├─ Step2: Structure     │         │  │
│  │  │  ├─ ReportSvc    │  │  ├─ Step3: Tables        │         │  │
│  │  │  ├─ TemplateSvc  │  │  ├─ Step4: Interpret     │         │  │
│  │  │  ├─ AudioSvc     │  │  ├─ Step5: Redact        │         │  │
│  │  │  ├─ NotifSvc     │  │  ├─ Step6: Document      │         │  │
│  │  │  └─ AuditSvc     │  │  └─ Step7: Validate      │         │  │
│  │  └─────────────────┘  └──────────────────────────┘         │  │
│  │                                                            │  │
│  │  ┌─────────────────┐  ┌──────────────────────────┐         │  │
│  │  │  Entities        │  │  Interfaces (Ports)      │         │  │
│  │  └─────────────────┘  └──────────────────────────┘         │  │
│  └────────────────────────────────────────────────────────────┘  │
│                                                                  │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │              INFRASTRUCTURE (Adapters)                      │  │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌───────────┐     │  │
│  │  │EF Core   │ │OpenAI    │ │Whisper   │ │S3/MinIO   │     │  │
│  │  │Repos     │ │Client    │ │Client    │ │Client     │     │  │
│  │  └──────────┘ └──────────┘ └──────────┘ └───────────┘     │  │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐                   │  │
│  │  │Redis     │ │Encryption│ │Document  │                    │  │
│  │  │Cache     │ │Service   │ │Generator │                    │  │
│  │  └──────────┘ └──────────┘ └──────────┘                    │  │
│  └────────────────────────────────────────────────────────────┘  │
│                                                                  │
│  ┌─────────────────┐  ┌────────────┐                            │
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

### Capas

| Capa | Proyecto | Responsabilidad |
|------|----------|-----------------|
| Presentacion | `ReportAI.API` | Controllers delgados, middleware pipeline (auth, tenant, rate limit, error handling), SignalR hubs |
| Dominio | `ReportAI.Core` | Logica de negocio, entidades, interfaces (ports), pipeline de generacion, DTOs |
| Infraestructura | `ReportAI.Infrastructure` | EF Core repos, clientes externos (OpenAI, Whisper, S3), encriptacion, generacion de documentos |
| Frontend | `ReportAI.Web` | Angular 18 SPA con standalone components, signals, Tailwind CSS |

**Middleware pipeline (orden de ejecucion):**
1. `ExceptionHandlerMiddleware` — error handling global
2. `AuthenticationMiddleware` — validacion JWT
3. `TenantResolutionMiddleware` — extraccion y validacion del tenant desde header `X-Tenant-Id`
4. `RateLimitingMiddleware` — sliding window con Redis
5. `AuditLoggingMiddleware` — registro de acciones sobre datos de pacientes

---

## Tech Stack

| Componente | Tecnologia | Detalles |
|------------|-----------|----------|
| **Frontend** | Angular 18+ | Standalone components, signals, reactive forms, lazy loading |
| **Estilos** | Tailwind CSS 3+ | Utility-first, responsive (desktop, tablet, mobile) |
| **Estado** | Signals + RxJS | Signals para estado local, RxJS para streams HTTP y WebSocket |
| **Backend** | .NET 8 (ASP.NET Core) | Web API, controllers delgados, DI con interfaces |
| **ORM** | Entity Framework Core | PostgreSQL provider, global query filters (tenant + soft delete) |
| **Auth** | JWT Bearer | 1h access token + 7d refresh token |
| **Realtime** | SignalR | Progreso de generacion paso a paso |
| **Jobs** | Hangfire | Pipeline de generacion, alertas, limpieza, backups |
| **Base de datos** | PostgreSQL 16 + pgvector | UUID PKs, JSONB, vector embeddings (1536 dim) |
| **Cache** | Redis 7 | Rate limiting, outputs intermedios del pipeline, cache de DEK |
| **Storage** | MinIO (local) / S3 (prod) | Templates DOCX, audios temporales, documentos exportados |
| **LLM** | OpenAI API (gpt-5-mini) | Pasos 2, 4, 5, 7 del pipeline |
| **Audio** | OpenAI Whisper API | Transcripcion de dictado con correccion via diccionario clinico |
| **Documentos** | DocumentFormat.OpenXml | Generacion de DOCX con estilos, tablas, firma y timbre |
| **Embeddings** | text-embedding-3-small | 1536 dimensiones, pgvector con IVFFlat cosine |
| **Testing** | xUnit + Jest + Cypress | Backend: xUnit + Moq + Testcontainers. Frontend: Jest (unit), Cypress (e2e) |
| **Logging** | Serilog | Logging estructurado JSON, sin datos de pacientes |

---

## Pipeline de Generacion

El pipeline tiene 7 pasos orquestados por Hangfire. El progreso se comunica al frontend via SignalR en tiempo real.

```
Notas del profesional
        |
  Paso 1   Preparar contexto (RAG + datos)           [Sin LLM]     ~2-5s
  Paso 2   Estructurar notas en secciones             [LightModel]  ~3-5s
  Paso 3   Generar datos de tablas                    [Sin LLM]     ~1-2s
  Paso 4   Interpretacion clinica                     [StrongModel] ~8-15s
  Paso 5   Redaccion final                            [StrongModel] ~8-15s
  Paso 6   Generar documento DOCX                     [Sin LLM]     ~3-5s
  Paso 7   Validacion automatica                      [Sin LLM]     ~3-5s
        |
  Informe listo para revision
```

**Tiempo total estimado:** 15-45 segundos.

| Paso | Descripcion | Modelo | Fallback |
|------|-------------|--------|----------|
| 1. Contexto | RAG (ultimas 5 sesiones, instrumentos previos, objetivos activos) + datos de sesion y paciente | Sin LLM | Continuar sin historial, marcar `context_limited: true` |
| 2. Estructuracion | Organizar notas raw en secciones del template | LightModel | Notas sin estructurar en primera seccion, demas vacias |
| 3. Tablas | Calcular scores, interpretaciones por subcategoria, deltas vs sesiones anteriores | Sin LLM | Tabla con datos raw sin interpretacion |
| 4. Interpretacion | Analisis clinico basado en datos, historial y objetivos. Marca `[INFERIDO]` | StrongModel | Retry -> LightModel -> Manual |
| 5. Redaccion | Informe narrativo completo respetando template y writing_preferences | StrongModel | Retry -> LightModel -> Contenido semi-redactado |
| 6. Documento | JSON -> DOCX con OpenXml (estilos, tablas, firma, marca de agua) | Sin LLM | DOCX simple sin formato custom |
| 7. Validacion | Verificar consistencia entre informe y datos fuente, generar preguntas | LightModel | Skip silencioso, banner de advertencia |

**Regla de aborto:** si 3+ pasos fallan, el pipeline se aborta. Las notas nunca se pierden.

**Idempotencia:** cada generacion tiene un `generation_id` (UUID). Retry con el mismo `report_id` retoma desde el ultimo paso exitoso.

**Costo estimado por informe:** ~$0.055 USD (con promedio de 1.3 regeneraciones).

> Documentacion completa: [`docs/PIPELINE.md`](docs/PIPELINE.md)

---

## Estructura del Proyecto

```
reportai/
├── CLAUDE.md                        # Instrucciones para desarrollo con Claude Code
├── README.md                        # Este archivo
├── docker-compose.yml               # Entorno de desarrollo local completo
├── docs/
│   ├── ARCHITECTURE.md              # Arquitectura detallada y capas
│   ├── DATA_MODEL.md                # Modelo de datos completo (tablas, indices, JSONB schemas)
│   ├── PIPELINE.md                  # Pipeline de generacion de 7 pasos
│   ├── RAG_STRATEGY.md              # Estrategia de RAG con pgvector
│   ├── PRIVACY.md                   # Politica de privacidad, seguridad y compliance
│   ├── UI_FLOWS.md                  # Flujos de UI y wireframes ASCII
│   ├── BUSINESS.md                  # Modelo de negocio, pricing, ROI
│   └── ADOPTION.md                  # Estrategia de adopcion y change management
├── src/
│   ├── ReportAI.API/                # ASP.NET Core Web API (Presentation Layer)
│   │   ├── Controllers/             # Auth, Patients, Sessions, Reports, Admin, Support
│   │   ├── Middleware/              # Tenant resolution, error handling, rate limiting
│   │   ├── Hubs/                    # SignalR hub para progreso de generacion
│   │   └── Program.cs              # Startup y configuracion de servicios
│   ├── ReportAI.Core/              # Dominio y logica de negocio
│   │   ├── Entities/               # Modelos de dominio
│   │   ├── Interfaces/             # Ports (contratos de servicios)
│   │   ├── Services/
│   │   │   ├── Generation/         # Pipeline de 7 pasos
│   │   │   ├── RAG/                # Busqueda de contexto historico
│   │   │   ├── Audio/              # Transcripcion y correccion
│   │   │   ├── Documents/          # Generacion DOCX/PDF
│   │   │   └── Notifications/      # Alertas y notificaciones
│   │   └── DTOs/                   # Records para transferencia de datos
│   ├── ReportAI.Infrastructure/    # Implementaciones (Adapters)
│   │   ├── Data/
│   │   │   ├── AppDbContext.cs     # EF Core context con global query filters
│   │   │   ├── Configurations/     # Entity type configurations
│   │   │   └── Migrations/         # EF Core migrations
│   │   ├── Repositories/          # Repository pattern sobre EF Core
│   │   ├── ExternalServices/      # Clientes: OpenAI, Whisper, S3/MinIO
│   │   └── Encryption/            # AES-256-GCM service
│   └── ReportAI.Web/              # Angular 18 frontend
│       └── src/app/
│           ├── core/              # Guards, interceptors, servicios singleton
│           ├── shared/            # Componentes reutilizables
│           └── features/
│               ├── auth/          # Login, registro, onboarding
│               ├── dashboard/     # Vista principal con informes recientes
│               ├── patients/      # Lista, ficha, alta de pacientes
│               ├── sessions/      # Input de notas, transcripcion de audio
│               ├── reports/       # Generacion, preview, edicion, exportacion
│               ├── admin/         # Panel admin, metricas, alertas, config
│               └── onboarding/    # Wizard de primer uso (5 pasos)
├── tests/
│   ├── ReportAI.UnitTests/         # xUnit + Moq
│   ├── ReportAI.IntegrationTests/  # xUnit + Testcontainers
│   └── ReportAI.E2E/              # Cypress
└── scripts/
    ├── init-extensions.sql         # Extensiones PostgreSQL (uuid-ossp, pgcrypto, vector, pg_trgm)
    ├── seed-instruments.sql        # Carga inicial de instrumentos de evaluacion
    ├── seed-dictionary.sql         # Diccionario clinico para correccion de Whisper
    └── seed-demo.sql              # Datos de demo para desarrollo
```

---

## Setup

### Prerequisitos

- [Docker](https://docs.docker.com/get-docker/) y Docker Compose
- [.NET 8 SDK](https://dotnet.microsoft.com/download/dotnet/8.0) (para desarrollo local sin Docker)
- [Node.js 20+](https://nodejs.org/) y Angular CLI (para desarrollo frontend sin Docker)
- Una API key de [OpenAI](https://platform.openai.com/) (para LLM y Whisper)

### Opcion 1: Docker Compose (todo incluido)

Levanta la API, frontend, PostgreSQL, Redis y MinIO:

```bash
# Clonar el repositorio
git clone <repo-url> && cd reportai

# Configurar API key de OpenAI
export OPENAI_API_KEY=sk-...

# Levantar todo
docker compose up -d
```

| Servicio | URL | Descripcion |
|----------|-----|-------------|
| Frontend | http://localhost:4200 | Angular dev server con hot reload |
| API | http://localhost:5000 | ASP.NET Core Web API |
| PostgreSQL | localhost:5432 | pgvector/pgvector:pg16 (user: `reportai`, pass: `dev_password`) |
| Redis | localhost:6379 | Redis 7 Alpine |
| MinIO API | http://localhost:9000 | S3 compatible (user: `minioadmin`, pass: `minioadmin`) |
| MinIO Console | http://localhost:9001 | UI de administracion de MinIO |

El servicio `seed` ejecuta automaticamente los scripts SQL de carga inicial despues de que la API aplique las migraciones.

### Opcion 2: Solo infraestructura + desarrollo local

Levanta solo la base de datos, Redis y MinIO en Docker, y ejecuta la API y frontend localmente:

```bash
# Levantar solo infraestructura
docker compose up -d db redis minio

# Backend
cd src/ReportAI.API
dotnet run

# Frontend (en otra terminal)
cd src/ReportAI.Web
npm install
ng serve
```

### Migraciones

```bash
# Crear nueva migracion
dotnet ef migrations add NombreMigracion \
  --project src/ReportAI.Infrastructure \
  --startup-project src/ReportAI.API

# Aplicar migraciones
dotnet ef database update \
  --project src/ReportAI.Infrastructure \
  --startup-project src/ReportAI.API
```

### Seed de datos

```bash
docker exec -i reportai-db psql -U reportai -d reportai < scripts/seed-instruments.sql
docker exec -i reportai-db psql -U reportai -d reportai < scripts/seed-dictionary.sql
docker exec -i reportai-db psql -U reportai -d reportai < scripts/seed-demo.sql
```

### Variables de Entorno

| Variable | Descripcion | Ejemplo |
|----------|-------------|---------|
| `DATABASE_URL` | Connection string PostgreSQL | `Host=localhost;Port=5432;Database=reportai;Username=reportai;Password=dev_password` |
| `REDIS_URL` | Connection string Redis | `localhost:6379` |
| `OPENAI_API_KEY` | API key de OpenAI (LLM + Whisper) | `sk-...` |
| `MINIO_ENDPOINT` | Endpoint de MinIO/S3 | `localhost:9000` |
| `MINIO_ACCESS_KEY` | Access key de MinIO/S3 | `minioadmin` |
| `MINIO_SECRET_KEY` | Secret key de MinIO/S3 | `minioadmin` |
| `ENCRYPTION_MASTER_KEY` | Llave maestra AES-256 (base64) | `dGhpcyBpcyBhIGRl...` |
| `JWT_SECRET` | Secret para firma JWT (min 32 chars) | `dev-jwt-secret-min-32-chars-long!!` |
| `JWT_ISSUER` | Issuer del JWT | `reportai` |
| `JWT_AUDIENCE` | Audience del JWT | `reportai-web` |

---

## API

### Autenticacion

Todos los endpoints (excepto login y health) requieren:
- Header `Authorization: Bearer <jwt_token>`
- Header `X-Tenant-Id: <tenant_uuid>`

El tenant se valida contra los claims del JWT. Un usuario solo puede pertenecer a un tenant.

### Formato de respuesta

```json
{
  "data": { },
  "error": null,
  "metadata": { }
}
```

Paginacion:
```
GET /api/v1/patients?page=1&pageSize=20&status=active&search=mart
```
```json
{
  "data": [],
  "total": 45,
  "page": 1,
  "metadata": { }
}
```

### Endpoints principales

#### Auth
| Metodo | Ruta | Descripcion |
|--------|------|-------------|
| POST | `/api/v1/auth/login` | Login (email + password -> JWT + refresh token) |
| POST | `/api/v1/auth/refresh` | Renovar JWT con refresh token |
| POST | `/api/v1/auth/logout` | Invalidar refresh token |

#### Patients
| Metodo | Ruta | Descripcion |
|--------|------|-------------|
| GET | `/api/v1/patients` | Listar pacientes del profesional (filtros: status, search, diagnosis) |
| POST | `/api/v1/patients` | Crear paciente |
| GET | `/api/v1/patients/{patientId}` | Obtener ficha del paciente |
| PUT | `/api/v1/patients/{patientId}` | Actualizar paciente |
| POST | `/api/v1/patients/{patientId}/discharge` | Alta del paciente |

#### Sessions
| Metodo | Ruta | Descripcion |
|--------|------|-------------|
| GET | `/api/v1/patients/{patientId}/sessions` | Listar sesiones del paciente |
| POST | `/api/v1/patients/{patientId}/sessions` | Crear sesion (notas + instrumentos + objetivos) |
| GET | `/api/v1/sessions/{sessionId}` | Obtener sesion con detalles |
| PUT | `/api/v1/sessions/{sessionId}` | Actualizar sesion |

#### Reports
| Metodo | Ruta | Descripcion |
|--------|------|-------------|
| POST | `/api/v1/sessions/{sessionId}/reports/generate` | Iniciar generacion de informe |
| GET | `/api/v1/reports/{reportId}` | Obtener informe con contenido |
| PUT | `/api/v1/reports/{reportId}/sections/{sectionKey}` | Editar seccion |
| POST | `/api/v1/reports/{reportId}/sections/{sectionKey}/confirm` | Confirmar seccion |
| POST | `/api/v1/reports/{reportId}/sections/{sectionKey}/regenerate` | Regenerar seccion |
| POST | `/api/v1/reports/{reportId}/export` | Exportar a Word/PDF |
| GET | `/api/v1/reports` | Listar informes del profesional (filtros: status, patient) |

#### Admin
| Metodo | Ruta | Descripcion |
|--------|------|-------------|
| GET | `/api/v1/admin/metrics` | Metricas agregadas del tenant |
| GET | `/api/v1/admin/alerts` | Alertas activas (drafts viejos, bias, inactivos) |
| GET | `/api/v1/admin/professionals` | Listar profesionales del tenant |
| GET | `/api/v1/admin/templates` | Listar templates del tenant |
| POST | `/api/v1/admin/templates` | Crear template |

#### Soporte
| Metodo | Ruta | Descripcion |
|--------|------|-------------|
| POST | `/api/v1/support/tickets` | Crear ticket de soporte |
| GET | `/api/v1/support/tickets` | Listar tickets del profesional |

#### Health
| Metodo | Ruta | Descripcion |
|--------|------|-------------|
| GET | `/health` | Health check (database, redis, llm_api, storage) |

### Roles y autorizacion

| Accion | Professional | Admin | Clinical Director |
|--------|:---:|:---:|:---:|
| Ver sus pacientes | Si | No | Si (su especialidad) |
| Crear sesion/informe | Si | No | Si |
| Ver informes de otros | No | No | Si (solo lectura) |
| Gestionar profesionales | No | Si | No |
| Gestionar templates | No | Si | Si |
| Ver metricas agregadas | No | Si | Si |
| Configurar tenant | No | Si | No |

---

## Seguridad

### Encriptacion

| Capa | Mecanismo |
|------|-----------|
| En reposo (campos sensibles) | AES-256-GCM a nivel de aplicacion |
| En transito | TLS 1.3, HSTS, WSS |
| Busqueda segura | HMAC-SHA256 trigramas (no reversible) |
| Llaves | Env vars (dev), AWS KMS (produccion) con DEK por tenant |

**Campos encriptados:** nombre del paciente, RUT, notas de sesion, transcripciones, notas de contexto.

### Autenticacion
- JWT Bearer con expiracion de 1 hora
- Refresh token con expiracion de 7 dias
- Claims: `sub` (professional_id), `tenant_id`, `role`, `specialty`

### Rate Limiting (Redis sliding window)

| Scope | Limite |
|-------|--------|
| Generaciones de borrador por profesional | 50/dia |
| Regeneraciones por informe | 10 |
| Regeneraciones por seccion | 5 |
| Ajustes con instruccion por seccion | 5 |
| Generaciones totales por tenant | 500/dia (ajustable) |

### Procesamiento con IA
- Solo se envian iniciales (no nombre completo), diagnostico y edad al LLM
- Nunca se envia RUT ni datos de contacto
- Modo anonimizado (upgrade): tokenizacion previa al envio con re-insercion post-proceso

### Audit
- Tabla `audit_log` append-only (nunca se modifica ni elimina)
- Registra: quien, que accion, sobre que entidad, cuando, desde que IP
- Retencion: 2 anios activos, luego cold storage

### Compliance
- **Ley 19.628** — Proteccion de datos personales
- **Ley 20.584** — Derechos y deberes del paciente
- **Ley 20.285** — Acceso a informacion publica
- **Ley 19.799** — Firma electronica

> Documentacion completa: [`docs/PRIVACY.md`](docs/PRIVACY.md)

---

## Modelo de Negocio

### Pricing (Plan Clinica: 6-20 profesionales)

| Concepto | Precio |
|----------|--------|
| Setup y onboarding (unico) | $800.000 CLP (~$850 USD) |
| Suscripcion mensual por profesional | $12.000 CLP (~$13 USD) |
| Templates adicionales (sobre 5/anio) | $50.000 CLP c/u |
| Descuento pago semestral | 10% |

**Incluido por profesional:** 100 informes/mes, dictado por audio ilimitado, historial RAG, exportacion Word/PDF, soporte por chat.

**Incluido por centro:** panel admin, metricas, alertas de calidad, 5 templates/anio, backup y exportacion de datos.

### ROI estimado (caso NeuroIni, 12 profesionales)

| Metrica | Sin ReportAI | Con ReportAI |
|---------|:---:|:---:|
| Horas/mes en informes | 80 hrs | 20 hrs |
| Costo en tiempo ($30.000/hr) | $2.400.000 | $600.000 |
| Costo del producto | $0 | $210.667 |
| **Ahorro mensual** | | **$1.589.333** |
| **ROI** | | **~8.5x** |

### Costo operativo por informe: ~$0.055 USD

### Planes futuros

| Plan | Profesionales | Precio/prof |
|------|:---:|-------------|
| Individual | 1 | $18.000 CLP |
| Basico | 2-5 | $15.000 CLP |
| Clinica | 6-20 | $12.000 CLP |
| Enterprise | 20+ | Negociable (modo anonimizado, SLA, API) |

### Estrategia de expansion

1. **Meses 1-6:** neurorrehabilitacion (5 clientes)
2. **Meses 6-12:** psicologia y fonoaudiologia (15-20 clientes)
3. **Meses 12-18:** educacion especial / equipos PIE (30+ clientes)
4. **Meses 18-24:** verticales no-salud: legal, trabajo social (50+ clientes)

> Documentacion completa: [`docs/BUSINESS.md`](docs/BUSINESS.md)

---

## Convenciones de Codigo

### General
- **Codigo:** ingles (variables, clases, metodos)
- **UI:** espanol (Chile)
- **Comentarios:** espanol para logica clinica, ingles para codigo tecnico
- **Commits:** Conventional Commits en ingles (`feat:`, `fix:`, `docs:`, `refactor:`)

### Backend (.NET)
- Records para DTOs, interfaces para todos los servicios (DI)
- Repository pattern sobre EF Core
- Async/await en todos los metodos de I/O
- Excepciones de dominio personalizadas (no `Exception` generica)
- Logging estructurado con Serilog (nunca loggear datos de pacientes)
- Naming: PascalCase (clases/metodos), camelCase (variables locales)

### Frontend (Angular)
- Standalone components (no NgModules)
- Signals para estado local, RxJS para streams HTTP/WebSocket
- Smart/dumb component pattern, reactive forms, lazy loading por feature
- Tailwind utility classes, no CSS custom salvo excepciones justificadas
- Naming: kebab-case (archivos), PascalCase (clases), camelCase (propiedades)

### Base de Datos
- snake_case para tablas (plural) y columnas
- Todas las tablas: `id` (UUID PK), `created_at`, `tenant_id`
- Soft delete: `deleted_at`, `deleted_by`
- JSONB para datos semi-estructurados (scores, sections, metadata)
- Indices explicitos para queries frecuentes
- Migraciones con EF Core Migrations

### API REST
- Versionado: `/api/v1/`
- Respuesta: `{ data, error, metadata }`
- Paginacion: `?page=1&pageSize=20` -> `{ data, total, page }`
- HTTP status codes estandar (200, 201, 400, 401, 403, 404, 422, 500)

---

## Testing

```bash
# Unit tests (backend)
dotnet test tests/ReportAI.UnitTests

# Integration tests (backend, requiere Docker para Testcontainers)
dotnet test tests/ReportAI.IntegrationTests

# Unit tests (frontend)
cd src/ReportAI.Web && ng test

# E2E tests
cd src/ReportAI.Web && npx cypress run

# Build de produccion (frontend)
cd src/ReportAI.Web && ng build --configuration production
```

**Estrategia:**
- Tests unitarios para todos los servicios del Core (logica de negocio)
- Tests de integracion con Testcontainers (PostgreSQL + Redis reales)
- Tests E2E con Cypress para flujos criticos (login, crear sesion, generar informe, exportar)

---

## Documentacion

| Documento | Contenido |
|-----------|-----------|
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Arquitectura detallada, capas, middleware, multi-tenancy, auth, jobs, SignalR, health checks |
| [`docs/DATA_MODEL.md`](docs/DATA_MODEL.md) | Modelo de datos completo: 18 tablas, indices, schemas JSONB, extensiones PostgreSQL |
| [`docs/PIPELINE.md`](docs/PIPELINE.md) | Pipeline de 7 pasos: prompts, inputs/outputs, fallbacks, rate limiting, costos |
| [`docs/RAG_STRATEGY.md`](docs/RAG_STRATEGY.md) | Estrategia RAG: que se vectoriza, cuando, como se consulta, presupuesto de contexto |
| [`docs/PRIVACY.md`](docs/PRIVACY.md) | Seguridad, encriptacion, clasificacion de datos, audit, compliance, respuesta a incidentes |
| [`docs/UI_FLOWS.md`](docs/UI_FLOWS.md) | Wireframes ASCII de todas las pantallas: dashboard, pacientes, input, generacion, edicion, admin |
| [`docs/BUSINESS.md`](docs/BUSINESS.md) | Pricing, ROI, estructura de costos, margenes, estrategia de expansion |
| [`docs/ADOPTION.md`](docs/ADOPTION.md) | Plan de adopcion de 8 semanas, onboarding de templates, manejo de resistencia |

---

## Licencia

Proyecto privado. Todos los derechos reservados.
