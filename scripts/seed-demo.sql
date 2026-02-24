-- seed-demo.sql — Datos de demo para desarrollo
-- Run: docker exec -i reportai-db psql -U reportai -d reportai < scripts/seed-demo.sql

-- ═══════════════════════════════════════════════════════════
-- TENANT
-- ═══════════════════════════════════════════════════════════

INSERT INTO tenants (id, name, legal_name, plan, active)
VALUES (
    'a0000000-0000-0000-0000-000000000001',
    'NeuroIni Demo',
    'Instituto Neurociencias e Investigación SpA',
    'clinic',
    TRUE
) ON CONFLICT (id) DO NOTHING;

-- ═══════════════════════════════════════════════════════════
-- PROFESIONALES (password: Demo1234!)
-- ═══════════════════════════════════════════════════════════

INSERT INTO professionals (id, tenant_id, name, email, password_hash, specialty, role, active, onboarding_completed)
VALUES
  ('b0000000-0000-0000-0000-000000000001',
   'a0000000-0000-0000-0000-000000000001',
   'Dr. Demo Admin', 'admin@neuroini.cl',
   '$2a$11$YoY3PKkSVgYpGo7enUXSAuQMPvE3T6ScrtJHi8FAWCp2HBq7lg9f6',
   'neurologist', 'admin', TRUE, TRUE),
  ('b0000000-0000-0000-0000-000000000002',
   'a0000000-0000-0000-0000-000000000001',
   'Lic. María González', 'maria@neuroini.cl',
   '$2a$11$YoY3PKkSVgYpGo7enUXSAuQMPvE3T6ScrtJHi8FAWCp2HBq7lg9f6',
   'OT', 'professional', TRUE, TRUE)
ON CONFLICT DO NOTHING;

-- ═══════════════════════════════════════════════════════════
-- PACIENTES
-- ═══════════════════════════════════════════════════════════

INSERT INTO patients (id, tenant_id, code, initials, birth_date, diagnosis_primary, diagnosis_secondary, referral_source, status, intake_date, created_at)
VALUES
  ('c0000000-0000-0000-0000-000000000001',
   'a0000000-0000-0000-0000-000000000001',
   'PAC-001', 'J.P.', '2015-03-12',
   'Trastorno del espectro autista (TEA)',
   'Retraso del desarrollo psicomotor',
   'Neurología infantil',
   'active', '2025-06-01', NOW()),
  ('c0000000-0000-0000-0000-000000000002',
   'a0000000-0000-0000-0000-000000000001',
   'PAC-002', 'M.R.', '2010-08-25',
   'Discapacidad intelectual leve',
   NULL,
   'Pediatría',
   'active', '2025-07-15', NOW()),
  ('c0000000-0000-0000-0000-000000000003',
   'a0000000-0000-0000-0000-000000000001',
   'PAC-003', 'L.S.', '1978-11-02',
   'ACV isquémico - hemiparesia derecha',
   'Hipertensión arterial',
   'Neurología',
   'active', '2025-08-10', NOW())
ON CONFLICT (id) DO NOTHING;

-- ═══════════════════════════════════════════════════════════
-- ASIGNACIONES PROFESIONAL-PACIENTE
-- ═══════════════════════════════════════════════════════════

INSERT INTO patient_professionals (id, patient_id, professional_id, relationship, since, active, created_at)
VALUES
  ('f0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000002', 'primary', '2025-06-01', TRUE, NOW()),
  ('f0000000-0000-0000-0000-000000000002', 'c0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000002', 'primary', '2025-07-15', TRUE, NOW()),
  ('f0000000-0000-0000-0000-000000000003', 'c0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000001', 'primary', '2025-08-10', TRUE, NOW())
ON CONFLICT DO NOTHING;

-- ═══════════════════════════════════════════════════════════
-- PLANES DE INTERVENCION
-- ═══════════════════════════════════════════════════════════

INSERT INTO intervention_plans (id, tenant_id, patient_id, professional_id, plan_type, theoretical_framework, start_date, review_date, status, created_at)
VALUES
  -- PAC-001: Plan inicial TEA
  ('a1000000-0000-0000-0000-000000000001',
   'a0000000-0000-0000-0000-000000000001',
   'c0000000-0000-0000-0000-000000000001',
   'b0000000-0000-0000-0000-000000000002',
   'initial', 'Integración sensorial + MOHO',
   '2025-06-15', '2025-09-15', 'active', NOW()),
  -- PAC-003: Plan inicial ACV
  ('a1000000-0000-0000-0000-000000000002',
   'a0000000-0000-0000-0000-000000000001',
   'c0000000-0000-0000-0000-000000000003',
   'b0000000-0000-0000-0000-000000000001',
   'initial', 'Neurorrehabilitación funcional',
   '2025-08-20', '2025-11-20', 'active', NOW())
ON CONFLICT (id) DO NOTHING;

-- ═══════════════════════════════════════════════════════════
-- OBJETIVOS TERAPEUTICOS
-- ═══════════════════════════════════════════════════════════

INSERT INTO objectives (id, tenant_id, plan_id, parent_objective_id, type, description, indicator, status, target_date, created_at)
VALUES
  -- PAC-001 objectives
  ('a2000000-0000-0000-0000-000000000001',
   'a0000000-0000-0000-0000-000000000001',
   'a1000000-0000-0000-0000-000000000001', NULL,
   'long_term',
   'Mejorar la participación en actividades de la vida diaria con autonomía',
   'Barthel >= 90',
   'active', '2025-12-15', NOW()),
  ('a2000000-0000-0000-0000-000000000002',
   'a0000000-0000-0000-0000-000000000001',
   'a1000000-0000-0000-0000-000000000001',
   'a2000000-0000-0000-0000-000000000001',
   'short_term',
   'Tolerar texturas variadas durante la alimentación sin rechazo',
   'Acepta 3+ texturas en 3 sesiones consecutivas',
   'active', '2025-09-15', NOW()),
  ('a2000000-0000-0000-0000-000000000003',
   'a0000000-0000-0000-0000-000000000001',
   'a1000000-0000-0000-0000-000000000001',
   'a2000000-0000-0000-0000-000000000001',
   'short_term',
   'Mejorar coordinación bimanual en actividades de mesa',
   'Realiza 3+ actividades bimanuales sin asistencia',
   'active', '2025-09-15', NOW()),
  ('a2000000-0000-0000-0000-000000000004',
   'a0000000-0000-0000-0000-000000000001',
   'a1000000-0000-0000-0000-000000000001', NULL,
   'transversal',
   'Desarrollar habilidades de interacción social en contexto terapéutico',
   'ACIS >= 3 en ítems de relaciones',
   'active', '2025-12-15', NOW()),
  -- PAC-003 objectives
  ('a2000000-0000-0000-0000-000000000005',
   'a0000000-0000-0000-0000-000000000001',
   'a1000000-0000-0000-0000-000000000002', NULL,
   'long_term',
   'Alcanzar independencia funcional en actividades de autocuidado',
   'FIM motor >= 80',
   'active', '2025-11-20', NOW()),
  ('a2000000-0000-0000-0000-000000000006',
   'a0000000-0000-0000-0000-000000000001',
   'a1000000-0000-0000-0000-000000000002',
   'a2000000-0000-0000-0000-000000000005',
   'short_term',
   'Lograr alimentación independiente con adaptaciones',
   'Come con cubiertos adaptados sin asistencia',
   'active', '2025-09-20', NOW()),
  ('a2000000-0000-0000-0000-000000000007',
   'a0000000-0000-0000-0000-000000000001',
   'a1000000-0000-0000-0000-000000000002',
   'a2000000-0000-0000-0000-000000000005',
   'short_term',
   'Mejorar prensión y fuerza en miembro superior derecho',
   'Fuerza 4/5 proximal, logra prensión con objetos medianos',
   'active', '2025-10-20', NOW())
ON CONFLICT (id) DO NOTHING;

-- ═══════════════════════════════════════════════════════════
-- SESIONES
-- ═══════════════════════════════════════════════════════════

INSERT INTO sessions (id, tenant_id, patient_id, professional_id, session_date, session_number, duration_minutes, input_mode, created_at)
VALUES
  -- PAC-001 (J.P.) — 6 sesiones con María
  ('d0000000-0000-0000-0000-000000000001',
   'a0000000-0000-0000-0000-000000000001',
   'c0000000-0000-0000-0000-000000000001',
   'b0000000-0000-0000-0000-000000000002',
   '2025-06-15', 1, 45, 'text', NOW()),
  ('d0000000-0000-0000-0000-000000000002',
   'a0000000-0000-0000-0000-000000000001',
   'c0000000-0000-0000-0000-000000000001',
   'b0000000-0000-0000-0000-000000000002',
   '2025-06-22', 2, 45, 'text', NOW()),
  ('d0000000-0000-0000-0000-000000000003',
   'a0000000-0000-0000-0000-000000000001',
   'c0000000-0000-0000-0000-000000000001',
   'b0000000-0000-0000-0000-000000000002',
   '2025-06-29', 3, 50, 'text', NOW()),
  ('d0000000-0000-0000-0000-000000000004',
   'a0000000-0000-0000-0000-000000000001',
   'c0000000-0000-0000-0000-000000000001',
   'b0000000-0000-0000-0000-000000000002',
   '2025-07-06', 4, 45, 'text', NOW()),
  ('d0000000-0000-0000-0000-000000000005',
   'a0000000-0000-0000-0000-000000000001',
   'c0000000-0000-0000-0000-000000000001',
   'b0000000-0000-0000-0000-000000000002',
   '2025-07-13', 5, 50, 'text', NOW()),
  ('d0000000-0000-0000-0000-000000000006',
   'a0000000-0000-0000-0000-000000000001',
   'c0000000-0000-0000-0000-000000000001',
   'b0000000-0000-0000-0000-000000000002',
   '2025-07-20', 6, 45, 'text', NOW()),
  -- PAC-002 (M.R.) — 3 sesiones con María
  ('d0000000-0000-0000-0000-000000000007',
   'a0000000-0000-0000-0000-000000000001',
   'c0000000-0000-0000-0000-000000000002',
   'b0000000-0000-0000-0000-000000000002',
   '2025-07-20', 1, 40, 'text', NOW()),
  ('d0000000-0000-0000-0000-000000000008',
   'a0000000-0000-0000-0000-000000000001',
   'c0000000-0000-0000-0000-000000000002',
   'b0000000-0000-0000-0000-000000000002',
   '2025-07-27', 2, 45, 'text', NOW()),
  ('d0000000-0000-0000-0000-000000000009',
   'a0000000-0000-0000-0000-000000000001',
   'c0000000-0000-0000-0000-000000000002',
   'b0000000-0000-0000-0000-000000000002',
   '2025-08-03', 3, 40, 'text', NOW()),
  -- PAC-003 (L.S.) — 4 sesiones con Dr. Admin
  ('d0000000-0000-0000-0000-000000000010',
   'a0000000-0000-0000-0000-000000000001',
   'c0000000-0000-0000-0000-000000000003',
   'b0000000-0000-0000-0000-000000000001',
   '2025-08-20', 1, 60, 'text', NOW()),
  ('d0000000-0000-0000-0000-000000000011',
   'a0000000-0000-0000-0000-000000000001',
   'c0000000-0000-0000-0000-000000000003',
   'b0000000-0000-0000-0000-000000000001',
   '2025-08-25', 2, 55, 'text', NOW()),
  ('d0000000-0000-0000-0000-000000000012',
   'a0000000-0000-0000-0000-000000000001',
   'c0000000-0000-0000-0000-000000000003',
   'b0000000-0000-0000-0000-000000000001',
   '2025-08-30', 3, 50, 'text', NOW()),
  ('d0000000-0000-0000-0000-000000000013',
   'a0000000-0000-0000-0000-000000000001',
   'c0000000-0000-0000-0000-000000000003',
   'b0000000-0000-0000-0000-000000000001',
   '2025-09-04', 4, 55, 'text', NOW())
ON CONFLICT (id) DO NOTHING;

-- ═══════════════════════════════════════════════════════════
-- INSTRUMENTOS APLICADOS EN SESIONES
-- ═══════════════════════════════════════════════════════════

INSERT INTO session_instruments (id, session_id, patient_id, instrument_id, scores, observations, created_at)
VALUES
  -- PAC-001 sesión 1: ACIS evaluación inicial
  ('a3000000-0000-0000-0000-000000000001',
   'd0000000-0000-0000-0000-000000000001',
   'c0000000-0000-0000-0000-000000000001',
   'e0000000-0000-0000-0000-000000000001',
   '{"Contacta": 2, "Mira": 1, "Gesticula": 2, "Se orienta": 2, "Articula": 2, "Pregunta": 1, "Habla": 2, "Colabora": 2, "Se adapta": 1, "Respeta": 2, "total": 17}'::jsonb,
   'Evaluación basal. Dificultades marcadas en contacto visual y adaptación a cambios en la rutina.',
   NOW()),
  -- PAC-001 sesión 4: ACIS re-evaluación
  ('a3000000-0000-0000-0000-000000000002',
   'd0000000-0000-0000-0000-000000000004',
   'c0000000-0000-0000-0000-000000000001',
   'e0000000-0000-0000-0000-000000000001',
   '{"Contacta": 3, "Mira": 2, "Gesticula": 2, "Se orienta": 3, "Articula": 2, "Pregunta": 2, "Habla": 2, "Colabora": 3, "Se adapta": 2, "Respeta": 3, "total": 24}'::jsonb,
   'Mejora en contacto y orientación. Mejor colaboración en actividades estructuradas.',
   NOW()),
  -- PAC-003 sesión 1: FIM evaluación inicial
  ('a3000000-0000-0000-0000-000000000003',
   'd0000000-0000-0000-0000-000000000010',
   'c0000000-0000-0000-0000-000000000003',
   'e0000000-0000-0000-0000-000000000002',
   '{"Alimentación": 4, "Arreglo personal": 3, "Baño": 3, "Vestido superior": 3, "Vestido inferior": 2, "Aseo": 4, "Vejiga": 6, "Intestino": 6, "Cama/silla": 4, "WC": 4, "Bañera/ducha": 3, "Marcha": 4, "Escaleras": 2, "Comprensión": 6, "Expresión": 5, "Interacción social": 5, "Resolución problemas": 4, "Memoria": 5, "total_motor": 42, "total_cognitivo": 25, "total": 67}'::jsonb,
   'Dependencia moderada en componente motor. Cognición preservada. Déficit principal en MSD y locomoción.',
   NOW()),
  -- PAC-003 sesión 3: FIM re-evaluación
  ('a3000000-0000-0000-0000-000000000004',
   'd0000000-0000-0000-0000-000000000012',
   'c0000000-0000-0000-0000-000000000003',
   'e0000000-0000-0000-0000-000000000002',
   '{"Alimentación": 5, "Arreglo personal": 4, "Baño": 4, "Vestido superior": 4, "Vestido inferior": 3, "Aseo": 5, "Vejiga": 7, "Intestino": 7, "Cama/silla": 5, "WC": 5, "Bañera/ducha": 4, "Marcha": 5, "Escaleras": 3, "Comprensión": 6, "Expresión": 6, "Interacción social": 5, "Resolución problemas": 5, "Memoria": 5, "total_motor": 54, "total_cognitivo": 27, "total": 81}'::jsonb,
   'Mejora significativa en FIM motor (+12 pts). Alimentación con supervisión mínima. Transferencias más seguras.',
   NOW()),
  -- PAC-003 sesión 1: MoCA screening cognitivo
  ('a3000000-0000-0000-0000-000000000005',
   'd0000000-0000-0000-0000-000000000010',
   'c0000000-0000-0000-0000-000000000003',
   'e0000000-0000-0000-0000-000000000003',
   '{"Visoespacial/Ejecutiva": 3, "Identificación": 3, "Atención": 5, "Lenguaje": 2, "Abstracción": 2, "Recuerdo diferido": 3, "Orientación": 6, "total": 24}'::jsonb,
   'Screening cognitivo dentro de rango normal bajo. Leve compromiso en lenguaje (anomia ocasional) y visoespacial.',
   NOW())
ON CONFLICT (id) DO NOTHING;

-- ═══════════════════════════════════════════════════════════
-- PROGRESO DE OBJETIVOS EN SESIONES
-- ═══════════════════════════════════════════════════════════

INSERT INTO session_objectives (id, session_id, objective_id, achievement_level, notes, created_at)
VALUES
  -- PAC-001 sesión 2
  ('a4000000-0000-0000-0000-000000000001',
   'd0000000-0000-0000-0000-000000000002',
   'a2000000-0000-0000-0000-000000000002',
   'in_progress',
   'Acepta 2 texturas nuevas (puré suave y galleta). Rechaza textura grumosa.',
   NOW()),
  ('a4000000-0000-0000-0000-000000000002',
   'd0000000-0000-0000-0000-000000000002',
   'a2000000-0000-0000-0000-000000000003',
   'in_progress',
   'Logra actividad de ensartar cuentas con asistencia verbal. Dificultad en uso simultáneo.',
   NOW()),
  -- PAC-001 sesión 4
  ('a4000000-0000-0000-0000-000000000003',
   'd0000000-0000-0000-0000-000000000004',
   'a2000000-0000-0000-0000-000000000002',
   'partially_achieved',
   'Acepta 3 texturas consistentemente. Aún rechaza alimentos crujientes.',
   NOW()),
  ('a4000000-0000-0000-0000-000000000004',
   'd0000000-0000-0000-0000-000000000004',
   'a2000000-0000-0000-0000-000000000003',
   'in_progress',
   'Mejora en coordinación. Logra 2 actividades bimanuales sin asistencia (ensartar, apilar).',
   NOW()),
  ('a4000000-0000-0000-0000-000000000005',
   'd0000000-0000-0000-0000-000000000004',
   'a2000000-0000-0000-0000-000000000004',
   'in_progress',
   'Mayor contacto visual espontáneo. Inicia interacción con terapeuta 2 veces durante sesión.',
   NOW()),
  -- PAC-001 sesión 6
  ('a4000000-0000-0000-0000-000000000006',
   'd0000000-0000-0000-0000-000000000006',
   'a2000000-0000-0000-0000-000000000002',
   'achieved',
   'Acepta 4 texturas diferentes en merienda. Logra indicador de objetivo.',
   NOW()),
  ('a4000000-0000-0000-0000-000000000007',
   'd0000000-0000-0000-0000-000000000006',
   'a2000000-0000-0000-0000-000000000003',
   'partially_achieved',
   'Realiza 3 actividades bimanuales. Necesita recordatorio ocasional para usar ambas manos.',
   NOW()),
  -- PAC-003 sesión 2
  ('a4000000-0000-0000-0000-000000000008',
   'd0000000-0000-0000-0000-000000000011',
   'a2000000-0000-0000-0000-000000000006',
   'in_progress',
   'Practica alimentación con cubierto adaptado. Requiere asistencia para cortar alimentos.',
   NOW()),
  ('a4000000-0000-0000-0000-000000000009',
   'd0000000-0000-0000-0000-000000000011',
   'a2000000-0000-0000-0000-000000000007',
   'in_progress',
   'Ejercicios de prensión con pelotas. Fuerza 3+/5 proximal. Mejora gradual.',
   NOW()),
  -- PAC-003 sesión 4
  ('a4000000-0000-0000-0000-000000000010',
   'd0000000-0000-0000-0000-000000000013',
   'a2000000-0000-0000-0000-000000000006',
   'partially_achieved',
   'Come con cubierto adaptado con supervisión. Aún dificultad con cuchillo.',
   NOW()),
  ('a4000000-0000-0000-0000-000000000011',
   'd0000000-0000-0000-0000-000000000013',
   'a2000000-0000-0000-0000-000000000007',
   'in_progress',
   'Fuerza 4/5 proximal. Prensión cilíndrica funcional. Prensión fina aún limitada.',
   NOW())
ON CONFLICT (id) DO NOTHING;
