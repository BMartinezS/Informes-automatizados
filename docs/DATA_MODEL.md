# DATA_MODEL.md — Modelo de Datos Completo

## Convenciones

- Todas las tablas: `id` UUID PK, `created_at` TIMESTAMPTZ DEFAULT NOW()
- Tablas con tenant: `tenant_id` UUID FK NOT NULL
- Tablas con soft delete: `deleted_at` TIMESTAMPTZ NULL, `deleted_by` UUID FK NULL
- JSONB para datos semi-estructurados
- snake_case para tablas y columnas
- Todas las queries aplican `WHERE deleted_at IS NULL` por defecto (EF Core global filter)
- Todas las queries de datos con tenant aplican `WHERE tenant_id = :current` (EF Core global filter)

## Diagrama de Relaciones

```
tenants
  │
  ├── 1:N ── professionals ── N:M ── patients (via patient_professionals)
  │              │                      │
  │              │                      ├── 1:N ── intervention_plans
  │              │                      │              │
  │              │                      │              └── 1:N ── objectives
  │              │                      │
  │              │                      └── 1:N ── sessions
  │              │                                     │
  │              │                                     ├── 1:N ── session_objectives
  │              │                                     ├── 1:N ── session_instruments
  │              │                                     └── 1:N ── reports
  │              │                                                │
  │              │                                                └── 1:N ── generation_jobs
  │              │
  │              ├── 1:N ── notifications
  │              └── 1:N ── support_tickets
  │
  ├── 1:N ── templates
  ├── 1:N ── instruments
  ├── 1:N ── clinical_dictionary
  ├── 1:N ── webhooks
  ├── 1:N ── api_keys
  └── 1:N ── audit_log
```

## Tablas

### tenants

```sql
CREATE TABLE tenants (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name            VARCHAR(200) NOT NULL,            -- "NeuroIni"
    legal_name      VARCHAR(300),                     -- "Instituto Neurociencias e Investigación SpA"
    rut_empresa     VARCHAR(20),
    logo_url        VARCHAR(500),
    stamp_image_url VARCHAR(500),                     -- timbre institucional
    auto_insert_stamp BOOLEAN DEFAULT FALSE,
    address         VARCHAR(500),
    phone           VARCHAR(50),
    email           VARCHAR(200),
    plan            VARCHAR(20) NOT NULL DEFAULT 'free_trial',  -- free_trial, basic, clinic, enterprise
    privacy_mode    VARCHAR(20) NOT NULL DEFAULT 'cloud',       -- cloud, anonymized
    active          BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
-- plan CHECK: plan IN ('free_trial', 'basic', 'clinic', 'enterprise')
-- privacy_mode CHECK: privacy_mode IN ('cloud', 'anonymized')
```

### professionals

```sql
CREATE TABLE professionals (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id               UUID NOT NULL REFERENCES tenants(id),
    name                    VARCHAR(200) NOT NULL,
    rut                     VARCHAR(20),
    email                   VARCHAR(200) NOT NULL,
    password_hash           VARCHAR(500) NOT NULL,
    specialty               VARCHAR(50) NOT NULL,       -- neurologist, OT, speech, psychologist, kinesiologist, nutritionist, other
    license_number          VARCHAR(50),                 -- registro SIS/Superintendencia
    role                    VARCHAR(30) NOT NULL DEFAULT 'professional', -- professional, admin, clinical_director
    review_mode             VARCHAR(10) NOT NULL DEFAULT 'full',         -- full, agile
    confirmed_reports_count INTEGER NOT NULL DEFAULT 0,
    zero_edit_streak        INTEGER NOT NULL DEFAULT 0,
    review_mode_locked_until TIMESTAMPTZ,
    writing_preferences     JSONB,                       -- {tone, person, verbosity, include_theoretical_refs, preferred_frameworks[]}
    signature_image_url     VARCHAR(500),
    auto_insert_signature   BOOLEAN DEFAULT FALSE,
    onboarding_completed    BOOLEAN NOT NULL DEFAULT FALSE,
    tos_accepted_at         TIMESTAMPTZ,
    active                  BOOLEAN NOT NULL DEFAULT TRUE,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    refresh_token           VARCHAR(500),
    refresh_token_expires   TIMESTAMPTZ,

    UNIQUE (tenant_id, email)
);

CREATE INDEX idx_professionals_tenant ON professionals(tenant_id) WHERE active = TRUE;
```

### patients

```sql
CREATE TABLE patients (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id               UUID NOT NULL REFERENCES tenants(id),
    code                    VARCHAR(20) NOT NULL,        -- "PAC-2847", único por tenant
    initials                VARCHAR(10),                 -- "D.F.A.R."
    encrypted_name          BYTEA,                       -- AES-256
    encrypted_rut           BYTEA,                       -- AES-256
    encrypted_name_tokens   VARCHAR(100)[],              -- HMAC trigramas para búsqueda
    birth_date              DATE,
    diagnosis_primary       VARCHAR(300),                -- no encriptado, necesario para filtros
    diagnosis_secondary     VARCHAR(300),
    referral_source         VARCHAR(200),
    intake_date             DATE,
    status                  VARCHAR(20) NOT NULL DEFAULT 'active',  -- active, discharged, on_hold
    discharged_at           TIMESTAMPTZ,
    discharge_reason        VARCHAR(50),                 -- objectives_met, partial, referral, abandonment, relocation, other
    encrypted_context_notes BYTEA,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at              TIMESTAMPTZ,
    deleted_by              UUID REFERENCES professionals(id),

    UNIQUE (tenant_id, code)
);

CREATE INDEX idx_patients_tenant_status ON patients(tenant_id, status) WHERE deleted_at IS NULL;
CREATE INDEX idx_patients_tenant_tokens ON patients USING GIN(tenant_id, encrypted_name_tokens) WHERE deleted_at IS NULL;
CREATE INDEX idx_patients_tenant_diagnosis ON patients(tenant_id, diagnosis_primary) WHERE deleted_at IS NULL;
```

### patient_professionals

```sql
CREATE TABLE patient_professionals (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id      UUID NOT NULL REFERENCES patients(id),
    professional_id UUID NOT NULL REFERENCES professionals(id),
    relationship    VARCHAR(20) NOT NULL DEFAULT 'primary',  -- primary, secondary, consultant
    since           DATE NOT NULL DEFAULT CURRENT_DATE,
    active          BOOLEAN NOT NULL DEFAULT TRUE,

    UNIQUE (patient_id, professional_id)
);

CREATE INDEX idx_pp_professional ON patient_professionals(professional_id) WHERE active = TRUE;
CREATE INDEX idx_pp_patient ON patient_professionals(patient_id) WHERE active = TRUE;
```

### intervention_plans

```sql
CREATE TABLE intervention_plans (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id               UUID NOT NULL REFERENCES tenants(id),
    patient_id              UUID NOT NULL REFERENCES patients(id),
    professional_id         UUID NOT NULL REFERENCES professionals(id),
    plan_type               VARCHAR(20) NOT NULL,           -- initial, revision, discharge
    theoretical_framework   VARCHAR(100),                   -- MOHO, CBT, networks, other
    start_date              DATE NOT NULL,
    review_date             DATE,
    status                  VARCHAR(20) NOT NULL DEFAULT 'active',  -- active, completed, revised
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at              TIMESTAMPTZ,
    deleted_by              UUID REFERENCES professionals(id)
);

CREATE INDEX idx_plans_patient ON intervention_plans(patient_id, status) WHERE deleted_at IS NULL;
```

### objectives

```sql
CREATE TABLE objectives (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id               UUID NOT NULL REFERENCES tenants(id),
    plan_id                 UUID NOT NULL REFERENCES intervention_plans(id),
    parent_objective_id     UUID REFERENCES objectives(id),  -- para sub-objetivos
    type                    VARCHAR(20) NOT NULL,            -- transversal, short_term, medium_term, long_term
    description             TEXT NOT NULL,
    indicator               TEXT,
    status                  VARCHAR(20) NOT NULL DEFAULT 'active',  -- active, achieved, discontinued
    target_date             DATE,
    achieved_date           DATE,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at              TIMESTAMPTZ,
    deleted_by              UUID REFERENCES professionals(id)
);

CREATE INDEX idx_objectives_plan ON objectives(plan_id, status) WHERE deleted_at IS NULL;
CREATE INDEX idx_objectives_patient ON objectives(tenant_id, status) WHERE deleted_at IS NULL;
```

### sessions

```sql
CREATE TABLE sessions (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id               UUID NOT NULL REFERENCES tenants(id),
    patient_id              UUID NOT NULL REFERENCES patients(id),
    professional_id         UUID NOT NULL REFERENCES professionals(id),
    session_number          INTEGER NOT NULL,
    session_date            DATE NOT NULL,
    duration_minutes        INTEGER,
    input_mode              VARCHAR(10) NOT NULL DEFAULT 'text',  -- text, audio, form, mixed
    raw_notes               BYTEA,                  -- encriptado
    audio_url               VARCHAR(500),            -- encriptado, nullable
    transcription           BYTEA,                   -- encriptado, nullable
    transcription_reviewed  BOOLEAN NOT NULL DEFAULT FALSE,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at              TIMESTAMPTZ,
    deleted_by              UUID REFERENCES professionals(id)
);

CREATE INDEX idx_sessions_patient_date ON sessions(patient_id, session_date DESC) WHERE deleted_at IS NULL;
CREATE INDEX idx_sessions_professional_date ON sessions(professional_id, session_date DESC) WHERE deleted_at IS NULL;
CREATE INDEX idx_sessions_tenant_date ON sessions(tenant_id, session_date DESC) WHERE deleted_at IS NULL;
```

### session_objectives

```sql
CREATE TABLE session_objectives (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id          UUID NOT NULL REFERENCES sessions(id),
    objective_id        UUID NOT NULL REFERENCES objectives(id),
    achievement_level   VARCHAR(25) NOT NULL DEFAULT 'in_progress',  -- not_addressed, in_progress, partially_achieved, achieved
    notes               TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (session_id, objective_id)
);

CREATE INDEX idx_so_objective ON session_objectives(objective_id, created_at);
CREATE INDEX idx_so_session ON session_objectives(session_id);
```

### instruments

```sql
CREATE TABLE instruments (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id       UUID REFERENCES tenants(id),   -- NULL = instrumento global
    name            VARCHAR(100) NOT NULL,          -- "ACIS", "COSA", "WISC-V"
    category        VARCHAR(20) NOT NULL DEFAULT 'standardized',  -- standardized, custom
    specialty_tags  VARCHAR(30)[] NOT NULL DEFAULT '{}',
    description     TEXT,
    schema          JSONB NOT NULL,                 -- estructura del instrumento (dominios, subcategorías, rangos, interpretaciones)
    normative_data  JSONB,                          -- tablas de normas por edad/población
    active          BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_instruments_tenant ON instruments(tenant_id) WHERE active = TRUE;
CREATE INDEX idx_instruments_specialty ON instruments USING GIN(specialty_tags) WHERE active = TRUE;
```

### session_instruments

```sql
CREATE TABLE session_instruments (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id      UUID NOT NULL REFERENCES sessions(id),
    patient_id      UUID NOT NULL REFERENCES patients(id),   -- desnormalizado para queries directos
    instrument_id   UUID NOT NULL REFERENCES instruments(id),
    scores          JSONB NOT NULL,                          -- puntajes según schema del instrumento
    observations    TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Trigger para auto-fill patient_id desde session
-- CREATE TRIGGER trg_si_patient_id BEFORE INSERT ON session_instruments
--   FOR EACH ROW SET NEW.patient_id = (SELECT patient_id FROM sessions WHERE id = NEW.session_id);

CREATE INDEX idx_si_patient_instrument ON session_instruments(patient_id, instrument_id, created_at);
CREATE INDEX idx_si_session ON session_instruments(session_id);
```

### templates

```sql
CREATE TABLE templates (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id           UUID NOT NULL REFERENCES tenants(id),
    name                VARCHAR(200) NOT NULL,
    report_type         VARCHAR(20) NOT NULL,           -- session, evaluation, progress, discharge, custom
    specialty_tags      VARCHAR(30)[] NOT NULL DEFAULT '{}',
    version             INTEGER NOT NULL DEFAULT 1,
    parent_template_id  UUID REFERENCES templates(id),  -- versión anterior
    is_current          BOOLEAN NOT NULL DEFAULT TRUE,
    sections            JSONB NOT NULL,                  -- estructura de secciones con config por sección
    docx_template_url   VARCHAR(500),                   -- archivo .docx base con estilos
    active              BOOLEAN NOT NULL DEFAULT TRUE,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_by          UUID REFERENCES professionals(id)
);

-- Solo una versión current por (tenant, name, report_type)
CREATE UNIQUE INDEX idx_templates_current ON templates(tenant_id, name, report_type) WHERE is_current = TRUE AND active = TRUE;
CREATE INDEX idx_templates_tenant_type ON templates(tenant_id, report_type, is_current) WHERE active = TRUE;
```

### reports

```sql
CREATE TABLE reports (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id               UUID NOT NULL REFERENCES tenants(id),
    patient_id              UUID NOT NULL REFERENCES patients(id),
    professional_id         UUID NOT NULL REFERENCES professionals(id),
    session_id              UUID REFERENCES sessions(id),        -- nullable, puede ser informe global
    template_id             UUID NOT NULL REFERENCES templates(id),  -- apunta a versión específica
    report_type             VARCHAR(20) NOT NULL,
    version                 INTEGER NOT NULL DEFAULT 1,
    status                  VARCHAR(20) NOT NULL DEFAULT 'draft',    -- draft, review, confirmed, exported
    generated_content       JSONB,                   -- output estructurado del LLM
    final_content           JSONB,                   -- después de ediciones del profesional
    sections_confirmed      VARCHAR(50)[] DEFAULT '{}',  -- keys de secciones confirmadas
    validation_answers      JSONB,                   -- respuestas a preguntas de validación
    edit_diff               JSONB,                   -- cambios del profesional vs borrador (ver formato en docs)
    generation_metadata     JSONB,                   -- modelo, tokens, pasos, confidence markers
    exported_file_url       VARCHAR(500),
    exported_at             TIMESTAMPTZ,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at              TIMESTAMPTZ,
    deleted_by              UUID REFERENCES professionals(id)
);

CREATE INDEX idx_reports_professional_status ON reports(professional_id, status, created_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX idx_reports_patient ON reports(patient_id, created_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX idx_reports_tenant_status ON reports(tenant_id, status, updated_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX idx_reports_tenant_date ON reports(tenant_id, created_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX idx_reports_template ON reports(template_id);
```

### generation_jobs

```sql
CREATE TABLE generation_jobs (
    id                  UUID PRIMARY KEY,                -- generation_id
    report_id           UUID NOT NULL REFERENCES reports(id),
    tenant_id           UUID NOT NULL REFERENCES tenants(id),
    professional_id     UUID NOT NULL REFERENCES professionals(id),
    status              VARCHAR(20) NOT NULL DEFAULT 'queued',  -- queued, processing, completed, failed, cancelled
    current_step        INTEGER NOT NULL DEFAULT 0,
    steps_completed     JSONB NOT NULL DEFAULT '{}',     -- estado de cada paso
    error_log           JSONB,
    started_at          TIMESTAMPTZ,
    completed_at        TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_genjobs_report ON generation_jobs(report_id, created_at DESC);
-- Solo un job activo por report
CREATE UNIQUE INDEX idx_genjobs_active ON generation_jobs(report_id) WHERE status IN ('queued', 'processing');
```

### audit_log

```sql
CREATE TABLE audit_log (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id       UUID NOT NULL,                       -- sin FK para no acoplar
    professional_id UUID,                                -- nullable para acciones de sistema
    action          VARCHAR(30) NOT NULL,
    entity_type     VARCHAR(30) NOT NULL,
    entity_id       UUID,
    metadata        JSONB,                               -- detalles, IP, user_agent, etc.
    timestamp       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Tabla append-only: no UPDATE, no DELETE
CREATE INDEX idx_audit_tenant_time ON audit_log(tenant_id, timestamp DESC);
CREATE INDEX idx_audit_entity ON audit_log(tenant_id, entity_type, entity_id);
CREATE INDEX idx_audit_professional ON audit_log(tenant_id, professional_id, timestamp DESC);
```

### notifications

```sql
CREATE TABLE notifications (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id       UUID NOT NULL REFERENCES tenants(id),
    professional_id UUID NOT NULL REFERENCES professionals(id),
    type            VARCHAR(30) NOT NULL,                -- draft_stale, report_shared, monthly_report_due, patient_inactive, review_mode_changed, generation_ready, zero_edit_alert, high_usage_alert, template_error, patient_followup_due
    title           VARCHAR(300) NOT NULL,
    body            TEXT,
    entity_type     VARCHAR(30),
    entity_id       UUID,
    channel         VARCHAR(10) NOT NULL DEFAULT 'in_app',  -- in_app, email, both
    read            BOOLEAN NOT NULL DEFAULT FALSE,
    read_at         TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notif_professional_unread ON notifications(professional_id, read, created_at DESC);
CREATE INDEX idx_notif_tenant_type ON notifications(tenant_id, type, created_at DESC);
```

### clinical_dictionary

```sql
CREATE TABLE clinical_dictionary (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id           UUID REFERENCES tenants(id),     -- NULL = diccionario global
    term                VARCHAR(200) NOT NULL,
    specialty_tags      VARCHAR(30)[] NOT NULL DEFAULT '{}',
    phonetic_variants   VARCHAR(200)[] DEFAULT '{}',     -- cómo Whisper podría transcribirlo mal
    category            VARCHAR(20) NOT NULL,             -- instrument, diagnosis, procedure, anatomy, medication, framework
    active              BOOLEAN NOT NULL DEFAULT TRUE,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_dict_tenant_specialty ON clinical_dictionary USING GIN(specialty_tags) WHERE active = TRUE;
CREATE INDEX idx_dict_term_trigram ON clinical_dictionary USING gin(term gin_trgm_ops) WHERE active = TRUE;
```

### autosaves

```sql
CREATE TABLE autosaves (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id       UUID NOT NULL REFERENCES tenants(id),
    session_id      UUID REFERENCES sessions(id),
    report_id       UUID REFERENCES reports(id),
    professional_id UUID NOT NULL REFERENCES professionals(id),
    field           VARCHAR(30) NOT NULL,                -- raw_notes, scores, section_edit
    content         BYTEA NOT NULL,                      -- encriptado
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- UPSERT por (session_id, field) o (report_id, field)
CREATE UNIQUE INDEX idx_autosave_session ON autosaves(session_id, field) WHERE session_id IS NOT NULL;
CREATE UNIQUE INDEX idx_autosave_report ON autosaves(report_id, field) WHERE report_id IS NOT NULL;
```

### support_tickets

```sql
CREATE TABLE support_tickets (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id           UUID NOT NULL REFERENCES tenants(id),
    professional_id     UUID NOT NULL REFERENCES professionals(id),
    ticket_number       INTEGER NOT NULL,                -- auto-increment por tenant
    category            VARCHAR(20) NOT NULL,             -- bug, question, feature_request, other
    description         TEXT NOT NULL,
    context_metadata    JSONB,                           -- URL, report_id, browser, errors
    status              VARCHAR(20) NOT NULL DEFAULT 'open',  -- open, in_progress, resolved, closed
    resolution_notes    TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at         TIMESTAMPTZ
);

CREATE INDEX idx_tickets_tenant_status ON support_tickets(tenant_id, status, created_at DESC);
```

### webhooks (V2)

```sql
CREATE TABLE webhooks (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id           UUID NOT NULL REFERENCES tenants(id),
    event_type          VARCHAR(30) NOT NULL,             -- report_exported, patient_created, session_created, patient_discharged
    url                 VARCHAR(500) NOT NULL,
    secret              VARCHAR(200) NOT NULL,            -- para firma HMAC del payload
    active              BOOLEAN NOT NULL DEFAULT TRUE,
    last_triggered_at   TIMESTAMPTZ,
    last_status_code    INTEGER,
    failure_count       INTEGER NOT NULL DEFAULT 0,       -- circuit breaker tras 10 fallas
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### api_keys (V3)

```sql
CREATE TABLE api_keys (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id       UUID NOT NULL REFERENCES tenants(id),
    key_hash        VARCHAR(100) NOT NULL,               -- SHA256 del API key
    name            VARCHAR(200) NOT NULL,
    permissions     VARCHAR(30)[] NOT NULL DEFAULT '{}',
    rate_limit      INTEGER NOT NULL DEFAULT 100,        -- requests/hora
    active          BOOLEAN NOT NULL DEFAULT TRUE,
    last_used_at    TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at      TIMESTAMPTZ
);
```

### embeddings (para RAG con pgvector)

```sql
CREATE TABLE embeddings (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id       UUID NOT NULL REFERENCES tenants(id),
    source_type     VARCHAR(20) NOT NULL,                -- report_section, session_notes, instrument_result, objective
    source_id       UUID NOT NULL,                       -- FK al registro fuente
    patient_id      UUID NOT NULL REFERENCES patients(id),
    professional_id UUID REFERENCES professionals(id),
    content_text    TEXT NOT NULL,                        -- texto que fue embebido
    embedding       vector(1536),                        -- pgvector, dimensión depende del modelo
    metadata        JSONB,                               -- session_date, section_key, instrument_name, etc.
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_embeddings_patient ON embeddings(tenant_id, patient_id, source_type);
CREATE INDEX idx_embeddings_vector ON embeddings USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);
```

## Extensiones PostgreSQL Requeridas

```sql
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "vector";       -- pgvector
CREATE EXTENSION IF NOT EXISTS "pg_trgm";      -- trigramas para búsqueda fuzzy
```

## JSONB Schemas Documentados

### instruments.schema

```json
{
  "domains": [
    {
      "name": "Físico",
      "subcategories": [
        {
          "name": "Posiciona",
          "score_type": "scale",
          "min": 1,
          "max": 4,
          "interpretations": {
            "1": "Déficit severo",
            "2": "Déficit moderado",
            "3": "Adecuado con observaciones",
            "4": "Competente"
          }
        }
      ]
    }
  ],
  "global_interpretation": {
    "ranges": [
      { "min": 0, "max": 40, "label": "Bajo" },
      { "min": 41, "max": 70, "label": "Medio" },
      { "min": 71, "max": 100, "label": "Alto" }
    ]
  }
}
```

### templates.sections

```json
{
  "sections": [
    {
      "key": "patient_context",
      "title": "Contextualización del usuario",
      "required": true,
      "ai_generated": true,
      "requires_confirmation": true,
      "prompt_hint": "Resumen de antecedentes del paciente"
    },
    {
      "key": "clinical_interpretation",
      "title": "Interpretación clínica",
      "required": true,
      "ai_generated": false,
      "requires_confirmation": true
    }
  ]
}
```

### reports.edit_diff

```json
{
  "version_from": 1,
  "version_to": 2,
  "timestamp": "2026-02-07T15:30:00Z",
  "total_change_percentage": 18.5,
  "sections": [
    {
      "section_key": "clinical_observations",
      "change_type": "modified",
      "changes": [
        {
          "type": "replace",
          "position": { "start": 145, "end": 178 },
          "original": "texto original",
          "edited": "texto editado",
          "was_inferred_marker": true
        }
      ],
      "original_length": 450,
      "final_length": 512,
      "section_change_percentage": 22.3
    }
  ]
}
```

### professionals.writing_preferences

```json
{
  "tone": "formal",
  "person": "third",
  "verbosity": "moderate",
  "include_theoretical_refs": true,
  "preferred_frameworks": ["MOHO", "CBT", "networks"]
}
```
