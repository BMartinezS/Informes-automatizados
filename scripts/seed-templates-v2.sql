-- Seed: System templates for smart template inference
-- Uses tenant_id = '00000000-0000-0000-0000-000000000000' (sentinel) for system templates
-- Idempotent: uses ON CONFLICT

INSERT INTO templates (id, tenant_id, name, report_type, specialty_tags, version, parent_template_id, is_current, sections, active, created_at, is_system_template, description, auto_select_rules, example_preview)
VALUES
  (
    'a0000000-0000-0000-0000-000000000001',
    '00000000-0000-0000-0000-000000000000',
    'Informe de sesion TO',
    'session',
    ARRAY['terapia_ocupacional'],
    1,
    NULL,
    TRUE,
    '{"sections":[{"key":"datos_sesion","title":"Datos de la sesion","required":true,"ai_generated":false,"requires_confirmation":false,"prompt_hint":null},{"key":"objetivos_trabajados","title":"Objetivos trabajados","required":true,"ai_generated":true,"requires_confirmation":true,"prompt_hint":"Listar los objetivos terapeuticos abordados en la sesion"},{"key":"actividades_realizadas","title":"Actividades realizadas","required":true,"ai_generated":true,"requires_confirmation":true,"prompt_hint":"Describir las actividades y tecnicas utilizadas"},{"key":"respuesta_paciente","title":"Respuesta del paciente","required":true,"ai_generated":true,"requires_confirmation":true,"prompt_hint":"Analizar la respuesta y participacion del paciente"},{"key":"observaciones","title":"Observaciones","required":false,"ai_generated":true,"requires_confirmation":true,"prompt_hint":"Observaciones clinicas relevantes"},{"key":"plan_siguiente","title":"Plan para siguiente sesion","required":false,"ai_generated":true,"requires_confirmation":true,"prompt_hint":"Planificacion para la proxima sesion"}]}'::jsonb,
    TRUE,
    NOW(),
    TRUE,
    'Informe estandar para registrar una sesion de terapia ocupacional. Incluye objetivos, actividades, respuesta del paciente y plan de seguimiento.',
    '{"conditions":[{"field":"patient_status","operator":"eq","value":"active"},{"field":"session_count","operator":"gte","value":2},{"field":"professional_specialty","operator":"in","value":["terapia_ocupacional","OT"]}],"priority":8}'::jsonb,
    'INFORME DE SESION - TERAPIA OCUPACIONAL

Fecha: 15/01/2026 | Sesion #12
Paciente: J.P.M. | Terapeuta: Dra. Martinez

OBJETIVOS TRABAJADOS
- Mejorar coordinacion bimanual en actividades de la vida diaria
- Fortalecer prension palmar en mano derecha

ACTIVIDADES REALIZADAS
- Ejercicios de manipulacion de objetos pequenos (cuentas, botones)
- Practica de vestido con adaptaciones

RESPUESTA DEL PACIENTE
Paciente mostro buena disposicion y motivacion. Se observo mejoria en la fluidez de movimientos bimanuales respecto a sesion anterior.

PLAN SIGUIENTE SESION
Continuar con ejercicios de coordinacion bimanual. Incorporar actividades de cocina simple.'
  ),
  (
    'a0000000-0000-0000-0000-000000000002',
    '00000000-0000-0000-0000-000000000000',
    'Evaluacion inicial TO',
    'evaluation',
    ARRAY['terapia_ocupacional'],
    1,
    NULL,
    TRUE,
    '{"sections":[{"key":"datos_paciente","title":"Datos del paciente","required":true,"ai_generated":false,"requires_confirmation":false,"prompt_hint":null},{"key":"motivo_consulta","title":"Motivo de consulta","required":true,"ai_generated":true,"requires_confirmation":true,"prompt_hint":"Describir el motivo de derivacion y consulta"},{"key":"antecedentes","title":"Antecedentes relevantes","required":true,"ai_generated":true,"requires_confirmation":true,"prompt_hint":"Antecedentes medicos, quirurgicos y de rehabilitacion relevantes"},{"key":"evaluacion_funcional","title":"Evaluacion funcional","required":true,"ai_generated":true,"requires_confirmation":true,"prompt_hint":"Resultados de la evaluacion funcional: AVD, AVDI, movilidad"},{"key":"instrumentos_aplicados","title":"Instrumentos aplicados","required":true,"ai_generated":false,"requires_confirmation":false,"prompt_hint":null},{"key":"resultados","title":"Resultados e interpretacion","required":true,"ai_generated":true,"requires_confirmation":true,"prompt_hint":"Interpretar resultados de instrumentos y evaluacion clinica"},{"key":"diagnostico_to","title":"Diagnostico de terapia ocupacional","required":true,"ai_generated":true,"requires_confirmation":true,"prompt_hint":"Diagnostico ocupacional basado en la evaluacion"},{"key":"plan_intervencion","title":"Plan de intervencion","required":true,"ai_generated":true,"requires_confirmation":true,"prompt_hint":"Objetivos y plan de intervencion terapeutica"}]}'::jsonb,
    TRUE,
    NOW(),
    TRUE,
    'Informe de evaluacion inicial completa para terapia ocupacional. Ideal para el primer contacto con un nuevo paciente.',
    '{"conditions":[{"field":"session_count","operator":"lte","value":1},{"field":"has_prior_reports_of_type","operator":"neq","value":"evaluation"},{"field":"professional_specialty","operator":"in","value":["terapia_ocupacional","OT"]}],"priority":10}'::jsonb,
    'INFORME DE EVALUACION INICIAL - TERAPIA OCUPACIONAL

Fecha: 03/01/2026
Paciente: M.R.S. (67 anos) | Terapeuta: Dra. Martinez

MOTIVO DE CONSULTA
Derivado por neurologia tras ACV isquemico hemisferio izquierdo (noviembre 2025). Presenta hemiparesia derecha con compromiso funcional en AVD.

EVALUACION FUNCIONAL
- Barthel: 60/100 (dependencia moderada)
- Movilidad activa MSD limitada, fuerza 3/5 proximal
- Dificultad en alimentacion, vestido y aseo personal

DIAGNOSTICO TO
Deficit en desempeno ocupacional en areas de autocuidado y productividad, secundario a hemiparesia derecha post-ACV.

PLAN DE INTERVENCION
12 sesiones (2x/semana). Objetivos: independencia en AVD basicas, reentrenamiento de MSD, adaptaciones compensatorias.'
  ),
  (
    'a0000000-0000-0000-0000-000000000003',
    '00000000-0000-0000-0000-000000000000',
    'Informe de progreso TO',
    'progress',
    ARRAY['terapia_ocupacional'],
    1,
    NULL,
    TRUE,
    '{"sections":[{"key":"datos_generales","title":"Datos generales","required":true,"ai_generated":false,"requires_confirmation":false,"prompt_hint":null},{"key":"periodo_evaluado","title":"Periodo evaluado","required":true,"ai_generated":false,"requires_confirmation":false,"prompt_hint":null},{"key":"objetivos_planteados","title":"Objetivos planteados","required":true,"ai_generated":true,"requires_confirmation":true,"prompt_hint":"Listar los objetivos del plan de intervencion"},{"key":"avances","title":"Avances y logros","required":true,"ai_generated":true,"requires_confirmation":true,"prompt_hint":"Describir los avances observados en cada objetivo"},{"key":"areas_dificultad","title":"Areas de dificultad","required":true,"ai_generated":true,"requires_confirmation":true,"prompt_hint":"Identificar areas donde persisten dificultades"},{"key":"comparativa","title":"Comparativa con evaluacion anterior","required":false,"ai_generated":true,"requires_confirmation":true,"prompt_hint":"Comparar resultados actuales con evaluacion previa"},{"key":"recomendaciones","title":"Recomendaciones","required":true,"ai_generated":true,"requires_confirmation":true,"prompt_hint":"Recomendaciones para continuidad del tratamiento"}]}'::jsonb,
    TRUE,
    NOW(),
    TRUE,
    'Informe de progreso para documentar avances del paciente durante un periodo de intervencion. Util para reevaluaciones periodicas.',
    '{"conditions":[{"field":"patient_status","operator":"eq","value":"active"},{"field":"session_count","operator":"gte","value":8},{"field":"professional_specialty","operator":"in","value":["terapia_ocupacional","OT"]}],"priority":6}'::jsonb,
    'INFORME DE PROGRESO - TERAPIA OCUPACIONAL

Periodo: Enero - Febrero 2026 (8 sesiones)
Paciente: M.R.S. | Terapeuta: Dra. Martinez

OBJETIVOS PLANTEADOS
1. Independencia en alimentacion
2. Asistencia minima en vestido tren superior
3. Mejorar prension en MSD

AVANCES Y LOGROS
- Alimentacion: logra independencia con adaptaciones (cubiertos engrosados)
- Vestido: requiere asistencia minima, mejoria significativa
- Prension: mejora de fuerza a 4/5 proximal

RECOMENDACIONES
Continuar intervencion 8 sesiones adicionales. Incorporar actividades de cocina y manejo del hogar.'
  ),
  (
    'a0000000-0000-0000-0000-000000000004',
    '00000000-0000-0000-0000-000000000000',
    'Informe de alta TO',
    'discharge',
    ARRAY['terapia_ocupacional'],
    1,
    NULL,
    TRUE,
    '{"sections":[{"key":"datos_generales","title":"Datos generales","required":true,"ai_generated":false,"requires_confirmation":false,"prompt_hint":null},{"key":"resumen_intervencion","title":"Resumen de intervencion","required":true,"ai_generated":true,"requires_confirmation":true,"prompt_hint":"Resumen del proceso de intervencion: duracion, frecuencia, enfoques"},{"key":"estado_inicial","title":"Estado al ingreso","required":true,"ai_generated":true,"requires_confirmation":true,"prompt_hint":"Descripcion del estado funcional al inicio del tratamiento"},{"key":"estado_actual","title":"Estado al alta","required":true,"ai_generated":true,"requires_confirmation":true,"prompt_hint":"Descripcion del estado funcional actual al momento del alta"},{"key":"logros","title":"Logros alcanzados","required":true,"ai_generated":true,"requires_confirmation":true,"prompt_hint":"Logros funcionales alcanzados durante la intervencion"},{"key":"motivo_alta","title":"Motivo del alta","required":true,"ai_generated":false,"requires_confirmation":false,"prompt_hint":null},{"key":"recomendaciones_alta","title":"Recomendaciones al alta","required":true,"ai_generated":true,"requires_confirmation":true,"prompt_hint":"Recomendaciones para el paciente y familia post-alta"}]}'::jsonb,
    TRUE,
    NOW(),
    TRUE,
    'Informe de alta para documentar el cierre del proceso terapeutico. Resume la intervencion, logros y recomendaciones post-alta.',
    '{"conditions":[{"field":"patient_status","operator":"eq","value":"discharged"},{"field":"professional_specialty","operator":"in","value":["terapia_ocupacional","OT"]}],"priority":10}'::jsonb,
    'INFORME DE ALTA - TERAPIA OCUPACIONAL

Fecha alta: 28/02/2026
Paciente: M.R.S. | Terapeuta: Dra. Martinez
Total sesiones: 24 (3 meses)

ESTADO AL INGRESO
Dependencia moderada (Barthel 60/100). Hemiparesia derecha post-ACV con compromiso funcional severo en AVD.

ESTADO AL ALTA
Independencia modificada (Barthel 85/100). Independiente en alimentacion, aseo y vestido con adaptaciones minimas.

LOGROS ALCANZADOS
- Independencia en AVD basicas con adaptaciones
- Fuerza MSD 4+/5 proximal
- Reintegracion a actividades de cocina simple

RECOMENDACIONES
Programa de ejercicios domiciliarios. Control en 3 meses. Mantener adaptaciones en el hogar.'
  )
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  report_type = EXCLUDED.report_type,
  specialty_tags = EXCLUDED.specialty_tags,
  sections = EXCLUDED.sections,
  is_system_template = EXCLUDED.is_system_template,
  description = EXCLUDED.description,
  auto_select_rules = EXCLUDED.auto_select_rules,
  example_preview = EXCLUDED.example_preview,
  active = EXCLUDED.active;
