-- seed-demo.sql — Datos de demo para desarrollo
-- Run: docker exec -i reportai-db psql -U reportai -d reportai < scripts/seed-demo.sql

-- Tenant de demo
INSERT INTO tenants (id, name, legal_name, plan, active)
VALUES (
    'a0000000-0000-0000-0000-000000000001',
    'NeuroIni Demo',
    'Instituto Neurociencias e Investigación SpA',
    'clinic',
    TRUE
) ON CONFLICT (id) DO NOTHING;

-- Profesional admin de demo (password: Demo1234!)
INSERT INTO professionals (id, tenant_id, name, email, password_hash, specialty, role, active, onboarding_completed)
VALUES (
    'b0000000-0000-0000-0000-000000000001',
    'a0000000-0000-0000-0000-000000000001',
    'Dr. Demo Admin',
    'admin@neuroini.cl',
    '$2a$11$YoY3PKkSVgYpGo7enUXSAuQMPvE3T6ScrtJHi8FAWCp2HBq7lg9f6',
    'neurologist',
    'admin',
    TRUE,
    TRUE
) ON CONFLICT DO NOTHING;

-- Profesional regular de demo (password: Demo1234!)
INSERT INTO professionals (id, tenant_id, name, email, password_hash, specialty, role, active, onboarding_completed)
VALUES (
    'b0000000-0000-0000-0000-000000000002',
    'a0000000-0000-0000-0000-000000000001',
    'Lic. María González',
    'maria@neuroini.cl',
    '$2a$11$YoY3PKkSVgYpGo7enUXSAuQMPvE3T6ScrtJHi8FAWCp2HBq7lg9f6',
    'OT',
    'professional',
    TRUE,
    FALSE
) ON CONFLICT DO NOTHING;

-- Pacientes de demo
INSERT INTO patients (id, tenant_id, code, initials, birth_date, diagnosis_primary, status, intake_date, created_at)
VALUES
  ('c0000000-0000-0000-0000-000000000001',
   'a0000000-0000-0000-0000-000000000001',
   'PAC-001', 'J.P.', '2015-03-12', 'Trastorno del espectro autista (TEA)', 'active', '2025-06-01', NOW()),
  ('c0000000-0000-0000-0000-000000000002',
   'a0000000-0000-0000-0000-000000000001',
   'PAC-002', 'M.R.', '2010-08-25', 'Discapacidad intelectual leve', 'active', '2025-07-15', NOW()),
  ('c0000000-0000-0000-0000-000000000003',
   'a0000000-0000-0000-0000-000000000001',
   'PAC-003', 'L.S.', '1978-11-02', 'ACV isquémico - hemiparesia derecha', 'active', '2025-08-10', NOW())
ON CONFLICT DO NOTHING;

-- Asignación profesional-paciente (schema real: relationship, since — no tenant_id, no role)
INSERT INTO patient_professionals (id, patient_id, professional_id, relationship, since, active, created_at)
VALUES
  (gen_random_uuid(), 'c0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000002', 'primary', NOW(), TRUE, NOW()),
  (gen_random_uuid(), 'c0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000002', 'primary', NOW(), TRUE, NOW()),
  (gen_random_uuid(), 'c0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000001', 'primary', NOW(), TRUE, NOW())
ON CONFLICT DO NOTHING;

-- Sesión de demo (raw_notes es bytea encriptado — usamos NULL por ahora, las notas se ingresan desde la app)
INSERT INTO sessions (id, tenant_id, patient_id, professional_id, session_date, session_number, created_at)
VALUES
  ('d0000000-0000-0000-0000-000000000001',
   'a0000000-0000-0000-0000-000000000001',
   'c0000000-0000-0000-0000-000000000001',
   'b0000000-0000-0000-0000-000000000002',
   '2025-09-01', 1, NOW())
ON CONFLICT DO NOTHING;
