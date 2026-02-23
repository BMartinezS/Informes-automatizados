# 05 — Plan de Implementacion por Fases

## Vista general

```
Fase 1: Templates inteligentes          ██████░░░░░░░░░░░░░░  ~3-4 dias
Fase 2: Editor copiloto (estructura)    ░░░░░░██████░░░░░░░░  ~4-5 dias
Fase 3: IA copiloto (sugerencias)       ░░░░░░░░░░░░████░░░░  ~3-4 dias
Fase 4: Integracion y polish            ░░░░░░░░░░░░░░░░████  ~2-3 dias
                                                          Total: ~12-16 dias
```

Cada fase produce un incremento funcional que se puede probar.

---

## Fase 1: Templates Inteligentes

**Objetivo:** Que las templates se auto-seleccionen y sean comprensibles para el usuario.

### 1.1 Migracion de BD y modelo de datos

**Archivos:**
- `ReportAI.Infrastructure/Data/Configurations/TemplateConfiguration.cs` — agregar nuevas columnas
- Nueva migracion EF Core: `AddSmartTemplateFields`
- `ReportAI.Core/Entities/Template.cs` — agregar propiedades

**Cambios:**
```
templates:
  + is_system_template (bool, default false)
  + parent_template_id (uuid?, FK templates)
  + description (text?)
  + auto_select_rules (jsonb, default {})
  + example_preview (text?)
```

**Criterio de aceptacion:**
- Migracion corre sin errores
- Templates existentes no se afectan (is_system_template = false por defecto)

### 1.2 Seed de templates base actualizadas

**Archivos:**
- `scripts/seed-templates-v2.sql` — NUEVO, reemplaza `seed-templates.sql`

**Contenido:**
- 4 templates base para TO (sesion, evaluacion, progreso, alta)
- Cada una con: description, auto_select_rules, example_preview
- Secciones con descripcion legible
- `is_system_template = TRUE`

**Criterio de aceptacion:**
- Seed corre sin errores sobre BD con migracion aplicada
- Templates base tienen toda la metadata necesaria

### 1.3 Servicio de inferencia de template

**Archivos:**
- `ReportAI.Core/Interfaces/ITemplateInferenceService.cs` — NUEVO
- `ReportAI.Infrastructure/Services/TemplateInferenceService.cs` — NUEVO
- `ReportAI.API/Controllers/TemplateController.cs` — agregar endpoint
- Registrar en DI (`Program.cs`)

**Endpoint:**
```
POST /api/v1/reports/infer-template
Body: { patientId, professionalId, sessionId? }
Response: { template, confidence, alternatives? }
```

**Criterio de aceptacion:**
- Primera sesion de paciente → devuelve template de evaluacion con confidence "auto"
- Sesion regular → devuelve template de sesion con confidence "auto"
- Paciente en alta → devuelve template de alta con confidence "auto"
- 8+ sesiones sin progreso → devuelve template de sesion + sugiere progreso

### 1.4 UI simplificada de templates (admin)

**Archivos:**
- `template-list.component.ts` — MODIFICADO: agregar descripcion, badges sistema/custom
- `template-form.component.ts` — MODIFICADO: simplificar (ocultar campos tecnicos)
- `template-detail.component.ts` — MODIFICADO: mostrar descripcion
- `TemplateController.cs` — agregar endpoints customize/reset

**Criterio de aceptacion:**
- Admin ve templates base con badge "Sistema" (no puede eliminar)
- Admin puede "Personalizar" una template base (crea copia con parent_template_id)
- Admin puede "Restaurar" una template personalizada a la base
- Formulario de secciones no muestra keys ni prompt hints
- Cada seccion tiene solo: titulo, descripcion, obligatoria (si/no), orden

### 1.5 Galeria de templates (discoverability)

**Archivos:**
- `features/templates/template-gallery/template-gallery.component.ts` — NUEVO
- `features/templates/templates.routes.ts` — agregar ruta
- `shared/components/main-layout/main-layout.component.ts` — agregar enlace

**Criterio de aceptacion:**
- Profesional puede acceder a "Tipos de informe" desde el sidebar
- Ve cards con icono, nombre, descripcion, cantidad de secciones
- Click en "Ver ejemplo" muestra preview del informe de muestra
- Es informativo, no requiere accion

---

## Fase 2: Editor Copiloto (Estructura)

**Objetivo:** Construir el editor unificado que fusiona notas + informe con secciones como guia.

### 2.1 Componente principal del editor copiloto

**Archivos:**
- `features/copilot-editor/copilot-editor.component.ts` — NUEVO
- `core/services/copilot.service.ts` — NUEVO (inicialmente solo init + state management)
- `app.routes.ts` — agregar rutas

**Funcionalidad:**
- Layout de 3 paneles (seccion nav | editor | contexto)
- Carga template y pre-configura secciones en el editor
- Reutiliza `tiptap-editor.component.ts` como componente hijo
- Header con datos del paciente, sesion, botones de guardar/finalizar
- Autosave (reutilizar logica de living-builder-service)

**Criterio de aceptacion:**
- Navegar a `/copilot/:reportId` muestra editor con secciones
- Secciones de la template aparecen como headings en el editor
- Se puede escribir dentro de cada seccion
- Autosave funciona

### 2.2 Extension TipTap para secciones

**Archivos:**
- `tiptap-editor/extensions/template-section.extension.ts` — NUEVO
- `tiptap-editor/tiptap-editor.component.ts` — registrar nueva extension

**Funcionalidad:**
- Nodo custom `templateSection` con atributos: key, title, required, status
- Renderiza como heading con badge de estado
- Secciones required no se pueden eliminar (solo su contenido)
- Secciones opcionales se pueden eliminar
- Se pueden reordenar con drag

**Criterio de aceptacion:**
- Secciones aparecen como headings visuales distinguibles
- No se puede borrar una seccion obligatoria
- Si se puede borrar una seccion opcional
- El contenido dentro de cada seccion es libre (parrafos, tablas, etc.)

### 2.3 Panel de navegacion de secciones

**Archivos:**
- `copilot-editor/section-navigator/section-navigator.component.ts` — NUEVO

**Funcionalidad:**
- Lista de secciones con estado (pendiente, en progreso, completa, etc.)
- Click → scroll al editor a esa seccion
- Indicador visual de seccion activa (donde esta el cursor)
- Boton "+ Agregar seccion" al final

**Criterio de aceptacion:**
- Muestra todas las secciones de la template con estado
- Click scrollea correctamente
- La seccion activa se resalta automaticamente al escribir

### 2.4 Flujo de entrada desde paciente

**Archivos:**
- `features/patients/patient-detail/patient-detail.component.ts` — MODIFICADO
- `core/services/copilot.service.ts` — agregar metodo initialize
- `ReportAI.API/Controllers/CopilotController.cs` — NUEVO (endpoint init)
- `ReportAI.Infrastructure/Services/CopilotService.cs` — NUEVO (logica init)

**Funcionalidad:**
- Boton "Documentar sesion" en vista de paciente
- Llama a infer-template
- Si auto → crea sesion + report → navega a copilot editor
- Si suggest → muestra selector simple inline → luego navega

**Criterio de aceptacion:**
- Un click desde vista de paciente abre el editor copiloto
- Se crea sesion y report automaticamente
- La template correcta se aplica
- Datos del paciente se cargan en el editor

### 2.5 Auto-llenado de seccion de contextualizacion

**Archivos:**
- `ReportAI.Infrastructure/Services/CopilotService.cs` — metodo AutofillPatientContextAsync

**Funcionalidad:**
- Al abrir el editor, la seccion "Contextualizacion" se pre-llena con datos del paciente
- Texto generado sin LLM: template string con datos facticos de la BD
- Es editable como texto normal
- Banner sutil: "Completado automaticamente con datos del paciente"

**Criterio de aceptacion:**
- Al abrir el editor, la primera seccion tiene contenido pre-llenado
- El contenido es correcto (nombre, edad, diagnostico, numero de sesion, fecha)
- El profesional puede editar el texto libremente

### 2.6 Grabacion de audio integrada

**Archivos:**
- `copilot-editor/audio-capture/audio-capture.component.ts` — NUEVO

**Funcionalidad:**
- Boton de grabar en el header del editor
- Reutiliza logica de `AudioRecorderComponent` y `AudioService`
- Al parar: transcripcion se inserta como bloque de notas en el editor
- Opcion: "Distribuir en secciones" (futuro, fase 3)

**Criterio de aceptacion:**
- Se puede grabar audio desde el editor
- La transcripcion aparece en el editor como texto editable
- El audio se guarda asociado a la sesion

### 2.7 Finalizacion y export

**Archivos:**
- `ReportAI.Infrastructure/Services/ReportService.cs` — agregar FinalizeFromCopilotAsync
- `copilot-editor.component.ts` — boton Finalizar

**Funcionalidad:**
- Validacion local de secciones obligatorias
- Generacion de DOCX (reutilizar DocumentGenerationStep o TiptapToDocxConverter)
- Descarga directa o guardado en storage

**Criterio de aceptacion:**
- Click en "Finalizar" valida secciones y genera DOCX
- El DOCX tiene formato correcto con secciones como headings
- Si faltan secciones obligatorias, muestra warning

---

## Fase 3: IA Copiloto (Sugerencias)

**Objetivo:** Implementar las sugerencias inteligentes que acompanan al profesional mientras escribe.

### 3.1 Autocompletado contextual mejorado

**Archivos:**
- `ReportAI.Infrastructure/Services/CopilotService.cs` — metodo CompleteAsync
- `ReportAI.API/Controllers/CopilotController.cs` — endpoint /copilot/complete
- `ghost-text.extension.ts` — MODIFICADO: usar nuevo endpoint, reducir debounce
- `core/services/copilot.service.ts` — metodo complete()

**Funcionalidad:**
- Ghost text que toma en cuenta la seccion activa, datos del paciente, y RAG
- Debounce reducido a 1.5s
- Prompt incluye: seccion actual + objetivos + instrumentos + historial

**Criterio de aceptacion:**
- Al escribir en "Objetivos trabajados" y mencionar un objetivo activo, la
  sugerencia hace referencia a datos historicos de ese objetivo
- Al escribir en "Observaciones clinicas", la sugerencia usa terminologia clinica
- La sugerencia se acepta con Tab, se descarta al seguir escribiendo

### 3.2 Borrador de seccion

**Archivos:**
- `ReportAI.Infrastructure/Services/CopilotService.cs` — metodo DraftSectionAsync
- `ReportAI.API/Controllers/CopilotController.cs` — endpoint /copilot/draft-section
- `copilot-editor/section-draft-dialog/section-draft-dialog.component.ts` — NUEVO

**Funcionalidad:**
- Al entrar a ciertas secciones (interpretacion clinica, indicaciones), si hay
  suficiente contexto de las secciones anteriores, se ofrece un borrador
- Dialogo inline: "Usar como base" | "Escribir desde cero" | "Regenerar"
- El borrador se genera con el LLM usando el contexto de secciones ya escritas

**Criterio de aceptacion:**
- Al navegar a "Interpretacion clinica" (despues de escribir objetivos y observaciones),
  aparece borrador IA
- "Usar como base" convierte el borrador en texto editable
- "Escribir desde cero" limpia y deja la seccion vacia
- "Regenerar" produce un borrador diferente

### 3.3 Panel contextual proactivo

**Archivos:**
- `copilot-editor/copilot-context-panel/copilot-context-panel.component.ts` — NUEVO
- `ReportAI.Infrastructure/Services/CopilotService.cs` — metodo GetContextualSuggestionsAsync
- `ReportAI.API/Controllers/CopilotController.cs` — endpoint /copilot/context

**Funcionalidad:**
- Panel derecho que cambia segun la seccion activa
- Muestra datos del paciente (siempre visible, colapsable)
- Muestra sugerencias RAG relevantes a lo que se esta escribiendo
- Click o drag para insertar

**Criterio de aceptacion:**
- Al escribir "coordinacion bimanual" en observaciones, el panel muestra puntajes
  anteriores relacionados con coordinacion
- Al estar en "Objetivos trabajados", el panel muestra los objetivos activos del plan
- Se puede insertar contenido del panel al editor con click

### 3.4 Validacion inline continua

**Archivos:**
- `ReportAI.Infrastructure/Services/CopilotService.cs` — metodo ValidateSectionAsync
- `ReportAI.API/Controllers/CopilotController.cs` — endpoint /copilot/validate-section
- `copilot-editor/inline-validation/inline-validation.component.ts` — NUEVO

**Funcionalidad:**
- Al salir de una seccion (cambio de foco), se valida la seccion que se acaba de dejar
- Warnings sutiles: datos no en fuente, secciones vacias, inconsistencias
- No bloquea, solo informa
- Boton "Ignorar" para descartar warning

**Criterio de aceptacion:**
- Si el profesional escribe algo que no esta en las notas fuente, aparece warning
- Si una seccion obligatoria esta vacia, aparece sugerencia
- Los warnings no impiden seguir trabajando

---

## Fase 4: Integracion y Polish

**Objetivo:** Conectar todo, deprecar flujos viejos, mejorar UX.

### 4.1 Transicion de flujos

**Archivos:**
- `features/patients/patient-detail/patient-detail.component.ts` — cambiar boton principal
- `features/dashboard/dashboard.component.ts` — enlaces al editor copiloto
- `app.routes.ts` — reorganizar rutas

**Funcionalidad:**
- "Documentar sesion" es el flujo principal (copiloto)
- Los flujos legacy siguen accesibles pero no son el default
- Informes creados con el flujo anterior se abren en su builder correspondiente

**Criterio de aceptacion:**
- Nuevos informes se crean con el editor copiloto por defecto
- Informes legacy se abren en su builder original
- No hay funcionalidad rota

### 4.2 Responsive y tablet

**Archivos:**
- `copilot-editor.component.ts` — responsive breakpoints
- Componentes hijos — responsive adaptations

**Funcionalidad:**
- En tablet: paneles laterales como bottom sheets
- Editor a ancho completo
- Botones de toggle para paneles
- Touch-friendly (botones mas grandes, drag adaptado)

**Criterio de aceptacion:**
- Funciona en iPad/tablet Android en orientacion portrait
- Paneles laterales accesibles pero no ocupan espacio permanente
- Escribir y navegar es comodo en touch

### 4.3 Tests

**Archivos:**
- `tests/ReportAI.UnitTests/Services/TemplateInferenceServiceTests.cs` — NUEVO
- `tests/ReportAI.UnitTests/Services/CopilotServiceTests.cs` — NUEVO
- Tests de componentes Angular para copilot-editor

**Cobertura minima:**
- Inferencia de template: todos los casos (primera sesion, regular, alta, progreso)
- Autocompletado: verifica que el contexto de seccion se pasa correctamente
- Autofill: verifica contenido generado con datos del paciente
- Validacion: verifica deteccion de datos no en fuente

### 4.4 Documentacion

**Archivos:**
- `docs/PIPELINE.md` — agregar nota sobre deprecacion del pipeline batch como flujo principal
- `docs/UI_FLOWS.md` — actualizar con nuevo flujo del editor copiloto
- `CLAUDE.md` — actualizar seccion de estructura y comandos

---

## Dependencias entre fases

```
Fase 1.1 (BD) ──────────┐
Fase 1.2 (Seed) ────────┤
                         ├── Fase 1.3 (Inferencia) ──┐
                         │                             │
Fase 1.4 (Admin UI) ────┘                             │
Fase 1.5 (Galeria) ──── independiente                 │
                                                       │
Fase 2.1 (Editor base) ────────────────────────────────┤
Fase 2.2 (Extension TipTap) ──┐                        │
Fase 2.3 (Section nav) ───────┤                        │
                               ├── Fase 2.4 (Flujo) ───┤
                               │                        │
Fase 2.5 (Autofill) ──────────┘                        │
Fase 2.6 (Audio) ──── independiente                    │
Fase 2.7 (Export) ──── independiente                   │
                                                       │
Fase 3.1 (Autocomplete) ──────────────────────────────┤
Fase 3.2 (Draft) ─────────────────────────────────────┤
Fase 3.3 (Context panel) ─────────────────────────────┤
Fase 3.4 (Validacion) ────────────────────────────────┘
                                                       │
Fase 4.1 (Transicion) ────────────────────────────────┤
Fase 4.2 (Responsive) ────────────────────────────────┤
Fase 4.3 (Tests) ─────────────────────────────────────┤
Fase 4.4 (Docs) ──────────────────────────────────────┘
```

## Criterio de "terminado" por fase

| Fase | Se puede probar que... |
|------|----------------------|
| 1 | Templates tienen descripcion, se infieren automaticamente, admin puede personalizar sin ver keys |
| 2 | Profesional abre editor desde paciente con 1 click, escribe en secciones, guarda, exporta DOCX |
| 3 | IA sugiere contenido mientras escribe, panel derecho muestra datos relevantes, validacion en vivo |
| 4 | Flujo completo end-to-end funciona en desktop y tablet, tests pasan, docs actualizados |
