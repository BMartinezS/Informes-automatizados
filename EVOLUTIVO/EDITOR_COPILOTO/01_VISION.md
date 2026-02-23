# 01 — Vision y Analisis

## El problema hoy

### Flujo actual del profesional

```
1. Abre paciente
2. Crea sesion nueva
3. Escribe notas en textarea plano (session-input)
4. Opcionalmente graba audio
5. Selecciona template (sin entender la diferencia)
6. Le da "Guardar y construir informe"
7. Wizard de 4 pasos: tipo → sesiones → template → modo de edicion
8. Segun el modo elegido:
   a) Pipeline 7 pasos → esperar 30s → revisar todo
   b) Builder interactivo → generar seccion por seccion → confirmar cada una
   c) Living builder → editor vacio → armar manualmente con bloques
9. Exportar a DOCX
```

### Problemas identificados

| # | Problema | Impacto |
|---|---------|---------|
| 1 | Notas y informe son dos momentos separados | Doble esfuerzo mental, doble navegacion |
| 2 | 3 modos de creacion compitiendo | Confusion, decision innecesaria |
| 3 | Templates sin contexto ni explicacion | Profesional no sabe cual elegir ni por que |
| 4 | Wizard de 4 pasos para crear informe | Friccion excesiva para una accion frecuente |
| 5 | IA genera todo de golpe | Profesional desconfia, revisa todo, toma mas tiempo que escribir |
| 6 | IA es reactiva (espera que el usuario pida) | No acompana, no anticipa |
| 7 | RAG en panel lateral separado | Util como referencia pero aislado del flujo de escritura |
| 8 | Gestion de templates es tecnica | Keys snake_case, prompt hints, flags de IA — no es para clinicos |
| 9 | Sin feedback de lo que el sistema puede hacer | Usuario nuevo no entiende las capacidades |

## Flujo propuesto

```
1. Abre paciente
2. Click en "Nueva sesion" o "Documentar sesion"
3. Se abre el EDITOR COPILOTO:
   - El sistema ya sabe que template usar (infiere del contexto)
   - Las secciones aparecen como guias sugeridas
   - El profesional empieza a escribir
   - La IA propone contenido en tiempo real segun lo que escribe
   - Los datos del paciente, historial y RAG aparecen inline cuando son relevantes
   - Validacion continua (no al final)
4. Click en "Finalizar" → exporta DOCX
```

De 9 pasos a 4. De 3 decisiones tecnicas a 0.

## Modelo mental: El profesional como autor

```
HOY:                                   PROPUESTA:

Profesional = Operador                 Profesional = Autor
- Alimenta una maquina con datos       - Escribe su informe
- Espera que la maquina produzca        - La IA le sugiere mientras escribe
- Revisa lo que la maquina hizo         - El texto es suyo, mejorado por IA
- El informe "suena a maquina"          - El informe suena a el/ella

IA = Generador                         IA = Copiloto
- Produce el informe completo           - Sugiere completar frases
- El profesional valida                 - Trae datos relevantes cuando hacen falta
- Si falla, no hay informe              - Propone secciones, no impone
                                        - Si falla, el profesional sigue escribiendo
```

## Metricas de exito

| Metrica | Hoy (estimado) | Objetivo |
|---------|----------------|----------|
| Tiempo para documentar 1 sesion | 15-25 min (notas + esperar + revisar) | 8-12 min |
| Pasos/clicks para iniciar informe | 7-10 | 2-3 |
| % de texto que el profesional reescribe | ~40-60% (desconfianza) | <15% |
| Tasa de abandono del builder | Alta (3 modos confusos) | N/A (1 solo flujo) |
| Uso de funciones AI inline | Bajo (hay que descubrirlas) | Alto (aparecen solas) |
| Satisfaccion NPS | No medido | >7/10 |

## Restricciones de diseno

1. **No romper lo que funciona** — El export DOCX, el audit log, la encriptacion, el multi-tenant siguen igual
2. **Reutilizar infraestructura** — TipTap, SignalR, RAG, InlineAiService ya existen
3. **Backwards compatible** — Informes ya generados siguen accesibles y editables
4. **Offline-first thinking** — Si la IA no responde, el editor funciona como editor normal
5. **Mobile-aware** — El editor debe funcionar en tablet (profesionales documentan entre sesiones)
