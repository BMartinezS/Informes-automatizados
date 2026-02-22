# BUSINESS.md — Modelo de Negocio, Pricing y ROI

## Propuesta de Valor

Reducir el tiempo de generación de informes profesionales de 30-45 minutos a 5-10 minutos, manteniendo calidad clínica a través de revisión obligatoria del profesional.

## Mercado Objetivo

### Vertical primaria: Salud (neurorehabilitación)
- Centros de neurología, neurorehabilitación, neurodesarrollo
- Clínicas de terapia ocupacional, fonoaudiología, kinesiología
- Consultas de psicología y neuropsicología

### Verticales secundarias (expansión futura)
- Educación especial (equipos PIE, decreto 170)
- Legal (informes periciales)
- Trabajo social (SENAME, SERNAMEG, municipios)
- Consultoría y auditoría

## Pricing

### Plan Clínica (6-20 profesionales)

| Concepto | Precio |
|----------|--------|
| Setup y onboarding (único) | $800.000 CLP (~$850 USD) |
| Suscripción mensual por profesional | $12.000 CLP (~$13 USD) |
| Templates adicionales (sobre el límite anual de 5) | $50.000 CLP c/u |
| Descuento pago semestral anticipado | 10% |

### Incluido por profesional
- Hasta 100 informes/mes
- Dictado por audio ilimitado
- Historial y contexto acumulativo (RAG)
- Exportación Word y PDF ilimitada
- Soporte por chat en horario hábil

### Incluido por centro
- Panel de administración
- Métricas de uso y productividad
- Alertas de calidad (automation bias)
- Hasta 5 templates adicionales/año
- Backup y exportación de datos

### Planes futuros
| Plan | Profesionales | Precio/prof | Diferenciador |
|------|--------------|-------------|---------------|
| Individual | 1 | $18.000 CLP | Para consultores independientes |
| Básico | 2-5 | $15.000 CLP | Para consultas pequeñas |
| Clínica | 6-20 | $12.000 CLP | Para centros medianos |
| Enterprise | 20+ | Negociable | Modo anonimizado, SLA, API |

## Caso NeuroIni (primer cliente)

### ROI Estimado

| Métrica | Sin producto | Con producto |
|---------|-------------|-------------|
| Horas/mes en informes | 80 hrs | 20 hrs |
| Costo en tiempo profesional ($30.000/hr) | $2.400.000 | $600.000 |
| Costo del producto | $0 | $210.667 |
| **Costo total** | **$2.400.000** | **$810.667** |
| **Ahorro mensual** | | **$1.589.333** |
| **Ahorro anual** | | **$19.072.000** |
| **ROI** | | **~8.5x** |

Supuestos: 12 profesionales, 3 informes/semana c/u, 40 min promedio actual, 10 min con producto.

### Presupuesto NeuroIni

```
Piloto (2 semanas):         $0
Setup (único):              $800.000 CLP
Mes 1:                      $144.000 CLP (12 × $12.000)
Mes 2 en adelante:          $144.000 CLP/mes

Inversión primer año:       $2.528.000 CLP
Equivalente mensual:        $210.667 CLP/mes
```

## Estructura de Costos

### Por informe generado

| Componente | Costo |
|-----------|-------|
| Haiku (pasos 2, 7) | ~$0.003 |
| Sonnet (pasos 4, 5) | ~$0.040 |
| Whisper (si audio, ~3 min) | ~$0.018 |
| Embeddings | ~$0.001 |
| **Total por informe** | **~$0.055 USD** |

### Infraestructura mensual

| Componente | Costo | Nota |
|-----------|-------|------|
| PostgreSQL (managed) | $30 USD | Compartido entre tenants |
| Redis | $15 USD | Compartido |
| App server | $25 USD | Compartido |
| S3 storage | $5 USD | Crece lento |
| **Total infra** | **~$75 USD** | Se diluye con más clientes |

### Márgenes por número de clientes

| Clientes | Ingreso mensual | Costo mensual | Ganancia | Margen |
|----------|----------------|---------------|----------|--------|
| 1 | $144.000 | $82.400 | $61.600 | 43% |
| 3 | $432.000 | $105.200 | $326.800 | 76% |
| 5 | $720.000 | $128.000 | $592.000 | 82% |
| 10 | $1.440.000 | $214.000 | $1.226.000 | 85% |
| 20 | $2.880.000 | $350.000 | $2.530.000 | 88% |

## Estrategia de Expansión

### Fase 1 (meses 1-6): Neurorehabilitación
- NeuroIni como primer cliente y caso de éxito
- 3-5 clientes adicionales en la misma vertical
- Meta: 5 clientes, producto estable

### Fase 2 (meses 6-12): Salud general
- Psicología clínica y fonoaudiología
- 80% del producto reutilizable, solo configuración nueva
- Meta: 15-20 clientes

### Fase 3 (meses 12-18): Educación
- Equipos PIE (mercado masivo, decreto 170)
- Partnership con redes de colegios
- Meta: 30+ clientes

### Fase 4 (meses 18-24): Verticales no-salud
- Legal (peritajes), trabajo social, consultoría
- Meta: 50+ clientes

## Condiciones Contractuales

- Contrato mínimo: 6 meses después del piloto
- Pago mensual, sin permanencia después de 6 meses
- Profesionales ajustables mes a mes
- Datos exportables en cualquier momento
- Al cancelar: datos disponibles 30 días, eliminados día 60
