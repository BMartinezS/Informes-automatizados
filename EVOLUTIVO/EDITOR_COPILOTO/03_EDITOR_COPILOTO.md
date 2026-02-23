# 03 — Editor Copiloto

## Concepto central

El editor copiloto **fusiona** la captura de notas de sesion y la creacion del informe en una sola pantalla. El profesional escribe, la IA acompana.

## Layout

```
┌─ Header ─────────────────────────────────────────────────────────────────┐
│ ← J.P. — Sesion #13    [Audio 🎙]  [Guardar]  [Finalizar ▼]            │
│   01/09/2025 · TO · Dra. Maria Gonzalez                  Guardado ✓     │
├──────────────┬───────────────────────────────────────┬───────────────────┤
│  Herramientas│          Editor principal              │  Panel contextual │
│   (colapsable│                                        │   (colapsable)    │
│    en mobile)│                                        │                   │
│              │  ┌─ Contextualizacion ──────────────┐  │  ┌─ Paciente ──┐ │
│  Secciones   │  │ J.P., 10 anos, TEA.             │  │  │ J.P.        │ │
│  de la       │  │ Sesion #13 de terapia            │  │  │ 10a · TEA   │ │
│  template:   │  │ ocupacional.                     │  │  │ Sesion #13  │ │
│              │  │ [autocompletado - editable]       │  │  └─────────────┘ │
│  ✓ Contexto  │  └─────────────────────────────────┘  │                   │
│  ● Objetivos │                                        │  ┌─ Sugerencias ┐ │
│  ○ Observac. │  ┌─ Objetivos trabajados ───────────┐  │  │              │ │
│  ○ Interpret.│  │ Se trabajo seguimiento de        │  │  │ "En sesion   │ │
│  ○ Indicac.  │  │ instrucciones de 2 pasos.|       │  │  │  #12 se      │ │
│              │  │                                   │  │  │  logro 1     │ │
│  ───────     │  │ ░░ mostrando mejoria respecto a  │  │  │  paso con    │ │
│              │  │ ░░ sesion #12 donde requirio     │  │  │  apoyo"      │ │
│  Insertar:   │  │ ░░ apoyo constante para 1 paso   │  │  │              │ │
│  📊 Tabla    │  │         [Tab para aceptar]        │  │  │ [Insertar]  │ │
│  📎 Adjunto  │  └─────────────────────────────────┘  │  └──────────────┘ │
│  🔗 Ref.     │                                        │                   │
│              │  ┌─ Observaciones clinicas ──────────┐  │  ┌─ ACIS #12 ──┐ │
│              │  │ |                                  │  │  │ Fisico: 3.0 │ │
│              │  │ (cursor aqui)                      │  │  │ Social: 2.5 │ │
│              │  │                                    │  │  │ Total: 68   │ │
│              │  └─────────────────────────────────┘  │  │ [Insertar    │ │
│              │                                        │  │  tabla]      │ │
│              │  ┌─ + Agregar seccion ──────────────┐  │  └──────────────┘ │
│              │  └─────────────────────────────────┘  │                   │
└──────────────┴───────────────────────────────────────┴───────────────────┘
```

### Diferencias con el Living Builder actual

| Aspecto | Living Builder actual | Editor Copiloto |
|---------|----------------------|-----------------|
| Inicio | Editor vacio, sin estructura | Secciones de template pre-cargadas como guia |
| Notas de sesion | Se escriben ANTES en otra pantalla | Se escriben AQUI, son el informe |
| Panel izquierdo | Bloques genericos para arrastrar | Navegacion de secciones + herramientas contextuales |
| Panel derecho | Busqueda RAG generica + datos estaticos | Sugerencias proactivas que cambian segun la seccion activa |
| Ghost text | Autocomplete generico tras 2.5s inactividad | Sugerencias contextuales basadas en seccion, paciente e historial |
| Secciones | No existen, es flujo libre | Guias visuales de la template, reordenables, eliminables |
| Datos del paciente | Bloque que hay que insertar manualmente | Pre-completado automaticamente en seccion de contextualizacion |
| Audio | Se graba en session-input (otra pantalla) | Se graba desde el header del editor, transcripcion se inserta inline |

## Flujo del profesional paso a paso

### 1. Acceso al editor

```
Desde vista del paciente:
  [Documentar sesion] → Editor copiloto se abre

El sistema:
  1. Crea sesion (si no existe)
  2. Infiere template (auto-select)
  3. Carga contexto del paciente (RAG)
  4. Abre editor con secciones pre-cargadas
```

Tiempo: <2 segundos desde click hasta editor listo.

### 2. Seccion de contextualizacion (auto-completada)

El sistema pre-llena con datos facticos del paciente:

```
┌─ Contextualizacion del paciente ───────────────────────────┐
│ J.P., 10 anos de edad, diagnostico de Trastorno del       │
│ Espectro Autista (TEA). Sesion #13 de terapia              │
│ ocupacional, realizada el 01 de septiembre de 2025.        │
│                                                             │
│ ℹ Esta seccion fue completada automaticamente con datos     │
│   del paciente. Puedes editarla libremente.                 │
└─────────────────────────────────────────────────────────────┘
```

- Es texto editable (no un bloque rigido)
- El profesional puede modificar, agregar contexto clinico
- Si cambia datos que contradicen la BD, warning sutil

### 3. El profesional empieza a escribir en "Objetivos trabajados"

```
Profesional escribe: "se trabajo seguimiento de instrucciones"

El sistema detecta:
  - "seguimiento de instrucciones" → match con objetivo activo del plan
  - El objetivo tiene datos: nivel "parcialmente logrado" en sesion #12

El sistema propone (ghost text):
  "de 2 pasos, mostrando mejoria respecto a la sesion #12 donde
   se requirio apoyo constante para completar 1 paso."

El panel derecho muestra:
  ┌─ Referencia ──────────────────────┐
  │ Sesion #12 (15/08/2025):          │
  │ "Se trabajo seguimiento de        │
  │  instrucciones de 1 paso con      │
  │  apoyo fisico y verbal constante" │
  │                                    │
  │ [Insertar como cita]              │
  └────────────────────────────────────┘
```

El profesional puede:
- **Tab** → aceptar la sugerencia
- **Seguir escribiendo** → la sugerencia desaparece y se recalcula
- **Click en "Insertar como cita"** → inserta referencia de la sesion anterior

### 4. Seccion con instrumentos

Cuando el profesional llega a "Resultados de evaluacion":

```
┌─ Resultados de evaluacion ─────────────────────────────────┐
│                                                             │
│ Se aplicaron instrumentos en esta sesion?                   │
│ [Si, cargar instrumentos]  [No, saltar seccion]             │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

Si dice "Si":
- Se abre inline el formulario de carga de instrumentos (como instrument-input actual)
- Al completar los puntajes, se genera automaticamente la tabla
- El panel derecho muestra puntajes anteriores del mismo instrumento para comparar

### 5. Interpretacion clinica (IA como borrador)

Esta seccion SI genera un borrador proactivamente, pero con transparencia:

```
┌─ Interpretacion clinica ───────────────────────────────────┐
│                                                             │
│ ┌─ Borrador IA ─ basado en tus notas ────────────────────┐ │
│ │ Los resultados de la sesion evidencian avances en el    │ │
│ │ seguimiento de instrucciones de 2 pasos, area que en   │ │
│ │ sesiones previas [INFERIDO] presentaba mayores          │ │
│ │ dificultades. Se observa una tendencia positiva en...   │ │
│ │                                                         │ │
│ │ [Usar como base]  [Escribir desde cero]  [Regenerar]   │ │
│ └─────────────────────────────────────────────────────────┘ │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

- "Usar como base" → el borrador se convierte en texto editable
- "Escribir desde cero" → seccion vacia, profesional escribe, IA sugiere inline
- "Regenerar" → nuevo borrador con otro enfoque
- Las marcas [INFERIDO] aparecen con highlight amarillo

### 6. Validacion continua (no al final)

En vez del paso 7 del pipeline (validacion batch al final), la validacion es continua:

```
Mientras el profesional escribe, el sistema detecta:

⚠ Warning inline (sutil, no bloqueante):
  "Mencionas 'mejoria en coordinacion bimanual' pero no hay
   datos de coordinacion en las notas ni instrumentos de esta sesion"
  [Agregar observacion]  [Ignorar]

⚠ Seccion vacia:
  "Indicaciones esta vacia. Quieres que la IA sugiera
   indicaciones basadas en los objetivos trabajados?"
  [Sugerir indicaciones]  [Dejar vacia]
```

No hay paso de validacion separado. Los warnings aparecen como banners sutiles
dentro de cada seccion, cuando el profesional interactua con ella.

## Tipos de asistencia IA en el editor

### 1. Autocompletado contextual (Ghost Text mejorado)

**Trigger:** Pausa de 1.5s mientras escribe (no 2.5s como ahora)
**Diferencia con el actual:** No es autocompletar generico, es contextual a:
- La seccion en la que esta escribiendo
- Los datos del paciente
- El historial RAG
- Lo que ya escribio en secciones anteriores

**Endpoint:** `POST /api/v1/reports/{reportId}/ai/copilot-complete`
```json
{
  "textBeforeCursor": "Se trabajo seguimiento de instrucciones",
  "sectionKey": "objetivos_trabajados",
  "sectionContext": {
    "activeObjectives": [...],
    "previousSessions": [...],
    "instruments": [...]
  }
}
```

### 2. Sugerencia de seccion completa (Draft)

**Trigger:** Cuando el profesional entra a una seccion que tiene suficiente contexto
**Diferencia con el actual:** No genera el informe completo, genera UNA seccion
**El profesional elige:** "Usar como base" | "Escribir desde cero" | "Regenerar"

**Endpoint:** `POST /api/v1/reports/{reportId}/ai/copilot-draft-section`
```json
{
  "sectionKey": "interpretacion_clinica",
  "previousSections": { "objetivos_trabajados": "...", "observaciones": "..." },
  "contextBundle": { ... }
}
```

### 3. RAG contextual proactivo

**Trigger:** Cuando el profesional escribe algo que tiene datos historicos relevantes
**Ejemplo:** Escribe "coordinacion bimanual" → panel derecho muestra puntajes anteriores
**Diferencia con el actual:** No requiere busqueda manual, aparece automaticamente

**Endpoint:** `POST /api/v1/reports/{reportId}/ai/copilot-context`
```json
{
  "currentText": "coordinacion bimanual",
  "sectionKey": "observaciones_clinicas",
  "patientId": "..."
}
// Response: relevantes resultados de RAG para mostrar en panel
```

### 4. Acciones inline (conservar las actuales)

Se mantienen las acciones existentes del AI toolbar:
- **Expandir:** Agrega detalle clinico
- **Resumir:** Condensa texto
- **Reformular:** Reescribe diferente
- **Clinificar:** Ajusta a registro formal clinico

### 5. Validacion inline

**Trigger:** Continuo, se ejecuta cuando el profesional cambia de seccion
**Scope:** Solo valida la seccion que acaba de dejar
**No bloquea:** Son advertencias sutiles, no errores

**Endpoint:** `POST /api/v1/reports/{reportId}/ai/copilot-validate`
```json
{
  "sectionKey": "observaciones_clinicas",
  "sectionContent": "...",
  "sourceNotes": "...",
  "instruments": [...]
}
```

## Grabacion de audio integrada

### Hoy
El audio se graba en session-input (otra pantalla), se transcribe, y las notas
se pegan en el textarea como texto crudo.

### Propuesta
El audio se graba DESDE el editor copiloto:

```
┌─ Header ─────────────────────────────────────────────┐
│ ← J.P. — Sesion #13   [🎙 Grabar audio]  [Guardar]  │
└──────────────────────────────────────────────────────┘

Al presionar "Grabar audio":
┌──────────────────────────────────────────────────────┐
│ 🔴 Grabando...  02:34        [⏸ Pausar]  [⏹ Parar]  │
│ Transcribiendo en tiempo real:                        │
│ "...el paciente logro mantener atencion sostenida     │
│  durante 15 minutos con apoyo verbal intermitente..." │
└──────────────────────────────────────────────────────┘

Al parar la grabacion:
- La transcripcion se inserta como notas crudas en una seccion "Notas de audio"
- El profesional revisa y edita
- Opcionalmente la IA propone distribuir el contenido en las secciones correspondientes:
  "Quieres que distribuya el contenido del audio en las secciones del informe?"
  [Si, distribuir]  [No, dejar como notas]
```

## Autosave y estados

### Guardado automatico
Se mantiene el autosave actual (debounce 2s), pero ahora guarda:
- Contenido del editor (JSON de TipTap) → como ahora
- Metadatos de sesion (fecha, duracion) → nuevo
- Estado de cada seccion (vacia, en progreso, completa) → nuevo

### Estados de seccion (visibles en panel izquierdo)

```
✓ Completada     → Tiene contenido y el profesional ha avanzado a la siguiente
● En progreso    → El cursor esta aqui o tiene contenido parcial
○ Pendiente      → Sin contenido
⚡ Auto-completada → Llenada por el sistema (editable)
⚠ Con advertencia → Validacion encontro algo
```

### Finalizar informe

El boton "Finalizar" reemplaza al pipeline de 7 pasos:

```
Click en [Finalizar ▼]:
  ├─ Finalizar y exportar Word
  ├─ Finalizar y exportar PDF
  └─ Guardar como borrador

Al finalizar:
  1. Validacion rapida de secciones obligatorias (local, sin LLM)
  2. Si hay warnings pendientes → confirmar que quiere ignorarlos
  3. Generar documento DOCX/PDF (paso 6 del pipeline actual, sin LLM)
  4. Marcar informe como "review" o "approved"
  5. Descargar o guardar en storage
```

Tiempo de finalizacion: ~3-5 segundos (solo generacion de DOCX, sin LLM).

## Responsive: tablet

Los profesionales frecuentemente documentan en tablet entre sesiones.

```
TABLET (portrait):
┌─────────────────────────────────┐
│ Header con controles compactos  │
├─────────────────────────────────┤
│                                 │
│  Editor a ancho completo        │
│  con secciones                  │
│                                 │
│  Panel contextual como          │
│  bottom sheet deslizable        │
│                                 │
├─────────────────────────────────┤
│ [Secciones ☰]  [Contexto 📋]   │
└─────────────────────────────────┘

Los paneles laterales se convierten en bottom sheets
accesibles con botones en la barra inferior.
```
