# ADOPTION.md — Estrategia de Adopción y Change Management

## Principio Central

No posicionar el producto como reemplazo del profesional. Posicionarlo como eliminación de la parte tediosa para que se enfoquen en atender pacientes.

## Plan de Adopción (8 semanas)

### Semana 0: Identificar Champion Interno
- Buscar un profesional joven, cómodo con tecnología, respetado por el equipo
- Esta persona prueba primero, da feedback, y se convierte en referente interno
- No es el director, es un par

### Semana 1: Sesión de Dolor Compartido
- Reunión de 30 min con los profesionales
- NO mostrar el producto
- Solo preguntar: "¿Cuánto tiempo les toma? ¿Qué parte les frustra más?"
- Objetivo: que verbalicen el problema antes de ver la solución

### Semana 2: Demo en Vivo
- El champion trae notas reales de una sesión reciente
- En frente del equipo, ingresan las notas y generan el informe
- El equipo compara el borrador con lo que hubieran hecho a mano
- Momento crítico: si impresiona, la adopción se acelera

### Semanas 3-4: Piloto con 3 Voluntarios
- 3 profesionales (incluyendo champion) usan el sistema
- En paralelo con su proceso actual (siguen haciendo Word además)
- Elimina el miedo de "¿y si falla y me quedo sin informe?"
- Soporte directo via WhatsApp

### Semanas 5-6: Migración Gradual
- Los 3 pioneros ya tienen experiencia
- Se suman 4-5 profesionales más
- Pioneros actúan como soporte de primera línea

### Semanas 7-8: Adopción Completa
- Últimos profesionales se suman
- Para este punto ya hay informes reales generados
- La resistencia es mínima

## Métricas de Éxito de Adopción

| Semana | Meta |
|--------|------|
| 2 | 3 profesionales activos, 10+ informes generados |
| 4 | 3 profesionales usando sistema como herramienta principal |
| 6 | 8+ profesionales activos |
| 8 | 12 profesionales activos, Word abandonado |
| 12 | Tiempo promedio de informe reducido en 60%+ |

## Templates

### Cuántos necesita NeuroIni
- Estimación: 12-15 templates únicos (5 tipos × 7 especialidades, con overlap)
- Muchas especialidades comparten estructura de informe de sesión

### Personalización de Estilo
- No se resuelve con más templates sino con writing_preferences por profesional
- Campo en perfil: tono, persona gramatical, verbosidad, marcos teóricos
- Si sube un informe de referencia, se usa como few-shot example
- Cada profesional siente que el sistema escribe "como yo escribo"

### Proceso de Creación (por template)
1. Pedir 2-3 informes reales anonimizados al referente (10 min del profesional)
2. Analizar estructura, terminología, campos variables (2-3 hrs nuestras)
3. Diseñar template JSON + DOCX (2-3 hrs nuestras)
4. Validación con el profesional referente (15-20 min)
5. Ajustes finales (1 hr nuestra)

**Total por template:** 30 min del profesional, 6 hrs nuestras, 2-3 días calendario
**Total onboarding completo:** 3-4 semanas (en paralelo con adopción)

## Firma de Documentos

### MVP (inmediato)
- Profesional exporta Word/PDF, imprime, firma a mano, timbra
- El producto ya ahorró el 80% del tiempo

### V2
- Firma digitalizada (imagen escaneada) insertada automáticamente
- Timbre del centro insertado automáticamente
- Configuración por profesional en su perfil

### V3
- Integración con proveedor de FEA chileno (TOC, Acepta, E-Sign)
- Costo adicional por firma (~$500-1000 CLP c/u)
- Transferible al centro o incluido en plan Enterprise

## Manejo de Resistencia

### Profesional escéptico ("la IA no puede escribir informes clínicos")
- No argumentar, mostrar. Que él mismo ingrese sus notas y vea el resultado.
- Enfatizar que es un borrador: "tú decides qué queda y qué no"
- Mostrar los marcadores [INFERIDO]: "el sistema te dice cuándo no está seguro"

### Profesional que no quiere cambiar ("siempre lo hice en Word y funciona")
- No forzar. Dejar que vea a sus colegas terminar informes en 10 min.
- El FOMO es más efectivo que la persuasión directa.
- Si sigue sin adoptar después de 4 semanas, conversación 1:1 con el director.

### Profesional preocupado por privacidad ("¿mis datos van a la nube?")
- Entregar one-pager de seguridad (ver PRIVACY.md)
- Explicar: datos encriptados, API sin retención, cumplimiento legal
- Ofrecer demo de qué se envía exactamente a la API (sin nombres ni RUT)

### Director preocupado por calidad ("¿y si un informe sale mal?")
- Mostrar el sistema de confirmación por sección
- Mostrar los campos manuales obligatorios (interpretación clínica)
- Mostrar las métricas de edición y las alertas de automation bias
- Mostrar que es un borrador que DEBE ser revisado, no un producto final
