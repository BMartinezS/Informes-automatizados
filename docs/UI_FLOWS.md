# UI_FLOWS.md — Flujos de Interfaz de Usuario

## Navegación Principal

```
Sidebar (siempre visible):
├── Dashboard
├── Mis pacientes
├── Mis informes
├── [Admin] Panel de administración
└── [?] Ayuda
```

---

## 1. Dashboard

```
┌──────────────────────────────────────────────────────────────┐
│  ◉ [Producto]          [🔍 Buscar paciente...]    👤 Dra. M. │
│                                                    🔔 3      │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  Informes recientes                      [+ Nuevo informe]   │
│  ┌──────────────────────────────────────────────────────┐    │
│  │ 📄 D.F.A.R. - Informe TO sesión 12     Hace 2 hrs   │    │
│  │    Estado: ⚠️ Borrador                               │    │
│  │ 📄 M.R.C. - Eval. neuropsicológica     Ayer          │    │
│  │    Estado: ✅ Exportado                               │    │
│  │ 📄 C.L.P. - Informe avance mensual     02/02/2026    │    │
│  │    Estado: ✅ Exportado                               │    │
│  └──────────────────────────────────────────────────────┘    │
│                                                              │
│  Mis pacientes (12)              Informes este mes: 34       │
│  Tiempo promedio ahorrado: 32 min/informe                    │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

### Estado vacío (primer día)

```
┌──────────────────────────────────────────────────────────────┐
│  ◉ [Producto]                                     👤 Dra. M. │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│        👋 ¡Bienvenida, Dra. Martínez!                        │
│                                                              │
│   Tu espacio está listo. Así funciona:                       │
│   ① Agrega un paciente                                       │
│   ② Ingresa tus notas de sesión                              │
│   ③ El sistema genera un borrador de informe                 │
│   ④ Revisas, ajustas y exportas                              │
│                                                              │
│   [+ Agregar mi primer paciente]                             │
│                                                              │
│   ¿Prefieres explorar primero?                               │
│   [🧪 Generar un informe de prueba con datos ficticios]      │
│                                                              │
│   📚 Guías rápidas                                           │
│   • Cómo escribir notas que generan buenos informes          │
│   • Cómo usar el dictado por audio                           │
│   • Cómo revisar un borrador eficientemente                  │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

---

## 2. Lista de Pacientes

```
┌──────────────────────────────────────────────────────────────┐
│  Mis pacientes                          [+ Nuevo paciente]   │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  [🔍 Buscar por nombre, código o diagnóstico...]            │
│  [Estado: Activos ▼] [Edad: Todos ▼] [Diag: Todos ▼]       │
│  Ordenar por: [Última sesión ▼]                              │
│                                                              │
│  12 pacientes activos                                        │
│  ┌──────────────────────────────────────────────────────┐    │
│  │ 🟢 PAC-2847 | D.F.A.R.                              │    │
│  │    13 años | DI Leve DSM-V                           │    │
│  │    Última sesión: 01/02/2026 | 12 sesiones           │    │
│  │    [Nueva sesión] [Ver ficha]                        │    │
│  ├──────────────────────────────────────────────────────┤    │
│  │ 🟡 PAC-2891 | M.R.C.                                │    │
│  │    8 años | TEA                                      │    │
│  │    Última sesión: 15/01/2026 | 5 sesiones            │    │
│  │    ⚠️ Sin sesión hace 3 semanas                      │    │
│  │    [Nueva sesión] [Ver ficha]                        │    │
│  ├──────────────────────────────────────────────────────┤    │
│  │ 🟢 PAC-2903 | C.L.P.                                │    │
│  │    45 años | ACV isquémico                           │    │
│  │    Última sesión: 05/02/2026 | 20 sesiones           │    │
│  │    [Nueva sesión] [Ver ficha]                        │    │
│  └──────────────────────────────────────────────────────┘    │
│                                                              │
│  🟢 Sesión reciente (<2 sem)  🟡 Sin sesión (2-4 sem)       │
│  🔴 Inactivo (>4 sem)                                       │
└──────────────────────────────────────────────────────────────┘
```

---

## 3. Input de Notas (pantalla clave)

```
┌──────────────────────────────────────────────────────────────┐
│  ← Volver     Informe de sesión | D.F.A.R.    Guardado ✓    │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌─── Modo de ingreso ──────────────────────────────────┐   │
│  │  [🎤 Audio]    [⌨️ Texto libre]    [📋 Formulario]   │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                              │
│  Notas de la sesión:                                         │
│  ┌──────────────────────────────────────────────────────┐   │
│  │ Hoy trabajamos seguimiento de instrucciones en      │   │
│  │ sala de clases. El usuario mostró mejor disposición  │   │
│  │ que en sesiones anteriores. Logró seguir 2           │   │
│  │ instrucciones consecutivas sin apoyo verbal.         │   │
│  │ Se aplicó ACIS.                                      │   │
│  │                                                      │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                              │
│  Instrumentos aplicados:     [+ Agregar instrumento]         │
│  ┌──────────────────────────────────────────────────────┐   │
│  │ 📊 ACIS v4.0                              [✕ Quitar]│   │
│  │ Dominio Físico:                                      │   │
│  │   Posiciona [3 ▼]  Gesticula [3 ▼]  Mira [2 ▼]     │   │
│  │ Dominio Intercambio de información:                  │   │
│  │   Contacta [2 ▼]  Habla [3 ▼]  Se afirma [2 ▼]     │   │
│  │ Dominio Relaciones:                                  │   │
│  │   Colabora [3 ▼]  Se adapta [2 ▼]  Respeta [3 ▼]   │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                              │
│  Objetivos trabajados:                                       │
│  ☑ Seguimiento de instrucciones en aula (parcial 2/3)       │
│  ☐ Planificación de tareas                                  │
│  ☑ Comunicación con pares (en progreso)                     │
│  [+ Nuevo objetivo]                                          │
│                                                              │
│                          [Generar borrador 🤖]               │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

---

## 4. Confirmación Pre-generación

```
┌──────────────────────────────────────────────────────────────┐
│  Confirmar antes de generar                                  │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌──────────────────────────────────────────────────────┐    │
│  │  👤 Paciente: D.F.A.R.                               │    │
│  │  📋 Código: PAC-2847                                 │    │
│  │  🎂 Edad: 13 años                                    │    │
│  │  🏥 Diagnóstico: DI Leve DSM-V                       │    │
│  │  📅 Última sesión: 01/02/2026 (sesión #12)           │    │
│  │  📝 Tipo de informe: Sesión individual                │    │
│  │                                                       │    │
│  │  ¿Son correctos estos datos?                          │    │
│  │                                                       │    │
│  │  [✅ Sí, generar borrador]  [← Cambiar paciente]      │    │
│  └──────────────────────────────────────────────────────┘    │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

---

## 5. Pantalla de Espera de Generación

```
┌──────────────────────────────────────────────────────────────┐
│  Generando informe...                         [Cancelar ✕]   │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  👤 D.F.A.R. | Informe de sesión #13                         │
│                                                              │
│  ✅ Recopilando historial del paciente          2s           │
│  ✅ Organizando notas en secciones              3s           │
│  ✅ Procesando resultados de instrumentos       1s           │
│  ⏳ Generando interpretación clínica...                      │
│     ████████████░░░░░░░░ ~8s restantes                       │
│  ○  Redactando informe                                       │
│  ○  Generando documento                                      │
│  ○  Validando contenido                                      │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐    │
│  │  💡 Tip: Los informes con notas más detalladas       │    │
│  │  generan borradores más precisos que requieren       │    │
│  │  menos edición.                                      │    │
│  └──────────────────────────────────────────────────────┘    │
│                                                              │
│  Si cierras esta ventana, la generación continúa.            │
│  Encontrarás el informe en tu dashboard.                     │
│                                                              │
└──────────────────────────────────────────────────────────────┘

Estados por paso:
○  Pendiente (gris)
⏳ En proceso (animación)
✅ Completado (verde + duración)
⚠️ Completado con fallback (amarillo + tooltip)
❌ Falló (rojo)
```

---

## 6. Preview y Edición — Modo Completo

```
┌──────────────────────────────────────────────────────────────┐
│  ← Volver     Informe sesión #13 | D.F.A.R.    [Modo ▼]    │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  Progreso: ████████░░ 4/6 secciones confirmadas              │
│                                                              │
│  ┌─ 1. Datos del paciente ─────────────── ✅ Confirmado ──┐ │
│  │  D.F.A.R., 13 años, DI Leve DSM-V. Sesión #13,        │ │
│  │  fecha 07/02/2026. Profesional: Dra. María Martínez.   │ │
│  │                                                         │ │
│  │  [✏️ Editar]                                            │ │
│  │  ☑ He revisado y confirmo esta sección                 │ │
│  └─────────────────────────────────────────────────────────┘ │
│                                                              │
│  ┌─ 2. Objetivos trabajados ────────────── ✅ Confirmado ─┐ │
│  │  ┌──────────────────────┬────────────────┬──────────┐   │ │
│  │  │ Objetivo             │ Actividad      │ Logro    │   │ │
│  │  ├──────────────────────┼────────────────┼──────────┤   │ │
│  │  │ Seguimiento de       │ Secuencias con │ Parcial  │   │ │
│  │  │ instrucciones        │ tarjetas       │ 2 de 3   │   │ │
│  │  │ Comunicación con     │ Juego de roles │ En       │   │ │
│  │  │ pares                │                │ progreso │   │ │
│  │  └──────────────────────┴────────────────┴──────────┘   │ │
│  │  [✏️ Editar]                                            │ │
│  │  ☑ He revisado y confirmo esta sección                 │ │
│  └─────────────────────────────────────────────────────────┘ │
│                                                              │
│  ┌─ 3. Observaciones clínicas ───── ⚠️ Requiere revisión ─┐ │
│  │  El usuario mostró mejor disposición que en sesiones    │ │
│  │  anteriores, manteniendo [INFERIDO: contacto visual     │ │
│  │  intermitente]. Se observó que logró seguir 2           │ │
│  │  instrucciones consecutivas sin apoyo verbal, lo cual   │ │
│  │  representa un avance respecto a la sesión #12.         │ │
│  │                                                         │ │
│  │  💡 [INFERIDO] indica una afirmación inferida por el    │ │
│  │  sistema. Verifique su precisión.                       │ │
│  │                                                         │ │
│  │  [✏️ Editar]  [🔄 Regenerar]  [💬 Pedir ajuste]        │ │
│  │  ☐ He revisado y confirmo esta sección                 │ │
│  └─────────────────────────────────────────────────────────┘ │
│                                                              │
│  ┌─ 4. Resultados de evaluación ──── ✅ Confirmado ───────┐ │
│  │  ┌────────────────┬──────┬──────┬─────────────────────┐ │ │
│  │  │ Dominio ACIS   │Score │Prev. │ Interpretación      │ │ │
│  │  ├────────────────┼──────┼──────┼─────────────────────┤ │ │
│  │  │ Físico         │ 3.0  │ 2.5  │ Adecuado ↑         │ │ │
│  │  │ Intercambio    │ 2.3  │ 2.0  │ Déficit mod. ↑     │ │ │
│  │  │ Relaciones     │ 2.7  │ 2.7  │ Déficit leve →     │ │ │
│  │  └────────────────┴──────┴──────┴─────────────────────┘ │ │
│  │  [✏️ Editar]                                            │ │
│  │  ☑ He revisado y confirmo esta sección                 │ │
│  └─────────────────────────────────────────────────────────┘ │
│                                                              │
│  ┌─ 5. Interpretación clínica ────── 🔴 Campo manual ─────┐ │
│  │  ┌──────────────────────────────────────────────────┐   │ │
│  │  │ Escriba su interpretación clínica aquí...        │   │ │
│  │  │                                                  │   │ │
│  │  └──────────────────────────────────────────────────┘   │ │
│  │  💡 Sugerencia IA (click para insertar):                │ │
│  │  "Considerando la evolución observada en los dominios   │ │
│  │  físico e intercambio de información..."                │ │
│  │                                                         │ │
│  │  ☐ He revisado y confirmo esta sección                 │ │
│  └─────────────────────────────────────────────────────────┘ │
│                                                              │
│  ┌─ 6. Indicaciones ──────────────── ☐ Sin confirmar ─────┐ │
│  │  Se sugiere continuar con estrategia de refuerzo        │ │
│  │  positivo para seguimiento de instrucciones...          │ │
│  │                                                         │ │
│  │  [✏️ Editar]  [🔄 Regenerar]  [💬 Pedir ajuste]        │ │
│  │  ☐ He revisado y confirmo esta sección                 │ │
│  └─────────────────────────────────────────────────────────┘ │
│                                                              │
│  ┌─ Preguntas de validación ──────────────────────────────┐  │
│  │ ❓ El informe indica mejoría en seguimiento de          │  │
│  │    instrucciones. ¿Es consistente con lo observado?     │  │
│  │    [Sí] [No, ajustar]                                   │  │
│  └─────────────────────────────────────────────────────────┘  │
│                                                              │
│  [📄 Exportar Word]  [📑 Exportar PDF]                      │
│  (disponible cuando todo esté confirmado)                    │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

---

## 7. Preview y Edición — Modo Ágil

Se desbloquea después de 10 informes confirmados en modo completo.

```
┌──────────────────────────────────────────────────────────────┐
│  ← Volver     Informe sesión #13 | D.F.A.R.    [Modo ágil] │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  1. Datos del paciente                                       │
│  D.F.A.R., 13 años, DI Leve DSM-V. Sesión #13...            │
│  [Editar]                                                    │
│                                                              │
│  2. Objetivos trabajados                                     │
│  ┌──────────────────┬────────────────┬──────────┐            │
│  │ Objetivo         │ Actividad      │ Logro    │            │
│  ├──────────────────┼────────────────┼──────────┤            │
│  │ Seguimiento de   │ Secuencias con │ Parcial  │            │
│  │ instrucciones    │ tarjetas       │ 2 de 3   │            │
│  └──────────────────┴────────────────┴──────────┘            │
│  [Editar]                                                    │
│                                                              │
│  3. Observaciones clínicas                                   │
│  El usuario mostró mejor disposición que en sesiones         │
│  anteriores, manteniendo [INFERIDO: contacto visual          │
│  intermitente]. Se observó que logró seguir 2                │
│  instrucciones consecutivas sin apoyo.                       │
│  [Editar]  [🔄 Regenerar]                                    │
│                                                              │
│  ❓ El informe indica mejoría. ¿Es consistente?              │
│     [Sí] [No, ajustar]                                       │
│     ↑ solo aparece porque hay marcador [INFERIDO]            │
│                                                              │
│  4. Resultados de evaluación                                 │
│  [tabla ACIS igual que arriba]                               │
│  [Editar]                                                    │
│                                                              │
│  5. Interpretación clínica ── 🔴 Campo manual                │
│  [Escriba su interpretación aquí...]                         │
│  💡 Sugerencia IA: [click para insertar]                     │
│                                                              │
│  6. Indicaciones                                             │
│  Se sugiere continuar con estrategia de refuerzo...          │
│  [Editar]                                                    │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐    │
│  │ ☐ He revisado el contenido completo de este          │    │
│  │   informe y confirmo su validez clínica              │    │
│  │                                                      │    │
│  │ [📄 Exportar Word]  [📑 Exportar PDF]                │    │
│  └──────────────────────────────────────────────────────┘    │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

---

## 8. Revisión de Transcripción de Audio

```
┌──────────────────────────────────────────────────────────────┐
│  Revisión de transcripción             🎤 3:42 total         │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  [▶ 0:00 ─────────●──────────────── 3:42]  🔊 1x            │
│                                                              │
│  ┌─ 0:00-0:14 ─────────────────────────────────────────┐    │
│  │ Hoy trabajamos con el paciente seguimiento           │    │
│  │ de instrucciones en sala de clases.                   │    │
│  │                                          ✅ OK       │    │
│  └──────────────────────────────────────────────────────┘    │
│                                                              │
│  ┌─ 0:15-0:21 ──── ⚠️ Confianza baja ──────────────────┐    │
│  │                                                       │    │
│  │ Usamos el ░░░ACIS░░░ para evaluar.                    │    │
│  │           ▲                                           │    │
│  │  [🔊 Escuchar 0:13-0:19]                             │    │
│  │                                                       │    │
│  │  ¿Qué dice?                                           │    │
│  │  💡 Sugerencias: [ACIS] [ACES] [ASIS]                │    │
│  │  O escriba: [____________]                            │    │
│  └──────────────────────────────────────────────────────┘    │
│                                                              │
│  ┌─ 0:22-0:27 ─────────────────────────────────────────┐    │
│  │ Obtuvo puntaje 3 en dominio físico.                   │    │
│  │                                          ✅ OK       │    │
│  └──────────────────────────────────────────────────────┘    │
│                                                              │
│  ┌─ 0:28-0:35 ──── ⚠️ Confianza baja ──────────────────┐    │
│  │                                                       │    │
│  │ y ░░░2 o 3░░░ en intercambio de información.          │    │
│  │     ▲                                                 │    │
│  │  [🔊 Escuchar 0:26-0:32]                             │    │
│  │                                                       │    │
│  │  ¿Qué valor es?                                       │    │
│  │  [2] [3] O escriba: [___]                             │    │
│  └──────────────────────────────────────────────────────┘    │
│                                                              │
│  Resueltos: 0/2 ⚠️                                           │
│                                                              │
│  [Confirmar transcripción y continuar →] (deshabilitado)     │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

---

## 9. Alta de Paciente

```
┌──────────────────────────────────────────────────────────────┐
│  Alta del paciente                                           │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  👤 D.F.A.R. | PAC-2847 | 13 años | DI Leve                 │
│  En tratamiento desde: 03/2022 (46 meses)                    │
│  Sesiones realizadas: 48 | Informes generados: 32            │
│                                                              │
│  Verificación previa:                                        │
│  ✅ Sin informes en estado borrador                          │
│  ⚠️ No se ha generado informe de alta                        │
│     [Generar informe de alta ahora]                          │
│                                                              │
│  Motivo de alta:                                             │
│  (●) Objetivos cumplidos                                     │
│  ( ) Cumplimiento parcial de objetivos                       │
│  ( ) Derivación a otro profesional/centro                    │
│  ( ) Abandono de tratamiento                                 │
│  ( ) Cambio de ciudad/país                                   │
│  ( ) Otro: [___________]                                     │
│                                                              │
│  Resumen de logros:                                          │
│  ┌─────────────────────────────┬────────────────────┐        │
│  │ Objetivo                    │ Estado             │        │
│  ├─────────────────────────────┼────────────────────┤        │
│  │ Seguimiento instrucciones   │ ✅ Logrado         │        │
│  │ Planificación de tareas     │ ⚠️ Parcial         │        │
│  │ Comunicación verbal         │ ⚠️ Parcial         │        │
│  │ Participación social        │ ⏳ En progreso     │        │
│  └─────────────────────────────┴────────────────────┘        │
│                                                              │
│  Recomendaciones post-alta:                                  │
│  ☐ Seguimiento en [3 ▼] meses                               │
│  ☐ Derivación a: [________________]                         │
│  ☐ Sin seguimiento necesario                                 │
│                                                              │
│  [Confirmar alta]  [Cancelar]                                │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

---

## 10. Panel Admin

```
┌──────────────────────────────────────────────────────────────┐
│  ◉ [Producto] Admin    NeuroIni                  👤 Director │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  ⚠️ Requiere atención (3)                                    │
│  ┌──────────────────────────────────────────────────────┐    │
│  │ 🔴 Dr. López: 0% edición en últimos 15 informes     │    │
│  │    → Revertido a modo completo automáticamente       │    │
│  │ 🟡 3 informes en borrador hace +72 hrs               │    │
│  │    [Ver informes]                                    │    │
│  │ 🟡 Paciente A.R. sin sesión hace 3 semanas           │    │
│  │    [Ver paciente]                                    │    │
│  └──────────────────────────────────────────────────────┘    │
│                                                              │
│  📊 Resumen del mes                                          │
│  Informes: 142 (+18% vs mes anterior)                        │
│  Tiempo ahorrado estimado: ~71 hrs                           │
│  Profesionales activos: 8/10                                 │
│  Edición promedio: 17% (saludable ✅)                        │
│                                                              │
│  👥 Por profesional:                                         │
│  ┌──────────┬──────────┬──────────┬──────────────┐          │
│  │ Nombre   │ Informes │ % Edición│ Estado       │          │
│  ├──────────┼──────────┼──────────┼──────────────┤          │
│  │ Dra. M.  │ 28       │ 22%      │ ✅ Saludable │          │
│  │ Dr. López│ 31       │ 0%       │ 🔴 Revisar   │          │
│  │ Sra. Vega│ 24       │ 15%      │ ✅ Saludable │          │
│  │ Sr. Díaz │ 0        │ -        │ ⚪ Inactivo  │          │
│  └──────────┴──────────┴──────────┴──────────────┘          │
│                                                              │
│  [👥 Profesionales] [📋 Templates] [📊 Instrumentos]        │
│  [🔒 Privacidad]    [💰 Facturación]                        │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

---

## 11. Notificaciones

```
┌──────────────────────────────────────────┐
│  🔔 3                                    │
│  ┌──────────────────────────────────┐    │
│  │ 📝 Informe de D.F. en borrador   │    │
│  │ hace 3 días. ¿Deseas completarlo?│    │
│  │ [Ir al informe]          Hace 1h │    │
│  ├──────────────────────────────────┤    │
│  │ 📅 3 pacientes sin informe       │    │
│  │ mensual de enero.                │    │
│  │ [Ver pacientes]       Hace 2 días│    │
│  ├──────────────────────────────────┤    │
│  │ 👤 M.R.C. sin sesión hace        │    │
│  │ 3 semanas. ¿Continúa en         │    │
│  │ tratamiento?                     │    │
│  │ [Ver paciente]        Hace 3 días│    │
│  └──────────────────────────────────┘    │
│                                          │
│  [Marcar todas como leídas]              │
└──────────────────────────────────────────┘
```

---

## 12. Onboarding de Primer Uso (5 pasos)

### Paso 1: Bienvenida

```
┌──────────────────────────────────────────────────────────────┐
│  ┌─── Paso 1 de 5 ──── ●○○○○ ──────────────────────────┐   │
│  │                                                       │   │
│  │  👋 Bienvenida a [Producto]                           │   │
│  │                                                       │   │
│  │  Esta herramienta te ayuda a generar borradores       │   │
│  │  de informes clínicos a partir de tus notas.          │   │
│  │                                                       │   │
│  │  ⚠️ Importante:                                       │   │
│  │  Los informes generados son BORRADORES que            │   │
│  │  requieren tu revisión profesional antes de           │   │
│  │  ser usados. Tú eres responsable del contenido        │   │
│  │  clínico final.                                       │   │
│  │                                                       │   │
│  │  ☐ Entiendo y acepto mi responsabilidad sobre         │   │
│  │    el contenido de los informes generados             │   │
│  │                                                       │   │
│  │                                    [Siguiente →]       │   │
│  └───────────────────────────────────────────────────────┘   │
└──────────────────────────────────────────────────────────────┘
```

### Paso 2: Perfil profesional

```
┌──────────────────────────────────────────────────────────────┐
│  ┌─── Paso 2 de 5 ──── ●●○○○ ──────────────────────────┐   │
│  │                                                       │   │
│  │  Tu perfil profesional                                │   │
│  │                                                       │   │
│  │  Especialidad: [Terapia Ocupacional ▼]                │   │
│  │  Registro:     [_______________]                      │   │
│  │                                                       │   │
│  │  ¿Cómo prefieres que se redacten tus informes?        │   │
│  │                                                       │   │
│  │  Persona gramatical:                                  │   │
│  │  (●) Tercera persona  ( ) Impersonal  ( ) Primera     │   │
│  │                                                       │   │
│  │  Nivel de detalle:                                    │   │
│  │  ( ) Conciso  (●) Moderado  ( ) Extenso               │   │
│  │                                                       │   │
│  │  Marcos teóricos habituales:                          │   │
│  │  ☑ MOHO  ☑ CBT  ☐ Biomecánico  ☐ Int. Sensorial     │   │
│  │                                                       │   │
│  │  [← Atrás]                         [Siguiente →]      │   │
│  └───────────────────────────────────────────────────────┘   │
└──────────────────────────────────────────────────────────────┘
```

### Paso 3: Tour interactivo (2 min)

Tooltips guiados sobre la interfaz principal.

### Paso 4: Informe de prueba

```
┌──────────────────────────────────────────────────────────────┐
│  ┌─── Paso 4 de 5 ──── ●●●●○ ──────────────────────────┐   │
│  │                                                       │   │
│  │  Generemos tu primer informe de prueba                │   │
│  │                                                       │   │
│  │  Notas pre-llenadas (editables):                      │   │
│  │  ┌──────────────────────────────────────────────┐     │   │
│  │  │ Paciente ficticio, 10 años, TEA. Hoy se      │     │   │
│  │  │ trabajó seguimiento de instrucciones...       │     │   │
│  │  └──────────────────────────────────────────────┘     │   │
│  │                                                       │   │
│  │  [🤖 Generar informe de prueba]                       │   │
│  │                                                       │   │
│  └───────────────────────────────────────────────────────┘   │
└──────────────────────────────────────────────────────────────┘
```

### Paso 5: Resultado

```
┌──────────────────────────────────────────────────────────────┐
│  ┌─── Paso 5 de 5 ──── ●●●●● ──────────────────────────┐   │
│  │                                                       │   │
│  │  🎉 ¡Tu primer informe está listo!                    │   │
│  │                                                       │   │
│  │  [Preview del informe generado...]                    │   │
│  │                                                       │   │
│  │  Recuerda: siempre revisa el borrador antes de        │   │
│  │  exportar. Las secciones marcadas [INFERIDO]          │   │
│  │  necesitan tu verificación.                           │   │
│  │                                                       │   │
│  │  [Ir al dashboard →]                                  │   │
│  │                                                       │   │
│  └───────────────────────────────────────────────────────┘   │
└──────────────────────────────────────────────────────────────┘
```

---

## 13. Centro de Ayuda

```
┌──────────────────────────────────────────────────────────────┐
│                                       [?] ← fijo en toda UI │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐    │
│  │  Centro de ayuda                             [✕]     │    │
│  │                                                      │    │
│  │  🔍 [Buscar en guías...]                             │    │
│  │                                                      │    │
│  │  📖 Guías rápidas                                    │    │
│  │  ├── Cómo crear un informe (2 min lectura)           │    │
│  │  ├── Cómo usar dictado por audio (3 min)             │    │
│  │  ├── Cómo revisar un borrador (2 min)                │    │
│  │  ├── Cómo dar de alta a un paciente                  │    │
│  │  └── Preguntas frecuentes                            │    │
│  │                                                      │    │
│  │  💬 Contactar soporte                                │    │
│  │  Describe tu problema: [________________]            │    │
│  │  Categoría: [Problema técnico ▼]                     │    │
│  │                                                      │    │
│  │  Se adjuntará: ✓ pantalla, ✓ report ID               │    │
│  │  ✗ NO datos de pacientes                             │    │
│  │                                                      │    │
│  │  [Enviar reporte]                                    │    │
│  └──────────────────────────────────────────────────────┘    │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

---

## 14. Documento Exportado (Word/PDF)

```
┌──────────────────────────────────────────────┐
│                                              │
│  [LOGO CENTRO]     NOMBRE LEGAL DEL CENTRO   │
│                    Dirección                  │
│                    Teléfono | Email           │
│                                              │
├──────────────────────────────────────────────┤
│                                              │
│  INFORME DE [TIPO]                           │
│                                              │
│  Paciente: [Nombre completo]                 │
│  RUT: [XX.XXX.XXX-X]                         │
│  Edad: [X años]                              │
│  Diagnóstico: [Diagnóstico principal]        │
│  Fecha del informe: [DD/MM/YYYY]             │
│  Sesión N°: [X]                              │
│  Profesional: [Nombre, Especialidad]         │
│  Registro: [Número]                          │
│                                              │
├──────────────────────────────────────────────┤
│                                              │
│  [Secciones del informe con contenido...]    │
│  [Tablas de resultados...]                   │
│                                              │
│  ________________________                    │
│  [FIRMA ESCANEADA]                           │
│  [Nombre del profesional]                    │
│  [Especialidad]                              │
│  [Registro N° XXXXX]                         │
│                                              │
│         [TIMBRE CENTRO]                      │
│                                              │
├──────────────────────────────────────────────┤
│  Pág. X de Y | RPT-2847-13 | DD/MM/YYYY     │
│  [Opcional:] Elaborado con asistencia IA.    │
│  Revisado por [Nombre profesional].          │
└──────────────────────────────────────────────┘

Si status != confirmed:
┌──────────────────────────────────────────────┐
│           B O R R A D O R                    │
│   (marca de agua diagonal en todas las pág)  │
└──────────────────────────────────────────────┘
```

---

## Responsive Breakpoints

| Breakpoint | Uso |
|------------|-----|
| ≥1280px | Desktop: sidebar visible + contenido amplio |
| 768-1279px | Tablet: sidebar colapsable, contenido adaptado |
| <768px | Mobile: sidebar como hamburger menu, formularios full-width |

El input de notas y la edición de informes son las pantallas más importantes en mobile (profesionales que toman notas en tablet durante la sesión).
