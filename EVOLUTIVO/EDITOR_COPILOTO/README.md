# EVOLUTIVO: Editor Copiloto + Templates Inteligentes

**Fecha:** 2026-02-22
**Estado:** Planificacion
**Impacto:** Alto — Rediseno del flujo principal de creacion de informes

## Resumen Ejecutivo

Transformar el sistema de generacion de informes de un modelo "pipeline batch + revision" a un **editor copiloto unificado** donde el profesional escribe asistido por IA en tiempo real, con templates que se auto-seleccionan segun el contexto.

## Documentos del Plan

| Documento | Contenido |
|-----------|-----------|
| [01_VISION.md](./01_VISION.md) | Vision, principios de diseno, analisis del estado actual vs propuesto |
| [02_TEMPLATES_INTELIGENTES.md](./02_TEMPLATES_INTELIGENTES.md) | Rediseno del sistema de templates: auto-seleccion, gestion simplificada, templates base |
| [03_EDITOR_COPILOTO.md](./03_EDITOR_COPILOTO.md) | Diseno del editor unificado: fusion notas+informe, IA proactiva, RAG contextual |
| [04_CAMBIOS_TECNICOS.md](./04_CAMBIOS_TECNICOS.md) | Archivos a modificar/crear/eliminar, cambios en BD, endpoints, servicios |
| [05_FASES.md](./05_FASES.md) | Plan de implementacion por fases con dependencias y criterios de aceptacion |
| [06_MIGRACION.md](./06_MIGRACION.md) | Estrategia de migracion de datos y deprecacion de flujos actuales |

## Principios rectores

1. **Un solo flujo** — No hay 3 builders, hay 1 editor copiloto
2. **La IA acompana, no reemplaza** — Propone, sugiere, completa; el profesional decide
3. **Cero friccion** — Minimas decisiones tecnicas para el profesional
4. **El contexto viaja con el usuario** — RAG inline, no en panel separado
5. **Templates invisibles** — El profesional elige QUE hacer, no COMO se estructura

## Alcance

### Incluido
- Nuevo editor copiloto unificado (fusion de session-input + living-builder)
- Sistema de templates inteligentes con auto-seleccion
- IA proactiva con sugerencias en tiempo real por seccion
- RAG contextual integrado en el flujo de escritura
- Simplificacion de la interfaz de gestion de templates
- Validacion continua (reemplaza paso 7 del pipeline)

### Excluido (futuro)
- Aprendizaje automatico de preferencias del profesional (requiere datos de uso)
- Import de templates desde otros centros
- Marketplace de templates entre tenants
- Generacion de informes compilatorios multi-sesion (se mantiene flujo actual)

## Dependencias tecnicas

- TipTap editor (ya implementado en living-builder) — se reutiliza como base
- SignalR (ya implementado) — se reutiliza para streaming de sugerencias
- RAG/Embeddings (ya implementado) — se extiende con queries contextuales
- InlineAiService (ya implementado) — se extiende con nuevos tipos de sugerencia
