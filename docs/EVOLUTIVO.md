# EVOLUTIVO.md — Plan de Evolución a Plataforma Multi-Vertical

> **Estado:** Planificado. Primero se completa la vertical clínica (ReportAI), luego se migra a arquitectura multi-core.

## Visión

Evolucionar ReportAI de un producto vertical para clínicas a una **plataforma horizontal de RAG + generación de informes** que sirva múltiples dominios profesionales. Todos comparten el mismo patrón: profesional + documentos de referencia + caso específico → informe con respaldo documental.

## Stack Objetivo (Post-Migración)

| Componente | Tecnología | Rol |
|---|---|---|
| **Orquestación RAG** | Haystack (deepset) | Framework de pipelines RAG configurables |
| **Ingesta de documentos** | MinerU | Extracción de PDFs complejos (tablas, figuras, layouts) |
| **RAG multimodal** | rag-anything | Procesamiento de documentos con diagramas, imágenes, gráficos |
| **Vector Store** | Qdrant | Búsqueda semántica sobre chunks de documentos |
| **Knowledge Graph** | Neo4j | Relaciones entre entidades del dominio (instrumentos, normativas, etc.) |
| **LLM** | OpenAI (gpt-5-mini o superior) | Generación, interpretación, redacción |
| **Backend API** | FastAPI (Python) | API REST + WebSocket |
| **Frontend** | Angular 18+ (se mantiene) | UI multi-vertical |
| **Storage** | MinIO / S3 | Documentos originales, templates, exports |
| **App DB** | PostgreSQL | Datos de aplicación, usuarios, tenants |
| **Cache/Queues** | Redis | Rate limiting, colas de procesamiento |

## Beneficio del Stack para la Vertical Clínica

Antes de migrar a multi-vertical, estas herramientas ya mejoran ReportAI para clínicas:

### Qdrant (reemplaza pgvector)
- Buscar informes anteriores del mismo paciente para coherencia longitudinal
- Buscar patrones similares en otros pacientes (anonimizados) para enriquecer interpretaciones
- Buscar en base de conocimiento clínico (manuales de instrumentos, baremos, criterios diagnósticos)

### MinerU (ingesta de documentos clínicos)
- Manuales de instrumentos de evaluación (WISC-V, BANFE, CAT, etc.)
- Baremos y tablas normativas chilenas
- Guías clínicas del MINSAL
- Papers de referencia
- Informes previos de otros profesionales (escaneados/PDF)

### Neo4j (knowledge graph clínico)
- Relaciones instrumento → dominio cognitivo (WISC-V → Memoria de Trabajo → Retención de dígitos)
- Relaciones diagnóstico → hallazgo (TDAH → déficit atencional → puntajes bajos en CPT)
- Relaciones intervención → objetivo (Terapia cognitiva → mejorar funciones ejecutivas)
- Permite interpretaciones más coherentes y fundamentadas por el LLM

### Haystack (orquestación del pipeline RAG)
- Reemplaza la orquestación manual del paso 1 del pipeline (Preparación de contexto)
- Retrieval con reranking ya resuelto
- Integración nativa con Qdrant, OpenAI y Neo4j

### rag-anything (multimodal clínico)
- Dibujos de pacientes (test de la figura humana, Rey-Osterrieth)
- Protocolos de registro escaneados
- Gráficos de evolución

## Arquitectura Multi-Core

```
┌─────────────────────────────────────────────────────────────┐
│                      TENANT / WORKSPACE                      │
│            (Una instancia por cliente/organización)           │
└──────────────────────────┬──────────────────────────────────┘
                           │
┌──────────────────────────▼──────────────────────────────────┐
│                    VERTICAL (dominio)                         │
│  Cada vertical define:                                       │
│  ├── Graph Schema    → entidades y relaciones del dominio    │
│  ├── Prompt Kit      → instrucciones para cada paso del LLM  │
│  ├── Template Kit    → plantillas de documentos de salida     │
│  ├── Ingestion Rules → cómo parsear los docs del dominio     │
│  └── UI Config       → campos, formularios, flujos           │
└──────────────────────────┬──────────────────────────────────┘
                           │
┌──────────────────────────▼──────────────────────────────────┐
│                     CORE PLATFORM                            │
│                                                              │
│  ┌─────────────┐  ┌──────────┐  ┌─────────┐  ┌──────────┐  │
│  │  Ingestion  │  │   RAG    │  │  Graph  │  │  Report  │  │
│  │  Engine     │  │  Engine  │  │  Engine │  │  Engine  │  │
│  │  (MinerU)   │  │(Haystack)│  │ (Neo4j) │  │ (DocGen) │  │
│  └──────┬──────┘  └────┬─────┘  └────┬────┘  └────┬─────┘  │
│         │              │             │             │         │
│  ┌──────▼──────────────▼─────────────▼─────────────▼──────┐  │
│  │              Storage Layer                              │  │
│  │  Qdrant (vectors)  Neo4j (graph)  S3 (files)  PG (app)│  │
│  └────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────┘
```

## Verticales Validadas por Análisis de Mercado (Feb 2026)

### Fase 0: Clínica (ACTUAL — en desarrollo)
- **Primer cliente:** NeuroIni (neurorrehabilitación, Chile)
- **TAM Chile:** ~99,800 psicólogos, 50-100 centros neuropsicológicos
- **Competencia en LATAM:** Cero en español
- **Pricing:** $12,000-$18,000 CLP/mo (~$13-19 USD)
- **Pain point:** 2-3 horas por informe neuropsicológico, 73% de referentes dice que la demora afecta al paciente
- **ARR estimado (Chile, año 3):** ~$36K (200 profesionales × $15/mo)
- **Rol estratégico:** Valida el core, primer ingreso, base para migración

### Fase 1: Minería/Ambiental (MEJOR OPORTUNIDAD)
- **TAM Chile:** ~$100-200M/año en preparación de EIA
- **Competencia:** Cero plataformas RAG para EIA en LATAM
- **Pain point:** EIA promedio toma 1,051 días, cuesta $500K-$1M+. 561 proyectos SEIA en 2024 (récord)
- **Portfolio minero Chile 2025-2034:** US$104.5B
- **Pricing:** $4,000-$8,000 USD/mo por consultora
- **ARR estimado (Chile, año 3):** ~$960K (20 consultoras × $4K/mo)
- **Graph schema:** Normativas (Ley 19.300, DS 40, NCh), componentes ambientales, compromisos RCA, zonas geográficas
- **Expansión:** Perú (segundo productor de cobre), Colombia, Argentina, Brasil

### Fase 2: Gobierno/Municipios (TIMING PERFECTO)
- **TAM Chile:** 345 municipios, $517M gasto IT gobierno
- **Competencia:** Cero plataformas RAG para municipios en LATAM
- **Pain point:** Ley 21.180 obliga digitalización total antes de dic 2027. Mayoría no ha empezado
- **Catalizadores:** $100M préstamo BID, ChileCompra ya licita análisis con IA, Latam-GPT (feb 2026)
- **Canal de venta:** Convenio Marco ChileCompra (446 proveedores, acceso a 345 municipios)
- **Pricing:** $200-$800 USD/mo por municipio
- **ARR estimado (Chile, año 3):** ~$300K (50 municipios × $500/mo)
- **Graph schema:** Leyes, decretos, OGUC, planes reguladores, actas, ordenanzas
- **Expansión:** Colombia (1,103 municipios), México (2,469), Perú (1,874 distritos)

### Fase 3: Legal (MERCADO GRANDE, COMPETIDO)
- **TAM LATAM:** $1.7B en 2024, creciendo a $4.8B en 2033
- **Competencia:** vLex/Vincent AI (español, $399/mo), BRANDLEX.AI (Chile), Harvey ($1,200/seat/año)
- **Pain point:** Hallucinations en citas legales, herramientas English-first, precio prohibitivo para estudios medianos
- **Oportunidad:** Gap de precio entre vLex ($399/mo) y herramientas básicas. Estudios medianos chilenos desatendidos
- **Pricing:** $50-$150 USD/user/mo
- **ARR estimado (Chile, año 3):** ~$120K (100 estudios × $100/mo)
- **Graph schema:** Leyes, artículos, jurisprudencia, causas, materias, relaciones REGULA/CITA/MODIFICA/DEROGA
- **Diferenciador necesario:** Knowledge graph de legislación chilena + citas verificables (vs vLex que es búsqueda)

### Futuras (por validar):
- **Auditoría/Compliance:** RegTech global $16B → $62B. Big 4 y auditoras pagan premium
- **Educación especial:** Decretos 170/83, PIE, informes de evaluación
- **Trabajo social:** Informes sociales, peritajes, normativa SENAME/MDS
- **Consultoría de ingeniería:** Normas técnicas, memorias de cálculo
- **Inmobiliario/Tasaciones:** Registros SII, conservador, planos reguladores

## Proyección Consolidada (Solo Chile, Año 3)

| Vertical | Clientes | Precio/mo | ARR |
|---|---|---|---|
| Clínica | 200 profesionales | $15 | $36K |
| Minería | 20 consultoras | $4,000 | $960K |
| Gobierno | 50 municipios | $500 | $300K |
| Legal | 100 estudios | $100 | $120K |
| **Total** | | | **~$1.4M** |

Con expansión LATAM el TAM se multiplica 10-20x.

## Definición de una Vertical (Paquete de Configuración)

Cada vertical es un paquete que define:

```python
vertical = {
    "id": "clinica",
    "name": "Clínica / Salud",

    # Entidades del knowledge graph
    "graph_schema": {
        "nodes": ["Instrumento", "Dominio", "Subprueba", "Diagnostico", "Intervencion"],
        "edges": ["EVALUA", "PERTENECE_A", "INDICA", "TRATA", "CORRELACIONA"]
    },

    # Tipos de documentos para ingesta
    "doc_types": ["manual_instrumento", "baremo", "guia_clinica", "paper", "informe_previo"],

    # Prompts para cada paso del pipeline
    "prompts": {
        "structuring": "Eres un asistente clínico. Organiza las notas...",
        "interpretation": "Analiza los puntajes según los baremos...",
        "drafting": "Redacta un informe neuropsicológico profesional..."
    },

    # Plantillas de documentos
    "templates": ["informe_neuropsicologico", "informe_fonoaudiologico", "informe_to"],

    # Campos del caso
    "case_fields": ["paciente", "edad", "diagnostico_referencia", "motivo_consulta"]
}
```

## Criterio de Migración

La migración de .NET a Python/Haystack se justifica cuando:
1. La vertical clínica esté estable y con clientes pagando
2. Se confirme la segunda vertical (minería probablemente)
3. Se valide que el core actual (pipeline de 7 pasos) necesita las capacidades de Haystack/Qdrant/Neo4j

**No migrar prematuramente.** El stack actual (.NET + pgvector) es suficiente para la vertical clínica. La migración se hace cuando el producto lo requiera, no antes.

## Regulaciones Relevantes por Vertical

| Vertical | Regulación clave | Deadline |
|---|---|---|
| Clínica | Ley 20.584 (derechos pacientes), Ley 21.719 (datos personales) | Dic 2026 (21.719) |
| Minería | Ley 19.300, DS 40, SEIA | Vigente |
| Gobierno | Ley 21.180 (transformación digital del Estado) | Dic 2027 |
| Legal | Ley 21.719 (datos personales), regulación AI pendiente | Dic 2026 |

## Referencias del Análisis de Mercado

Análisis realizado en febrero 2026 con datos de:
- Precedence Research, Mordor Intelligence, MarketsandMarkets (mercado RAG global)
- IMARC Group, Grand View Research (LATAM)
- Tracxn (legal tech Chile)
- SEA Chile, COCHILCO (minería/ambiental)
- ChileCompra, digital.gob.cl (gobierno)
- Superintendencia de Salud, RNPI (clínica)

Ver conversación original para fuentes completas y datos detallados.
