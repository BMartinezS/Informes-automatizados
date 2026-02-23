# 02 — Templates Inteligentes

## Concepto

Las templates pasan de ser un artefacto que el profesional selecciona manualmente a un **sistema inteligente de estructura de documentos** que:
- Se auto-selecciona segun el contexto
- Guia al profesional con secciones sugeridas (no impuestas)
- Se administra con una interfaz simple (no tecnica)
- Viene con templates base pre-cargadas por especialidad

## Arquitectura de 3 niveles

```
┌─────────────────────────────────────────────────────────────┐
│ Nivel 1: TEMPLATES BASE (sistema)                           │
│ Mantenidas por ReportAI. Vienen pre-cargadas.               │
│ El tenant NO puede eliminarlas, solo personalizarlas.        │
│                                                              │
│ Ejemplo: "Informe de sesion — Terapia Ocupacional"           │
│          "Evaluacion inicial — Neuropsicologia"              │
│          "Informe de progreso — General"                     │
└─────────────────────────┬───────────────────────────────────┘
                          │ hereda y personaliza
┌─────────────────────────▼───────────────────────────────────┐
│ Nivel 2: TEMPLATES DEL CENTRO (tenant)                      │
│ Admin/director clinico personaliza las base:                 │
│ - Agrega secciones institucionales                           │
│ - Reordena secciones                                         │
│ - Marca secciones como obligatorias/opcionales               │
│ - Agrega branding (logo, pie de pagina)                      │
│ - Crea templates custom para necesidades propias             │
└─────────────────────────┬───────────────────────────────────┘
                          │ usa y adapta con el tiempo
┌─────────────────────────▼───────────────────────────────────┐
│ Nivel 3: PREFERENCIAS DEL PROFESIONAL (implicitas)          │
│ El sistema aprende del comportamiento:                       │
│ - Si siempre elimina "Resultados de evaluacion" → no        │
│   mostrarla por defecto                                      │
│ - Si siempre agrega "Recomendaciones para familia" →        │
│   sugerirla automaticamente                                  │
│ - Tono, persona gramatical, nivel de detalle                 │
│                                                              │
│ (Nivel 3 es FUTURO — no se implementa en esta iteracion)    │
└─────────────────────────────────────────────────────────────┘
```

## Templates base por especialidad (seed data)

### Terapia Ocupacional

| Template | Tipo | Cuando se usa |
|----------|------|---------------|
| Informe de sesion TO | session | Sesion regular (no es primera ni alta) |
| Evaluacion inicial TO | evaluation | Primera sesion del paciente o evaluacion formal |
| Informe de progreso TO | progress | Compilacion de multiples sesiones |
| Informe de alta TO | discharge | Cuando el paciente es dado de alta |

### Neurologia (ejemplo para expansion)

| Template | Tipo | Cuando se usa |
|----------|------|---------------|
| Informe de sesion Neuro | session | Sesion regular |
| Evaluacion neuropsicologica | evaluation | Evaluacion con bateria de tests |
| Informe de progreso Neuro | progress | Compilacion periodica |

### Cada template base incluye

```typescript
interface SystemTemplate {
  // Identidad
  id: string;                    // UUID fijo del sistema
  name: string;                  // "Informe de sesion TO"
  description: string;           // "Para documentar sesiones individuales de terapia ocupacional..."
  reportType: ReportType;        // session | evaluation | progress | discharge
  specialtyTags: string[];       // ["terapia_ocupacional"]

  // Metadatos para auto-seleccion
  autoSelectRules: {
    isFirstSession?: boolean;     // true → evaluation
    isDischarge?: boolean;        // true → discharge
    sessionCountSinceLastProgress?: number;  // 8+ → suggest progress
    hasInstruments?: boolean;     // true → include evaluation section
  };

  // Estructura
  sections: TemplateSection[];

  // Onboarding
  examplePreview?: string;       // Texto de ejemplo de como se ve un informe con esta template
  videoTutorialUrl?: string;     // (futuro) Video corto de 30s mostrando el flujo
}

interface TemplateSection {
  key: string;                   // "contextualizacion" (interno, no visible al usuario)
  title: string;                 // "Contextualizacion del paciente"
  description: string;           // "Datos basicos del paciente y motivo de la sesion"
  required: boolean;
  order: number;

  // Comportamiento de IA (interno, no expuesto al admin)
  aiConfig: {
    canAutofill: boolean;        // true → la IA puede pre-llenar (ej: datos del paciente)
    canSuggest: boolean;         // true → la IA propone contenido mientras el profesional escribe
    promptContext: string;       // Instruccion interna para el LLM
    ragSources: string[];        // Que tipos de RAG buscar: ["session_notes", "objectives", "instruments"]
  };
}
```

## Auto-seleccion de template

### Algoritmo de inferencia

```
CUANDO el profesional inicia un nuevo informe para un paciente:

1. Obtener contexto:
   - Es primera sesion del paciente? (0 sesiones previas)
   - El paciente esta marcado como "en alta"?
   - Cuantas sesiones han pasado desde el ultimo informe de progreso?
   - Se aplicaron instrumentos de evaluacion?
   - Cual es la especialidad del profesional?

2. Aplicar reglas de auto-seleccion:
   SI es primera sesion → template "Evaluacion inicial {especialidad}"
   SI paciente en proceso de alta → template "Informe de alta {especialidad}"
   SI no hay template de progreso en 8+ sesiones → SUGERIR "Informe de progreso"
   SI tiene instrumentos aplicados sin sesiones previas → template "Evaluacion"
   DEFAULT → template "Informe de sesion {especialidad}"

3. Si hay ambiguedad (multiples templates posibles):
   Mostrar pregunta contextual simple:
   ┌──────────────────────────────────────────────┐
   │ Que tipo de informe necesitas?                │
   │                                               │
   │ ○ Documentar esta sesion                      │
   │   Informe de sesion con notas y observaciones │
   │                                               │
   │ ○ Evaluacion formal                           │
   │   Con instrumentos y diagnostico              │
   │                                               │
   │ ○ Resumen de progreso                         │
   │   Compilar las ultimas 8 sesiones             │
   └──────────────────────────────────────────────┘

4. Si solo hay 1 template posible → usarla directamente, sin preguntar
```

### Donde se ejecuta esta logica

- **Backend:** Nuevo endpoint `POST /api/v1/reports/infer-template`
  - Input: `{ patientId, professionalId, sessionId? }`
  - Output: `{ template: TemplateDto, confidence: "auto" | "suggest", alternatives?: TemplateDto[] }`
- **Frontend:** Antes de abrir el editor copiloto, llama a este endpoint
  - Si `confidence === "auto"` → abre editor directo con esa template
  - Si `confidence === "suggest"` → muestra selector simple (no wizard de 4 pasos)

## Interfaz de gestion de templates (Admin)

### Pantalla actual (problematica)

```
Key (snake_case): [datos_paciente          ]
Titulo:           [Datos del paciente      ]
☑ Requerida   ☑ Generada por IA   ☑ Requiere confirmacion
Hint para prompt: [Describir brevemente el contexto...]
```

### Pantalla propuesta

```
┌──────────────────────────────────────────────────────────────┐
│ Plantillas de mi centro                                       │
│                                                               │
│ Las plantillas definen la estructura de los informes.         │
│ Tu centro puede personalizar las plantillas base del sistema. │
│                                                               │
│ ┌─ Informe de sesion TO ──────────────────── Base del sistema │
│ │ Para documentar sesiones individuales                       │
│ │ 6 secciones · Terapia ocupacional                          │
│ │ [Personalizar]  [Ver ejemplo]                               │
│ └─────────────────────────────────────────────────────────────│
│                                                               │
│ ┌─ Evaluacion inicial TO ─────────────────── Base del sistema │
│ │ Para primeras evaluaciones y evaluaciones formales          │
│ │ 7 secciones · Terapia ocupacional                          │
│ │ [Personalizar]  [Ver ejemplo]                               │
│ └─────────────────────────────────────────────────────────────│
│                                                               │
│ ┌─ Protocolo de ingreso NeuroIni ───────── Custom del centro  │
│ │ Formato especifico de NeuroIni para ingresos                │
│ │ 8 secciones · General                                       │
│ │ [Editar]  [Desactivar]                                      │
│ └─────────────────────────────────────────────────────────────│
│                                                               │
│ [+ Crear plantilla personalizada]                             │
└──────────────────────────────────────────────────────────────┘
```

### Editor de secciones simplificado

Al hacer click en "Personalizar" una template base:

```
┌──────────────────────────────────────────────────────────────┐
│ Personalizar: Informe de sesion TO                            │
│                                                               │
│ Arrastra para reordenar las secciones.                        │
│ Las secciones marcadas como obligatorias no se pueden quitar. │
│                                                               │
│ ⠿ ☑ Contextualizacion del paciente          Obligatoria  🔒  │
│ ⠿ ☑ Objetivos trabajados                    Obligatoria  🔒  │
│ ⠿ ☑ Observaciones clinicas                  Obligatoria  🔒  │
│ ⠿ ☐ Resultados de evaluacion                Opcional     ✎   │
│ ⠿ ☑ Interpretacion clinica                  Obligatoria  🔒  │
│ ⠿ ☑ Indicaciones                            Obligatoria  🔒  │
│                                                               │
│ [+ Agregar seccion del centro]                                │
│                                                               │
│ Secciones agregadas por tu centro:                            │
│ ⠿ ☑ Observaciones para la familia           Opcional     ✎ 🗑 │
│                                                               │
│ [Guardar]  [Restaurar a la base del sistema]                  │
└──────────────────────────────────────────────────────────────┘
```

Sin keys, sin prompt hints, sin flags de IA visibles. El admin ve titulos y orden.

## Cambios al modelo de datos

### Tabla `templates` — Agregar columnas

```sql
ALTER TABLE templates ADD COLUMN IF NOT EXISTS is_system_template BOOLEAN DEFAULT FALSE;
ALTER TABLE templates ADD COLUMN IF NOT EXISTS parent_template_id UUID REFERENCES templates(id);
ALTER TABLE templates ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE templates ADD COLUMN IF NOT EXISTS auto_select_rules JSONB DEFAULT '{}';
ALTER TABLE templates ADD COLUMN IF NOT EXISTS example_preview TEXT;
```

- `is_system_template`: true para templates base del sistema (no eliminables)
- `parent_template_id`: si es una personalizacion de una template base, apunta al padre
- `description`: descripcion legible para el profesional
- `auto_select_rules`: reglas JSON para auto-seleccion
- `example_preview`: texto de ejemplo para onboarding

### Seed de templates base actualizado

Las templates base del `seed-templates.sql` se actualizan con:
- Descripciones claras en espanol
- Reglas de auto-seleccion
- `is_system_template = TRUE`
- Secciones con `description` por seccion

## Discoverability y Onboarding

### Problema: "No se que puede hacer el sistema"

Cuando un profesional nuevo entra al sistema, necesita entender:
1. Que tipos de informe puede crear
2. Como se ve el resultado
3. Que hace la IA vs que hace el/ella

### Solucion: Galeria de templates con previews

Al entrar por primera vez (o desde menu "Tipos de informe"):

```
┌──────────────────────────────────────────────────────────────┐
│ Tipos de informe disponibles                                  │
│                                                               │
│ Estas son las plantillas configuradas para tu especialidad.   │
│ Al crear un informe, el sistema selecciona la mas adecuada    │
│ automaticamente.                                              │
│                                                               │
│ ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐      │
│ │ 📋       │  │ 📊       │  │ 📈       │  │ ✅       │      │
│ │ Sesion   │  │ Evaluac. │  │ Progreso │  │ Alta     │      │
│ │          │  │          │  │          │  │          │      │
│ │ 6 secc.  │  │ 7 secc.  │  │ 7 secc.  │  │ 5 secc.  │      │
│ │[Ver ej.] │  │[Ver ej.] │  │[Ver ej.] │  │[Ver ej.] │      │
│ └──────────┘  └──────────┘  └──────────┘  └──────────┘      │
│                                                               │
│ Cuando usas cada una?                                         │
│ • Sesion: Cada vez que documentas una sesion individual       │
│ • Evaluacion: Primera vez que ves al paciente, o evaluacion   │
│   formal con instrumentos                                     │
│ • Progreso: Cada 6-8 sesiones, resume avances del periodo     │
│ • Alta: Cuando el paciente termina el tratamiento             │
└──────────────────────────────────────────────────────────────┘
```

### "Ver ejemplo" muestra un informe de muestra

Con datos ficticios pero realistas para la especialidad, para que el profesional
vea exactamente que produce el sistema con cada template.
