-- seed-templates.sql -- Plantillas de ejemplo para desarrollo
-- Run: docker exec -i reportai-db psql -U reportai -d reportai < scripts/seed-templates.sql
-- Requiere: seed-demo.sql ejecutado previamente (tenant a0000000-...)

-- 1. Informe de sesion TO
INSERT INTO templates (id, tenant_id, name, report_type, specialty_tags, version, is_current, sections, active, created_by)
VALUES (
    'c0000000-0000-0000-0000-000000000001',
    'a0000000-0000-0000-0000-000000000001',
    'Informe de sesion TO',
    'session',
    ARRAY['terapia_ocupacional'],
    1,
    TRUE,
    '{
        "sections": [
            {"key": "datos_paciente", "title": "Datos del paciente", "required": true, "ai_generated": false, "requires_confirmation": false, "prompt_hint": null},
            {"key": "contextualizacion", "title": "Contextualizacion", "required": true, "ai_generated": true, "requires_confirmation": true, "prompt_hint": "Describir brevemente el contexto del paciente y motivo de la sesion"},
            {"key": "objetivos_trabajados", "title": "Objetivos trabajados", "required": true, "ai_generated": true, "requires_confirmation": true, "prompt_hint": "Listar y describir los objetivos terapeuticos abordados en la sesion"},
            {"key": "observaciones_clinicas", "title": "Observaciones clinicas", "required": true, "ai_generated": true, "requires_confirmation": true, "prompt_hint": "Observaciones del desempeno del paciente durante la sesion"},
            {"key": "resultados_evaluacion", "title": "Resultados de evaluacion", "required": false, "ai_generated": false, "requires_confirmation": false, "prompt_hint": null},
            {"key": "interpretacion_clinica", "title": "Interpretacion clinica", "required": true, "ai_generated": true, "requires_confirmation": true, "prompt_hint": "Interpretar los resultados y observaciones desde la perspectiva de terapia ocupacional"},
            {"key": "indicaciones", "title": "Indicaciones", "required": true, "ai_generated": true, "requires_confirmation": true, "prompt_hint": "Indicaciones para el paciente, familia y equipo para continuar el trabajo terapeutico"}
        ]
    }'::jsonb,
    TRUE,
    'b0000000-0000-0000-0000-000000000001'
) ON CONFLICT (id) DO NOTHING;

-- 2. Evaluacion inicial TO
INSERT INTO templates (id, tenant_id, name, report_type, specialty_tags, version, is_current, sections, active, created_by)
VALUES (
    'c0000000-0000-0000-0000-000000000002',
    'a0000000-0000-0000-0000-000000000001',
    'Evaluacion inicial TO',
    'evaluation',
    ARRAY['terapia_ocupacional'],
    1,
    TRUE,
    '{
        "sections": [
            {"key": "datos_paciente", "title": "Datos del paciente", "required": true, "ai_generated": false, "requires_confirmation": false, "prompt_hint": null},
            {"key": "motivo_consulta", "title": "Motivo de consulta", "required": true, "ai_generated": true, "requires_confirmation": true, "prompt_hint": "Describir el motivo de consulta y derivacion del paciente"},
            {"key": "antecedentes", "title": "Antecedentes", "required": true, "ai_generated": true, "requires_confirmation": true, "prompt_hint": "Antecedentes medicos, familiares y ocupacionales relevantes"},
            {"key": "evaluacion_funcional", "title": "Evaluacion funcional", "required": true, "ai_generated": true, "requires_confirmation": true, "prompt_hint": "Describir la evaluacion funcional realizada, incluyendo AVD, componentes motores, sensoriales y cognitivos"},
            {"key": "resultados_instrumentos", "title": "Resultados de instrumentos", "required": false, "ai_generated": false, "requires_confirmation": false, "prompt_hint": null},
            {"key": "impresion_diagnostica", "title": "Impresion diagnostica", "required": true, "ai_generated": true, "requires_confirmation": true, "prompt_hint": "Impresion diagnostica desde terapia ocupacional basada en la evaluacion realizada"},
            {"key": "plan_tratamiento", "title": "Plan de tratamiento", "required": true, "ai_generated": true, "requires_confirmation": true, "prompt_hint": "Plan de tratamiento con objetivos a corto, mediano y largo plazo"}
        ]
    }'::jsonb,
    TRUE,
    'b0000000-0000-0000-0000-000000000001'
) ON CONFLICT (id) DO NOTHING;

-- 3. Informe de progreso
INSERT INTO templates (id, tenant_id, name, report_type, specialty_tags, version, is_current, sections, active, created_by)
VALUES (
    'c0000000-0000-0000-0000-000000000003',
    'a0000000-0000-0000-0000-000000000001',
    'Informe de progreso',
    'progress',
    ARRAY['terapia_ocupacional', 'neurologia'],
    1,
    TRUE,
    '{
        "sections": [
            {"key": "datos_paciente", "title": "Datos del paciente", "required": true, "ai_generated": false, "requires_confirmation": false, "prompt_hint": null},
            {"key": "periodo_evaluado", "title": "Periodo evaluado", "required": true, "ai_generated": false, "requires_confirmation": false, "prompt_hint": null},
            {"key": "estado_objetivos", "title": "Estado de objetivos", "required": true, "ai_generated": true, "requires_confirmation": true, "prompt_hint": "Describir el estado de cumplimiento de los objetivos terapeuticos planteados"},
            {"key": "avances_funcionales", "title": "Avances funcionales", "required": true, "ai_generated": true, "requires_confirmation": true, "prompt_hint": "Describir los avances funcionales observados en el periodo evaluado"},
            {"key": "resultados_comparativos", "title": "Resultados comparativos", "required": false, "ai_generated": false, "requires_confirmation": false, "prompt_hint": null},
            {"key": "conclusiones", "title": "Conclusiones", "required": true, "ai_generated": true, "requires_confirmation": true, "prompt_hint": "Conclusiones sobre el progreso del paciente y proyecciones"},
            {"key": "recomendaciones", "title": "Recomendaciones", "required": true, "ai_generated": true, "requires_confirmation": true, "prompt_hint": "Recomendaciones para el siguiente periodo de tratamiento"}
        ]
    }'::jsonb,
    TRUE,
    'b0000000-0000-0000-0000-000000000001'
) ON CONFLICT (id) DO NOTHING;
