# 06 — Estrategia de Migracion

## Principio: coexistencia, no reemplazo inmediato

Los flujos actuales (pipeline 7 pasos, builder interactivo, living builder) siguen
funcionando para informes ya creados. El editor copiloto es el flujo por defecto
para informes NUEVOS.

## Migracion de datos

### Templates existentes

Las templates actuales en la BD se mantienen intactas. La migracion agrega columnas
con valores por defecto:

```
is_system_template = FALSE   (templates existentes son custom del tenant)
parent_template_id = NULL     (no tienen padre)
description = NULL            (se puede llenar manualmente despues)
auto_select_rules = '{}'      (sin reglas, se seleccionan manualmente)
```

Las templates base del SISTEMA se insertan como registros nuevos via seed.
Si el tenant ya tiene una template con el mismo `report_type` y `specialty_tags`,
la template base se inserta pero no reemplaza la existente — ambas coexisten.

### Informes existentes

Los informes ya creados mantienen su `builder_mode` original:
- `builder_mode = "interactive"` → se abren en el builder interactivo
- `builder_mode = "document"` → se abren en el living builder
- `builder_mode = NULL` → se abren en la vista de preview

Los informes nuevos creados desde el editor copiloto tendran:
- `builder_mode = "copilot"`

El routing decide que componente abrir segun `builder_mode`.

### Sesiones existentes

Las sesiones existentes tienen `raw_notes` con notas que se escribieron en `session-input`.
Estas sesiones siguen funcionando normalmente. Si un profesional quiere crear un informe
a partir de una sesion existente, el editor copiloto carga las notas de la sesion
y las distribuye en las secciones correspondientes.

## Plan de deprecacion

### Fase inmediata (al lanzar editor copiloto)

| Componente | Accion | Riesgo |
|-----------|--------|--------|
| session-input (para crear informe) | Nuevo flujo va directo al copiloto | Bajo: session-input sigue para editar sesiones |
| report-type-selector (wizard 4 pasos) | No se usa para informes nuevos | Bajo: informes legacy lo usan |
| generation-progress (barras de progreso) | No se usa para informes nuevos | Bajo: informes en generacion legacy lo usan |

### Fase posterior (1-2 meses despues, cuando se valide que el copiloto funciona)

| Componente | Accion | Condicion |
|-----------|--------|-----------|
| report-builder (interactive) | Marcar como "modo clasico" en UI | Solo si 90%+ de informes nuevos usan copiloto |
| living-builder | Fusionar features utiles al copiloto | Solo si no hay usuarios activos del living builder |
| generation.service.ts | Eliminar si no hay uso | Solo si pipeline batch no se usa para compilatorios |

### Nunca eliminar

| Componente | Razon |
|-----------|-------|
| GenerationPipelineService | Util para informes compilatorios multi-sesion |
| TiptapToDocxConverter | Usado por el copiloto para export |
| InlineAiService | Acciones inline se reutilizan en el copiloto |
| ContextDataProvider | Fuente de datos para el copiloto |
| EmbeddingService | RAG para sugerencias del copiloto |

## Routing y coexistencia

### Rutas nuevas

```typescript
// Editor copiloto (flujo nuevo)
{ path: 'copilot/:reportId', component: CopilotEditorComponent }
{ path: 'patients/:patientId/new-report', component: CopilotEditorComponent }
```

### Rutas existentes (se mantienen)

```typescript
// Living builder (legacy, para informes existentes)
{ path: 'reports/living/:reportId', component: LivingBuilderComponent }

// Interactive builder (legacy, para informes existentes)
{ path: 'reports/builder/:reportId', component: ReportBuilderComponent }

// Preview (para informes finalizados)
{ path: 'reports/:reportId', component: ReportPreviewComponent }
```

### Logica de apertura de informe

```typescript
openReport(report: ReportDto): void {
  switch (report.builderMode) {
    case 'copilot':
      this.router.navigate(['/copilot', report.id]);
      break;
    case 'document':
      this.router.navigate(['/reports/living', report.id]);
      break;
    case 'interactive':
      this.router.navigate(['/reports/builder', report.id]);
      break;
    default:
      this.router.navigate(['/reports', report.id]);
      break;
  }
}
```

## Feature flags (opcional pero recomendado)

Para lanzar gradualmente sin riesgo:

```json
// appsettings.json
"FeatureFlags": {
  "CopilotEditor": true,        // Habilitar editor copiloto
  "CopilotAsDefault": true,     // Usar copiloto como flujo por defecto
  "SmartTemplateInference": true, // Auto-seleccion de templates
  "CopilotDraftSections": true,  // Borradores IA proactivos
  "CopilotValidation": true      // Validacion inline
}
```

Esto permite:
- Habilitar/deshabilitar features por tenant
- Rollback rapido si algo falla
- A/B testing entre flujo viejo y nuevo

## Rollback plan

Si el editor copiloto tiene problemas criticos:

1. Cambiar `CopilotAsDefault` a `false` → profesionales vuelven al flujo anterior
2. Los informes creados con copiloto siguen accesibles (builder_mode = "copilot")
3. No se pierden datos: el autosave del copiloto usa el mismo modelo de datos

## Metricas para validar la migracion

Antes de deprecar flujos legacy, medir:

| Metrica | Umbral para deprecar |
|---------|---------------------|
| % de informes nuevos creados con copiloto | >90% |
| Tiempo promedio de documentacion (copiloto vs legacy) | Copiloto < legacy |
| Tasa de informes finalizados (no abandonados) | Copiloto >= legacy |
| Errores/bugs reportados del copiloto | Estable por 2+ semanas |
| Satisfaccion del profesional (encuesta simple) | >7/10 |
