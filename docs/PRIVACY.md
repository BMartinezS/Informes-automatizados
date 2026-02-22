# PRIVACY.md — Política de Privacidad, Seguridad y Cumplimiento

## Normativa Aplicable (Chile)

- **Ley 19.628** — Protección de datos personales
- **Ley 20.584** — Derechos y deberes del paciente (acceso, confidencialidad)
- **Ley 20.285** — Acceso a información pública (aplicable si el centro es público)
- **Ley 19.799** — Firma electrónica

## Clasificación de Datos

| Dato | Sensibilidad | Encriptación | Almacenamiento |
|------|-------------|-------------|----------------|
| Nombre paciente | Alta | AES-256 (BYTEA) | encrypted_name |
| RUT paciente | Alta | AES-256 (BYTEA) | encrypted_rut |
| Notas de sesión | Alta | AES-256 (BYTEA) | raw_notes |
| Transcripciones | Alta | AES-256 (BYTEA) | transcription |
| Contexto clínico | Alta | AES-256 (BYTEA) | encrypted_context_notes |
| Diagnóstico | Media | Texto plano | diagnosis_primary (necesario para filtros) |
| Edad / fecha nac. | Media | Texto plano | birth_date (necesario para cálculos) |
| Iniciales | Baja | Texto plano | initials (no identificable por sí solo) |
| Código paciente | Baja | Texto plano | code (identificador interno) |
| Puntajes instrumentos | Media | JSONB (no encriptado) | scores (datos clínicos sin identificación) |

## Encriptación

### Encriptación en Reposo
- Campos sensibles: AES-256-GCM a nivel de aplicación
- Llave maestra: variable de entorno (dev) / AWS KMS (producción)
- Data Encryption Key (DEK) derivada por tenant
- DEK cacheada en memoria del servidor por 5 min (reducir round-trips a KMS)
- Cache invalidado al cerrar sesión o por timeout

### Encriptación en Tránsito
- TLS 1.3 para todas las comunicaciones
- HTTPS obligatorio (HSTS habilitado)
- WebSocket sobre WSS

### Búsqueda Segura
- HMAC-SHA256 de trigramas del nombre para búsqueda parcial sin desencriptar
- No es posible reconstruir el nombre desde los trigramas HMAC

## Procesamiento con IA (LLM)

### Modo Cloud (por defecto)
- Notas se envían a API de Anthropic para generación
- Anthropic NO entrena con datos enviados por API
- Retención cero configurable en la API
- Datos en tránsito encriptados (TLS 1.3)
- Solo se envía contenido clínico, nunca datos identificables del paciente
  - Se envían iniciales, no nombre completo
  - No se envía RUT
  - Diagnóstico y edad sí se envían (necesarios para contexto clínico)

### Modo Anonimizado (upgrade)
- Preproceso antes del envío reemplaza datos identificables por tokens
- Mapa de tokens temporal en memoria (no persistido)
- API nunca ve: nombres, RUT, fechas de nacimiento exactas, direcciones
- Post-proceso re-inserta datos reales en el documento final
- Premium: costo adicional por la complejidad del proceso

## Control de Acceso

### Principio de Mínimo Privilegio
- Cada profesional solo ve pacientes asignados (tabla patient_professionals)
- Admin ve métricas agregadas, NO contenido clínico de informes
- Clinical director ve informes de todos los profesionales de su especialidad
- El equipo del proveedor (tu equipo) NO accede a datos clínicos sin autorización explícita

### Roles y Permisos

| Acción | Professional | Admin | Clinical Director |
|--------|-------------|-------|-------------------|
| Ver sus pacientes | ✅ | ❌ | ✅ (su especialidad) |
| Crear sesión/informe | ✅ | ❌ | ✅ |
| Ver informes de otros | ❌ | ❌ | ✅ (solo lectura) |
| Gestionar profesionales | ❌ | ✅ | ❌ |
| Gestionar templates | ❌ | ✅ | ✅ |
| Ver métricas agregadas | ❌ | ✅ | ✅ |
| Ver alertas | ❌ | ✅ | ✅ |
| Configurar tenant | ❌ | ✅ | ❌ |

## Audit Log

Todas las acciones sobre datos de pacientes se registran en la tabla `audit_log` (append-only, nunca se modifica ni elimina).

Registros incluyen: quién, qué acción, sobre qué entidad, cuándo, desde qué IP.

Retención: 2 años activos, luego cold storage. Nunca se eliminan durante vigencia del contrato.

## Audio

- Audio se transcribe inmediatamente después del upload
- Audio original se elimina del servidor en 24 horas (job diario)
- Solo se persiste la transcripción revisada por el profesional
- Configuración de retención de audio ajustable por tenant

## Backups

### Diario
- pg_dump completo → S3 encriptado
- Retención: 30 días rolling
- Verificación: restore automático a instancia de test (semanal)

### Por Tenant (bajo demanda)
- Export de todas las tablas filtradas por tenant_id
- Formato: SQL dump + archivos adjuntos en ZIP encriptado
- Disponible para: data portability, migración, disaster recovery

### Al Cancelar Servicio
- Export final generado automáticamente
- 30 días para descargar
- Día 31: soft delete
- Día 60: hard delete
- Día 90: eliminación de backups que contengan datos del tenant

## Respuesta a Incidentes

1. Detección: monitoring automatizado + alertas
2. Contención: aislar el tenant o componente afectado
3. Notificación: informar al centro afectado dentro de 24 horas
4. Investigación: audit log para determinar alcance
5. Remediación: parchar vulnerabilidad, rotar credenciales
6. Post-mortem: documentar y prevenir recurrencia

## Logging Seguro

- NUNCA loggear datos de pacientes (nombres, RUT, notas clínicas)
- Loggear solo: IDs, acciones, timestamps, errores técnicos
- Logs en formato estructurado (JSON) via Serilog
- Logs centralizados (producción: CloudWatch o equivalente)
- Retención de logs: 90 días
