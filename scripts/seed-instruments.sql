-- Seed: Clinical instruments for neuropsychological evaluation
-- Run: docker exec -i reportai-db psql -U reportai -d reportai < scripts/seed-instruments.sql

INSERT INTO instruments (id, tenant_id, name, schema, normative_data, specialty_tags, category, active, created_at)
VALUES
  ('e0000000-0000-0000-0000-000000000001', NULL, 'ACIS (Assessment of Communication and Interaction Skills)',
   '{"domains": [{"name": "Físico", "subcategories": ["Contacta", "Mira", "Gesticula", "Maniobra", "Se orienta", "Posiciona"]}, {"name": "Intercambio de Información", "subcategories": ["Articula", "Se afirma", "Pregunta", "Se involucra", "Habla", "Sostiene"]}, {"name": "Relaciones", "subcategories": ["Colabora", "Se adapta", "Respeta", "Se beneficia"]}], "scoring": {"min": 1, "max": 4, "labels": {"1": "Déficit", "2": "Inefectivo", "3": "Cuestionable", "4": "Competente"}}}',
   NULL, ARRAY['terapia_ocupacional', 'neuropsicologia'], 'evaluation', TRUE, NOW()),

  ('e0000000-0000-0000-0000-000000000002', NULL, 'FIM (Functional Independence Measure)',
   '{"domains": [{"name": "Autocuidado", "subcategories": ["Alimentación", "Arreglo personal", "Baño", "Vestido superior", "Vestido inferior", "Aseo"]}, {"name": "Control de esfínteres", "subcategories": ["Vejiga", "Intestino"]}, {"name": "Movilidad", "subcategories": ["Cama/silla", "WC", "Bañera/ducha"]}, {"name": "Locomoción", "subcategories": ["Marcha/silla de ruedas", "Escaleras"]}, {"name": "Comunicación", "subcategories": ["Comprensión", "Expresión"]}, {"name": "Cognición social", "subcategories": ["Interacción social", "Resolución de problemas", "Memoria"]}], "scoring": {"min": 1, "max": 7, "labels": {"1": "Asistencia total", "2": "Asistencia máxima", "3": "Asistencia moderada", "4": "Asistencia mínima", "5": "Supervisión", "6": "Independencia modificada", "7": "Independencia completa"}}}',
   NULL, ARRAY['neuropsicologia', 'kinesiologia', 'terapia_ocupacional'], 'functional', TRUE, NOW()),

  ('e0000000-0000-0000-0000-000000000003', NULL, 'MoCA (Montreal Cognitive Assessment)',
   '{"domains": [{"name": "Visoespacial/Ejecutiva", "max_score": 5}, {"name": "Identificación", "max_score": 3}, {"name": "Atención", "max_score": 6}, {"name": "Lenguaje", "max_score": 3}, {"name": "Abstracción", "max_score": 2}, {"name": "Recuerdo diferido", "max_score": 5}, {"name": "Orientación", "max_score": 6}], "total_max": 30, "cutoff": {"normal": 26, "mild_cognitive_impairment": 18, "dementia": 0}}',
   NULL, ARRAY['neuropsicologia', 'psicologia'], 'screening', TRUE, NOW())
ON CONFLICT DO NOTHING;
