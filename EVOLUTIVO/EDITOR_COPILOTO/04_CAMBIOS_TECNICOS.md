# 04 — Cambios Tecnicos

## Resumen de impacto

| Area | Archivos nuevos | Archivos modificados | Archivos deprecados |
|------|-----------------|---------------------|---------------------|
| Frontend | ~8 | ~12 | ~6 |
| Backend Services | ~3 | ~5 | ~1 |
| Backend Controllers | ~1 | ~2 | ~1 |
| Base de datos | 1 migracion | — | — |
| Seeds | ~2 | ~1 | — |

## Base de datos

### Migracion: AddSmartTemplatesAndCopilotFields

```sql
-- Templates inteligentes
ALTER TABLE templates ADD COLUMN IF NOT EXISTS is_system_template BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE templates ADD COLUMN IF NOT EXISTS parent_template_id UUID REFERENCES templates(id);
ALTER TABLE templates ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE templates ADD COLUMN IF NOT EXISTS auto_select_rules JSONB NOT NULL DEFAULT '{}';
ALTER TABLE templates ADD COLUMN IF NOT EXISTS example_preview TEXT;

CREATE INDEX idx_templates_system ON templates(is_system_template) WHERE is_system_template = TRUE;
CREATE INDEX idx_templates_parent ON templates(parent_template_id) WHERE parent_template_id IS NOT NULL;

-- Reports: agregar campo para contenido del copiloto (estado de secciones)
ALTER TABLE reports ADD COLUMN IF NOT EXISTS copilot_state JSONB;
-- copilot_state almacena: { sections: [{ key, status, warnings }], lastActiveSection }

-- Sessions: permitir crear sesion sin notas (se escriben en el editor)
-- raw_notes ya es nullable, no requiere cambio
```

### Seed actualizado: seed-templates-v2.sql

Reescribir `scripts/seed-templates.sql` con:
- `is_system_template = TRUE`
- `description` en espanol claro
- `auto_select_rules` con reglas de inferencia
- Secciones con `description` legible por seccion
- `example_preview` con texto de ejemplo

## Backend

### Archivos NUEVOS

#### 1. `ReportAI.Infrastructure/Services/TemplateInferenceService.cs`

Servicio que infiere la template adecuada segun contexto.

```csharp
public interface ITemplateInferenceService
{
    Task<TemplateInferenceResult> InferTemplateAsync(
        Guid patientId,
        Guid professionalId,
        Guid? sessionId,
        CancellationToken ct);
}

public record TemplateInferenceResult(
    TemplateDto Template,
    string Confidence,           // "auto" | "suggest"
    List<TemplateDto>? Alternatives
);
```

Logica:
1. Contar sesiones del paciente con este profesional
2. Verificar si es primera sesion (→ evaluation)
3. Verificar si paciente esta en alta (→ discharge)
4. Contar sesiones desde ultimo informe de progreso (8+ → suggest progress)
5. Obtener especialidad del profesional
6. Buscar templates activas del tenant para esa especialidad
7. Aplicar `auto_select_rules` de cada template
8. Si 1 resultado con alta confianza → `"auto"`
9. Si multiples posibles → `"suggest"` + alternatives

#### 2. `ReportAI.Infrastructure/Services/CopilotService.cs`

Servicio central del copiloto que orquesta las sugerencias.

```csharp
public interface ICopilotService
{
    // Autocompletado contextual por seccion
    Task<CopilotCompletionResult> CompleteAsync(
        CopilotCompletionRequest request, CancellationToken ct);

    // Borrador de una seccion completa
    Task<CopilotDraftResult> DraftSectionAsync(
        CopilotDraftRequest request, CancellationToken ct);

    // Busqueda contextual proactiva (RAG triggers)
    Task<CopilotContextResult> GetContextualSuggestionsAsync(
        CopilotContextRequest request, CancellationToken ct);

    // Validacion inline de una seccion
    Task<CopilotValidationResult> ValidateSectionAsync(
        CopilotValidationRequest request, CancellationToken ct);

    // Pre-llenar seccion de contextualizacion con datos del paciente
    Task<string> AutofillPatientContextAsync(
        Guid reportId, CancellationToken ct);
}
```

Internamente reutiliza:
- `ILlmClient` (ya existe) para llamadas al LLM
- `IContextDataProvider` (ya existe) para obtener datos del paciente/sesion
- `IEmbeddingService` (ya existe) para busquedas RAG
- `IEncryptionService` (ya existe) para desencriptar notas

#### 3. `ReportAI.API/Controllers/CopilotController.cs`

Endpoints del editor copiloto.

```
POST /api/v1/reports/{reportId}/copilot/complete          → Autocompletado contextual
POST /api/v1/reports/{reportId}/copilot/draft-section     → Borrador de seccion
POST /api/v1/reports/{reportId}/copilot/context            → Sugerencias contextuales
POST /api/v1/reports/{reportId}/copilot/validate-section   → Validacion inline
POST /api/v1/reports/{reportId}/copilot/autofill-context   → Pre-llenar contextualizacion
POST /api/v1/reports/infer-template                        → Inferir template
```

Rate limiting: mismos limites que generation actual.

### Archivos MODIFICADOS

#### 1. `ReportAI.Infrastructure/Services/ContextDataProvider.cs`

Modificar `GetContextBundleAsync` para:
- Aceptar parametro opcional `sectionKey` para devolver contexto filtrado por seccion
- Nuevo metodo `GetSectionContextAsync(reportId, sectionKey)` que devuelve solo
  los datos relevantes para una seccion especifica (mas rapido, menos tokens)

#### 2. `ReportAI.Infrastructure/Services/InlineAiService.cs`

Agregar al metodo `AutocompleteAsync`:
- Parametro `sectionKey` opcional para dar contexto de seccion
- Parametro `sectionContext` opcional con datos de paciente/objetivos/instrumentos
- Si se proveen, el prompt incluye este contexto para sugerencias mas relevantes

#### 3. `ReportAI.API/Controllers/LivingBuilderController.cs`

Agregar endpoint para inicializar desde copiloto (sin wizard de 4 pasos):

```
POST /api/v1/reports/copilot/initialize
Body: { patientId, sessionId?, templateId? }
Response: { reportId, templateSections, autofillContent, context }
```

Si `templateId` es null, usa `ITemplateInferenceService` para inferirlo.

#### 4. `ReportAI.Infrastructure/Services/ReportService.cs`

Agregar:
- `UpdateCopilotStateAsync(reportId, copilotState)` — guarda estado de secciones
- `FinalizeFromCopilotAsync(reportId)` — finaliza sin pipeline de 7 pasos

#### 5. `ReportAI.API/Controllers/TemplateController.cs`

Agregar:
- `GET /api/v1/templates/system` — lista templates base del sistema
- `POST /api/v1/templates/{id}/customize` — crear personalizacion de una template base
- `POST /api/v1/templates/{id}/reset` — restaurar template a la base del sistema
- Modificar `GET /api/v1/templates` para incluir `description` y `isSystemTemplate`

### Archivos DEPRECADOS (mantener, no eliminar)

#### 1. `ReportAI.Infrastructure/Services/GenerationPipelineService.cs`

El pipeline de 7 pasos se mantiene como opcion pero deja de ser el flujo principal.
Se puede invocar para "generacion rapida" en casos especificos (ej: informes de progreso
compilatorios que SI requieren generar todo de golpe).

Marcar con comentario: `// LEGACY: Usar CopilotService para flujo principal`

## Frontend

### Archivos NUEVOS

#### 1. `features/copilot-editor/copilot-editor.component.ts`

Componente principal del editor copiloto. Reemplaza la necesidad de:
- `session-input.component.ts` (para notas)
- `report-type-selector.component.ts` (wizard de 4 pasos)
- `living-builder.component.ts` (editor libre)

Layout de 3 paneles:
- Panel izquierdo: navegacion de secciones + herramientas
- Centro: editor TipTap (reutiliza `tiptap-editor.component.ts` existente)
- Panel derecho: sugerencias contextuales

#### 2. `features/copilot-editor/section-navigator/section-navigator.component.ts`

Panel izquierdo con lista de secciones de la template.
- Muestra estado de cada seccion (completada, en progreso, pendiente, etc.)
- Click para scroll a esa seccion en el editor
- Drag para reordenar secciones
- Boton para agregar/eliminar secciones

#### 3. `features/copilot-editor/copilot-context-panel/copilot-context-panel.component.ts`

Panel derecho reescrito con sugerencias proactivas.
- Se actualiza segun la seccion activa (no busqueda generica)
- Muestra datos del paciente colapsables
- Muestra sugerencias RAG especificas de lo que el profesional esta escribiendo
- Permite insertar con click o drag

#### 4. `features/copilot-editor/section-draft-dialog/section-draft-dialog.component.ts`

Dialogo inline que aparece al entrar a una seccion generativa:
- Muestra borrador IA si hay suficiente contexto
- Opciones: "Usar como base" | "Escribir desde cero" | "Regenerar"

#### 5. `features/copilot-editor/inline-validation/inline-validation.component.ts`

Banner sutil de validacion que aparece dentro de las secciones:
- Warnings de datos no encontrados en fuente
- Sugerencias de contenido faltante
- Dismissable y no bloqueante

#### 6. `features/copilot-editor/audio-capture/audio-capture.component.ts`

Grabador de audio integrado en el header del editor.
- Reutiliza logica de `audio-recorder.component.ts`
- Agrega: transcripcion inline, opcion de distribuir en secciones

#### 7. `core/services/copilot.service.ts`

Servicio Angular para comunicacion con el backend del copiloto.

```typescript
@Injectable({ providedIn: 'root' })
export class CopilotService {
  // Template inference
  inferTemplate(patientId: string, sessionId?: string): Observable<TemplateInferenceResult>;

  // Initialize copilot editor
  initializeCopilot(request: CopilotInitRequest): Observable<CopilotInitResult>;

  // AI features
  complete(reportId: string, request: CopilotCompleteRequest): Observable<CopilotCompletionResult>;
  draftSection(reportId: string, request: DraftSectionRequest): Observable<DraftSectionResult>;
  getContextSuggestions(reportId: string, request: ContextRequest): Observable<ContextResult>;
  validateSection(reportId: string, request: ValidateRequest): Observable<ValidationResult>;
  autofillContext(reportId: string): Observable<string>;

  // State management (signals)
  activeSectionKey: WritableSignal<string>;
  sectionStates: WritableSignal<SectionState[]>;
  validationWarnings: WritableSignal<ValidationWarning[]>;
}
```

#### 8. `features/templates/template-gallery/template-gallery.component.ts`

Componente de galeria de templates para onboarding/descubrimiento.
- Cards con icono, nombre, descripcion, cantidad de secciones
- Click para ver ejemplo de informe
- Reemplaza `template-list.component.ts` como vista publica (template-list se mantiene como admin)

### Archivos MODIFICADOS

#### 1. `features/reports/living-builder/tiptap-editor/tiptap-editor.component.ts`

Agregar soporte para:
- Secciones como nodos de TipTap (section headings que no se pueden borrar si son required)
- Evento `sectionFocusChange` cuando el cursor cambia de seccion
- Mejora del ghost text: recibir contexto de seccion para sugerencias mas relevantes

#### 2. `features/reports/living-builder/tiptap-editor/extensions/ghost-text.extension.ts`

Modificar para:
- Reducir debounce de 2.5s a 1.5s
- Aceptar parametro `sectionContext` para pasar al endpoint
- Usar nuevo endpoint `/copilot/complete` en vez de `/ai/complete`

#### 3. `app.routes.ts`

Agregar ruta:
```typescript
{ path: 'copilot/:reportId', component: CopilotEditorComponent }
// Nueva ruta directa desde paciente:
{ path: 'patients/:patientId/new-report', component: CopilotEditorComponent }
```

#### 4. `features/patients/patient-detail/patient-detail.component.ts`

Cambiar boton "Nueva sesion" por "Documentar sesion" que:
- Llama a `copilotService.inferTemplate(patientId)`
- Si `confidence === "auto"` → navega directo a `/copilot/:reportId`
- Si `confidence === "suggest"` → muestra selector simple inline

#### 5. `features/templates/template-form/template-form.component.ts`

Simplificar para el flujo de admin:
- Ocultar campo "Key" (generarlo automaticamente desde el titulo)
- Ocultar "Prompt hint" (moverlo a configuracion avanzada)
- Ocultar checkboxes de "IA" y "Requiere confirmacion" (configuracion interna)
- Agregar campo "Descripcion"
- Agregar toggle "Obligatoria / Opcional" simplificado

#### 6. `features/templates/template-list/template-list.component.ts`

Agregar:
- Distincion visual entre templates del sistema y custom
- Boton "Personalizar" para templates del sistema
- Boton "Restaurar" para templates personalizadas
- Descripcion visible de cada template

#### 7. `shared/components/main-layout/main-layout.component.ts`

Agregar enlace a "Tipos de informe" (galeria de templates) en el sidebar.
Opcional: mover "Plantillas" bajo "Administracion" (solo visible para admin).

### Archivos DEPRECADOS (no eliminar, marcar como legacy)

| Archivo | Razon | Alternativa |
|---------|-------|-------------|
| `features/sessions/session-input/session-input.component.ts` | Notas se escriben en editor copiloto | `copilot-editor.component.ts` |
| `features/reports/report-builder/report-type-selector/` | Wizard de 4 pasos reemplazado | Auto-inferencia + selector simple |
| `features/reports/report-builder/report-builder.component.ts` | Builder interactivo reemplazado | `copilot-editor.component.ts` |
| `features/reports/report-builder/section-editor/` | Editor de seccion individual | Editor copiloto unificado |
| `features/reports/generation-progress/` | Pantalla de progreso 7 pasos | No necesaria (no hay pipeline batch) |
| `core/services/generation.service.ts` | Servicio de generacion batch | `copilot.service.ts` |

Estos archivos se mantienen porque:
1. Informes ya creados con el flujo anterior siguen siendo editables
2. El pipeline batch puede ser util para informes compilatorios
3. Migracion gradual (ambos flujos coexisten temporalmente)

## Estructura de archivos final

```
src/ReportAI.Web/src/app/
├── features/
│   ├── copilot-editor/                          ← NUEVO
│   │   ├── copilot-editor.component.ts          ← Componente principal
│   │   ├── section-navigator/
│   │   │   └── section-navigator.component.ts
│   │   ├── copilot-context-panel/
│   │   │   └── copilot-context-panel.component.ts
│   │   ├── section-draft-dialog/
│   │   │   └── section-draft-dialog.component.ts
│   │   ├── inline-validation/
│   │   │   └── inline-validation.component.ts
│   │   └── audio-capture/
│   │       └── audio-capture.component.ts
│   ├── templates/
│   │   ├── template-gallery/                    ← NUEVO
│   │   │   └── template-gallery.component.ts
│   │   ├── template-list/                       ← MODIFICADO (admin view)
│   │   ├── template-detail/                     ← MODIFICADO
│   │   └── template-form/                       ← MODIFICADO (simplificado)
│   ├── reports/
│   │   └── living-builder/
│   │       └── tiptap-editor/                   ← MODIFICADO (extensiones)
│   └── sessions/
│       └── session-input/                       ← DEPRECADO (mantener)
├── core/
│   └── services/
│       ├── copilot.service.ts                   ← NUEVO
│       └── generation.service.ts                ← DEPRECADO (mantener)
```

```
src/ReportAI.Infrastructure/Services/
├── TemplateInferenceService.cs                  ← NUEVO
├── CopilotService.cs                            ← NUEVO
├── ContextDataProvider.cs                       ← MODIFICADO
├── InlineAiService.cs                           ← MODIFICADO
├── ReportService.cs                             ← MODIFICADO
└── GenerationPipelineService.cs                 ← DEPRECADO (mantener)

src/ReportAI.API/Controllers/
├── CopilotController.cs                         ← NUEVO
├── LivingBuilderController.cs                   ← MODIFICADO
├── TemplateController.cs                        ← MODIFICADO
└── GenerationController.cs                      ← DEPRECADO (mantener)
```
