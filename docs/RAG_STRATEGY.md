# RAG_STRATEGY.md — Estrategia de Retrieval Augmented Generation

## Objetivo

Proveer contexto histórico del paciente al pipeline de generación para que los informes puedan referenciar sesiones anteriores, comparar evolución de puntajes, y mantener coherencia narrativa a lo largo del tratamiento.

## Infraestructura

- **Vector store:** pgvector (extensión de PostgreSQL) — evita un servicio externo adicional
- **Modelo de embeddings:** text-embedding-3-small de OpenAI (1536 dimensiones, barato y suficiente)
- **Tabla:** `embeddings` (ver DATA_MODEL.md)
- **Índice:** IVFFlat con cosine similarity, 100 listas

## Qué se Vectoriza

| Fuente | Chunking | Metadata |
|--------|----------|----------|
| Informes finales (final_content) | Por sección del informe. Cada sección es un chunk. | patient_id, session_date, section_key, professional_id, report_type |
| Resultados de instrumentos | Un chunk por aplicación de instrumento con scores serializados | patient_id, instrument_id, session_date, professional_id |
| Notas de sesión | Un chunk por sesión completo (son cortas, típicamente < 500 tokens) | patient_id, session_date, professional_id |
| Objetivos del plan | Un chunk por objetivo con descripción + estado actual | patient_id, plan_id, objective_type, status |

## Cuándo se Vectoriza

- **Al confirmar un informe** (status → confirmed): se vectorizan las secciones del informe final
- **Al crear una sesión**: se vectorizan las notas de sesión
- **Al registrar resultados de instrumentos**: se vectoriza el resultado
- **Al crear/modificar objetivos**: se vectoriza el objetivo

Se usa un job asíncrono (Hangfire) para no bloquear al usuario. La vectorización ocurre en background después de la acción del profesional.

## Cómo se Consulta

Al generar un informe (Paso 1 del pipeline), se ejecutan 4 queries en orden:

### Query 1: Últimas sesiones (filtro por metadata, NO semántico)

```sql
SELECT content_text, metadata
FROM embeddings
WHERE tenant_id = :tenant_id
  AND patient_id = :patient_id
  AND source_type = 'session_notes'
ORDER BY metadata->>'session_date' DESC
LIMIT 5;
```

Rápido y exacto. No necesita similitud semántica.

### Query 2: Historial de instrumentos (filtro directo)

```sql
SELECT content_text, metadata
FROM embeddings
WHERE tenant_id = :tenant_id
  AND patient_id = :patient_id
  AND source_type = 'instrument_result'
  AND metadata->>'instrument_id' = :instrument_id
ORDER BY metadata->>'session_date' DESC
LIMIT 10;
```

Para comparar evolución de puntajes.

### Query 3: Objetivos activos (filtro directo)

```sql
SELECT content_text, metadata
FROM embeddings
WHERE tenant_id = :tenant_id
  AND patient_id = :patient_id
  AND source_type = 'objective'
  AND metadata->>'status' = 'active';
```

### Query 4: Búsqueda semántica (solo cuando es necesario)

Se activa solo si las notas de la sesión actual contienen temas que podrían estar en sesiones antiguas no recientes. Ejemplo: "madre reporta cambio de medicación" → buscar en historial.

```sql
SELECT content_text, metadata,
       1 - (embedding <=> :query_embedding) AS similarity
FROM embeddings
WHERE tenant_id = :tenant_id
  AND patient_id = :patient_id
  AND source_type IN ('session_notes', 'report_section')
  AND 1 - (embedding <=> :query_embedding) > 0.75
ORDER BY similarity DESC
LIMIT 5;
```

## Presupuesto de Contexto

La ventana de contexto de Sonnet es amplia, pero queremos mantener el contexto compacto para mejorar calidad y reducir costos.

```
Budget por sección del prompt de generación:

Notas de sesión actual:          ~500-1000 tokens
Últimas 5 sesiones (resumen):    ~1500-2000 tokens
Historial de instrumentos:       ~500-1000 tokens
Objetivos activos:               ~300-500 tokens
Búsqueda semántica (si aplica):  ~500-1000 tokens
Template + instrucciones:        ~500-800 tokens
Writing preferences:             ~100 tokens

Total context máximo:            ~4000-6500 tokens
```

Si el contexto excede 6500 tokens, se priorizan:
1. Notas actuales (siempre completas)
2. Resultados de instrumentos actuales (siempre completos)
3. Objetivos activos (siempre completos)
4. Últimas 3 sesiones (reducir de 5)
5. Historial de instrumentos (últimos 5 en vez de 10)
6. Búsqueda semántica (se omite)

## Importación de Historial

Cuando un centro se onboarda y sube informes previos (opción A del flujo de migración):

1. Extraer texto de Word/PDF (pandoc o parser)
2. Usar Haiku para identificar metadatos: paciente, fecha, tipo de informe, profesional
3. Presentar resumen al admin para confirmar asociaciones
4. Vectorizar cada informe importado por secciones
5. Marcar como `source_type = 'imported_report_section'` para distinguirlos

Los informes importados alimentan el RAG pero no son editables en el sistema. Solo sirven como contexto histórico.

## Limpieza y Mantenimiento

- Al eliminar un paciente (soft delete): los embeddings no se eliminan inmediatamente (el paciente podría ser restaurado)
- Al purgar un paciente (hard delete, >1 año): eliminar todos los embeddings asociados
- Re-vectorización: si se cambia el modelo de embeddings, job batch para regenerar todos los embeddings
