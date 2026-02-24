# PIPELINE.md — ⚠️ DEPRECADO

> **Este documento está DEPRECADO.** El pipeline batch de 7 pasos fue reemplazado por generación inline dentro del editor copiloto (Living Builder). Los párrafos se generan uno a uno mediante llamadas directas a OpenAI. NO implementar lo descrito abajo.

---

# (Archivo original — solo referencia histórica)

## Vista General

```
Notas del profesional
        ↓
  ┌─ Paso 1 ─┐   Preparar contexto (RAG + datos)         [Sin LLM]     ~2-5s
  ┌─ Paso 2 ─┐   Estructurar notas en secciones           [Haiku]       ~3-5s
  ┌─ Paso 3 ─┐   Generar datos de tablas                  [Sin LLM]     ~1-2s
  ┌─ Paso 4 ─┐   Interpretación clínica                   [Sonnet]      ~8-15s
  ┌─ Paso 5 ─┐   Redacción final                          [Sonnet]      ~8-15s
  ┌─ Paso 6 ─┐   Generar documento DOCX                   [Sin LLM]     ~3-5s
  ┌─ Paso 7 ─┐   Validación automática                    [Haiku]       ~3-5s
        ↓
  Informe listo para revisión
```

Tiempo total estimado: 15-45 segundos.

## Orquestación

El pipeline es ejecutado por un background job (Hangfire) y su progreso se comunica al frontend via SignalR.

### Idempotencia

Cada generación tiene un `generation_id` (UUID) almacenado en la tabla `generation_jobs`. Si el frontend hace retry con el mismo `report_id`:
- Si hay un job `processing` → retorna ese job (no crea nuevo)
- Si hay un job `failed` → crea nuevo job que retoma desde el último paso exitoso
- Si hay un job `completed` → retorna resultado existente

Los outputs intermedios de cada paso se almacenan en Redis con key `gen:{generation_id}:step:{N}` y TTL de 2 horas. Al completarse el pipeline, el output final se persiste en `reports.generated_content` y Redis se limpia.

### Comunicación de Progreso (SignalR)

Hub: `GenerationHub`, canal: `/hubs/generation`

Eventos emitidos:
- `StepStarted(stepNumber, stepName)` — al iniciar cada paso
- `StepCompleted(stepNumber, stepName, durationMs)` — al completar
- `StepFallback(stepNumber, stepName, fallbackReason)` — si se usó fallback
- `GenerationComplete(reportId)` — pipeline exitoso
- `GenerationFailed(errorMessage)` — pipeline abortado

### Regla de Aborto Global

Si 3 o más pasos fallan (incluso con fallback), el pipeline se aborta. Se notifica al profesional: "Estamos experimentando problemas técnicos. Tus notas están guardadas. Intenta generar el informe más tarde." Las notas nunca se pierden.

Si un paso falla más de 10 veces en una hora para cualquier tenant → alerta al equipo técnico.

## Paso 1: Preparación de Contexto

**Modelo:** Sin LLM (lógica de aplicación + vector search)
**Timeout:** 5 segundos
**Input:** session_id
**Output:** context_bundle (JSON)

### Lógica

1. Obtener datos de la sesión actual: raw_notes, transcription, session_objectives, session_instruments
2. Obtener datos del paciente: demographics, diagnosis, intake_date
3. Obtener objetivos activos del plan de intervención
4. Query al RAG:
   - Últimas 5 sesiones del paciente con este profesional (filtro por metadata, no semántico)
   - Resultados previos de los mismos instrumentos aplicados (filtro directo)
   - Búsqueda semántica solo si las notas mencionan algo específico que podría estar en historial
5. Obtener writing_preferences del profesional
6. Obtener template con sus secciones

### Output

```json
{
  "session": { "notes": "...", "date": "...", "number": 13 },
  "patient": { "initials": "D.F.A.R.", "age": 13, "diagnosis": "DI Leve" },
  "objectives_worked": [
    { "description": "Seguimiento de instrucciones", "level": "partially_achieved", "notes": "..." }
  ],
  "instruments_applied": [
    { "name": "ACIS", "scores": { ... }, "schema": { ... } }
  ],
  "previous_sessions": [ ... ],  // últimas 5
  "previous_instrument_results": [ ... ],  // historial de puntajes
  "active_objectives": [ ... ],
  "template_sections": [ ... ],
  "writing_preferences": { ... }
}
```

### Fallback
Si vector search falla → continuar sin historial. Marcar `context_limited: true` en metadata.
El informe se genera pero sin comparaciones con sesiones anteriores.

## Paso 2: Estructuración

**Modelo:** Haiku
**Timeout:** 10 segundos
**Input:** context_bundle
**Output:** structured_sections (JSON)

### Prompt

```
Eres un asistente de organización de notas clínicas.

Recibirás notas de una sesión de {specialty} y una estructura de informe con secciones definidas.

Tu tarea es ORGANIZAR el contenido de las notas en las secciones correspondientes.

REGLAS:
- NO interpretes ni agregues información que no esté en las notas
- NO redactes, solo organiza el contenido en las secciones
- Si una nota no encaja en ninguna sección, colócala en "observaciones_adicionales"
- Si una sección no tiene contenido correspondiente en las notas, déjala vacía
- Responde SOLO en JSON válido, sin markdown ni explicaciones

Secciones del template:
{template_sections como JSON}

Notas de la sesión:
{raw_notes o transcription}

Objetivos trabajados:
{objectives_worked como JSON}

Responde con:
{
  "sections": [
    {
      "key": "section_key",
      "raw_content": "contenido de las notas que corresponde a esta sección",
      "has_content": true/false
    }
  ]
}
```

### Fallback
Retry x1 → Si falla: las notas raw se insertan sin estructurar en la primera sección. Las demás se presentan vacías con placeholder "Complete esta sección manualmente."

## Paso 3: Generación de Tablas

**Modelo:** Sin LLM (lógica determinística)
**Timeout:** 2 segundos
**Input:** session_instruments + instrument schemas
**Output:** table_data (JSON)

### Lógica

1. Para cada instrumento aplicado en la sesión:
   - Tomar los scores ingresados por el profesional
   - Validar contra el schema del instrumento (rangos, tipos)
   - Generar interpretación por subcategoría basada en el schema
   - Calcular scores de dominio y score global si aplica
   - Si hay resultados previos del mismo instrumento, calcular delta

2. Formatear como datos tabulares listos para insertar en el informe

### Output

```json
{
  "tables": [
    {
      "instrument_name": "ACIS",
      "domains": [
        {
          "name": "Físico",
          "subcategories": [
            { "name": "Posiciona", "score": 3, "max": 4, "interpretation": "Adecuado con observaciones", "previous_score": 2, "delta": "+1" }
          ],
          "domain_score": 3.0
        }
      ],
      "total_score": 68,
      "global_interpretation": "Medio",
      "comparison": "Mejoría respecto a sesión #10 (score anterior: 55)"
    }
  ]
}
```

### Fallback
Si los scores no matchean el schema → tabla con datos raw sin interpretación + aviso "Verifique los puntajes ingresados."

## Paso 4: Interpretación Clínica

**Modelo:** Sonnet
**Timeout:** 30 segundos
**Input:** structured_sections + table_data + RAG context
**Output:** clinical_interpretations (JSON)

### Prompt

```
Eres un asistente de redacción clínica especializado en {specialty}.

Tu rol es generar interpretaciones clínicas basadas en los datos proporcionados. El profesional revisará y editará tu trabajo.

DATOS DE LA SESIÓN:
{structured_sections}

RESULTADOS DE INSTRUMENTOS:
{table_data}

HISTORIAL DEL PACIENTE (últimas sesiones):
{previous_sessions resumen}

RESULTADOS PREVIOS DE INSTRUMENTOS:
{previous_instrument_results}

OBJETIVOS ACTIVOS DEL PLAN:
{active_objectives}

REGLAS ESTRICTAS:
1. Basa tus interpretaciones SOLO en los datos proporcionados
2. Cuando hagas una inferencia que no esté directamente en los datos, márcala con [INFERIDO]
3. NO inventes puntajes, datos ni observaciones
4. Si los datos son insuficientes para una interpretación, escribe "Datos insuficientes para interpretación. Complete manualmente."
5. Compara con sesiones anteriores SOLO si hay datos comparativos disponibles
6. Usa terminología clínica apropiada para {specialty}
7. Responde SOLO en JSON válido

Responde con:
{
  "interpretations": [
    {
      "section_key": "evaluation_results",
      "content": "Interpretación clínica de los resultados...",
      "confidence_markers": [
        { "text": "frase inferida", "reason": "Inferido a partir del patrón de puntajes" }
      ]
    }
  ]
}
```

### Fallback
Retry x1 → Fallback a Haiku (interpretación más simple) → Si Haiku falla: secciones de interpretación marcadas como "Complete la interpretación clínica manualmente" con datos disponibles como referencia.

## Paso 5: Redacción Final

**Modelo:** Sonnet
**Timeout:** 30 segundos
**Input:** structured_sections + table_data + clinical_interpretations + template + writing_preferences
**Output:** final_json (JSON con contenido redactado por sección)

### Prompt

```
Eres un redactor profesional de informes clínicos de {specialty}.

Redacta un informe completo de tipo "{report_type}" usando el contenido estructurado proporcionado.

CONTENIDO POR SECCIÓN:
{structured_sections}

DATOS DE TABLAS:
{table_data}

INTERPRETACIONES CLÍNICAS:
{clinical_interpretations}

DATOS DEL PACIENTE:
- Iniciales: {initials}
- Edad: {age} años
- Diagnóstico: {diagnosis}
- Sesión N°: {session_number}
- Fecha: {session_date}

PREFERENCIAS DE REDACCIÓN DEL PROFESIONAL:
- Persona gramatical: {person}
- Tono: {tone}
- Nivel de detalle: {verbosity}
- Marcos teóricos: {preferred_frameworks}

REGLAS:
1. Respeta EXACTAMENTE la estructura de secciones del template
2. Usa la persona gramatical y tono indicados
3. Mantén las marcas [INFERIDO] del paso anterior
4. NO agregues información que no esté en los datos
5. Las tablas se pasan como datos estructurados, no las redactes en texto
6. Cada sección debe ser coherente con las anteriores
7. Responde SOLO en JSON válido

Responde con:
{
  "sections": [
    {
      "key": "patient_context",
      "title": "Contextualización del usuario",
      "content": "Texto redactado de la sección...",
      "has_table": false
    },
    {
      "key": "evaluation_results",
      "title": "Resultados de evaluación",
      "content": "Texto introductorio de la sección...",
      "has_table": true,
      "table_ref": "ACIS"
    }
  ]
}
```

### Fallback
Retry x1 → Fallback a Haiku → Si falla: contenido estructurado del paso 2 + tablas del paso 3 en formato semi-redactado.

## Paso 6: Generación de Documento

**Modelo:** Sin LLM (DocumentFormat.OpenXml o similar)
**Timeout:** 10 segundos
**Input:** final_json + template DOCX + tenant branding
**Output:** archivo .docx

### Lógica

1. Abrir template DOCX base (con estilos, logo, formato institucional)
2. Para cada sección del final_json:
   - Insertar título de sección como Heading
   - Insertar contenido como párrafo(s) con estilo apropiado
   - Si has_table: generar tabla Word con los datos de table_data
   - Si hay [INFERIDO]: marcar con highlight amarillo en el documento (solo para preview, se limpia al exportar)
3. Insertar header: logo + datos del centro
4. Insertar footer: página, código de informe, fecha, mención IA (si configurado)
5. Insertar datos del profesional y espacio para firma
6. Si auto_insert_signature: insertar imagen de firma
7. Si auto_insert_stamp: insertar imagen de timbre
8. Si status != confirmed: marca de agua "BORRADOR"
9. Guardar archivo en S3/MinIO

### Fallback
Si template DOCX falla → generar DOCX simple sin formato custom. Notificar al admin sobre el error del template.

## Paso 7: Validación Automática

**Modelo:** Haiku
**Timeout:** 15 segundos
**Input:** final_json + session_instruments scores + raw_notes
**Output:** validation_result + confidence_markers

### Prompt

```
Eres un verificador de informes clínicos. Tu tarea es verificar la consistencia entre un informe generado y los datos fuente.

INFORME GENERADO:
{final_json}

DATOS FUENTE - Notas del profesional:
{raw_notes}

DATOS FUENTE - Puntajes de instrumentos:
{session_instruments.scores}

VERIFICACIONES:
1. ¿Hay datos en el informe que NO estén en las fuentes? (datos inventados)
2. ¿Los puntajes mencionados en el informe coinciden con los ingresados?
3. ¿Hay secciones vacías que deberían tener contenido?
4. ¿Las interpretaciones son consistentes con los puntajes?

Responde con:
{
  "valid": true/false,
  "issues": [
    {
      "section_key": "clinical_observations",
      "type": "data_not_in_source",
      "detail": "El informe menciona 'contacto visual sostenido' pero las notas no mencionan contacto visual",
      "severity": "warning"
    }
  ],
  "validation_questions": [
    {
      "question": "El informe indica mejoría en seguimiento de instrucciones. ¿Es consistente con lo observado?",
      "section_key": "clinical_observations",
      "type": "confirm_interpretation"
    }
  ]
}
```

### Fallback
Si falla → skip silencioso. No bloquea al usuario. Todas las secciones se marcan como "sin validación automática". Banner: "La validación automática no está disponible. Revise el informe con atención adicional." Se loguea para revisión.

## Rate Limiting del Pipeline

```
Por profesional:
├── Generaciones de borrador: 50/día
├── Regeneraciones por informe: 10
├── Regeneraciones por sección: 5
└── Ajustes con instrucción por sección: 5

Por tenant:
├── Generaciones totales: 500/día
└── Ajustable según plan

Implementación: Redis sliding window
Key: "rl:{tenant_id}:{professional_id}:{action}:{date}"
```

## Costo Estimado por Informe

```
Paso 2 (Haiku):   ~1000 tokens in + ~800 out   = ~$0.001
Paso 4 (Sonnet):  ~4000 tokens in + ~1500 out  = ~$0.018
Paso 5 (Sonnet):  ~5000 tokens in + ~2000 out  = ~$0.022
Paso 7 (Haiku):   ~3000 tokens in + ~500 out   = ~$0.002

Total por informe: ~$0.043 USD
Con regeneraciones (promedio 1.3x): ~$0.055 USD
```
