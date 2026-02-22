-- Seed: Clinical dictionary for transcription correction
-- Run: docker exec -i reportai-db psql -U reportai -d reportai < scripts/seed-dictionary.sql

INSERT INTO clinical_dictionary (id, tenant_id, term, specialty_tags, phonetic_variants, category, active, created_at)
VALUES
  (gen_random_uuid(), NULL, 'neuropsicología', ARRAY['neuropsicologia'], ARRAY['neuropsicologia', 'neuro psicología', 'neuro sicología'], 'specialty', TRUE, NOW()),
  (gen_random_uuid(), NULL, 'terapia ocupacional', ARRAY['terapia_ocupacional'], ARRAY['terapia ocupasional', 'terapia ocupa sional'], 'specialty', TRUE, NOW()),
  (gen_random_uuid(), NULL, 'fonoaudiología', ARRAY['fonoaudiologia'], ARRAY['fono audiología', 'fonoaudiologia'], 'specialty', TRUE, NOW()),
  (gen_random_uuid(), NULL, 'discapacidad intelectual', ARRAY['neuropsicologia', 'psicologia'], ARRAY['discapacida intelectual', 'discapacidad intelestual'], 'diagnosis', TRUE, NOW()),
  (gen_random_uuid(), NULL, 'trastorno del espectro autista', ARRAY['neuropsicologia', 'psicologia'], ARRAY['trastorno del espectro autista', 'TEA', 'espectro autista'], 'diagnosis', TRUE, NOW()),
  (gen_random_uuid(), NULL, 'ACIS', ARRAY['terapia_ocupacional'], ARRAY['axis', 'a c i s'], 'instrument', TRUE, NOW()),
  (gen_random_uuid(), NULL, 'FIM', ARRAY['terapia_ocupacional', 'kinesiologia'], ARRAY['fin', 'f i m'], 'instrument', TRUE, NOW()),
  (gen_random_uuid(), NULL, 'MoCA', ARRAY['neuropsicologia'], ARRAY['moca', 'mica', 'moka'], 'instrument', TRUE, NOW()),
  (gen_random_uuid(), NULL, 'praxia', ARRAY['neuropsicologia', 'terapia_ocupacional'], ARRAY['pracsia', 'prasia', 'pragsia'], 'procedure', TRUE, NOW()),
  (gen_random_uuid(), NULL, 'gnosia', ARRAY['neuropsicologia'], ARRAY['nosia', 'gnocia'], 'procedure', TRUE, NOW()),
  (gen_random_uuid(), NULL, 'hemiparesia', ARRAY['kinesiologia', 'neuropsicologia'], ARRAY['emiparesia', 'hemiparecia', 'hemi paresia'], 'anatomy', TRUE, NOW()),
  (gen_random_uuid(), NULL, 'metilfenidato', ARRAY['neuropsicologia', 'psicologia'], ARRAY['metilfenidato', 'metil fenidato', 'metilfenidatos'], 'medication', TRUE, NOW()),
  (gen_random_uuid(), NULL, 'risperidona', ARRAY['psicologia', 'neuropsicologia'], ARRAY['risperidona', 'rispe ridona', 'respiridona'], 'medication', TRUE, NOW()),
  (gen_random_uuid(), NULL, 'integración sensorial', ARRAY['terapia_ocupacional'], ARRAY['integracion sensorial', 'integrasion sensorial'], 'framework', TRUE, NOW()),
  (gen_random_uuid(), NULL, 'modelo de ocupación humana', ARRAY['terapia_ocupacional'], ARRAY['modelo de ocupacion humana', 'MOHO', 'moho'], 'framework', TRUE, NOW())
ON CONFLICT DO NOTHING;
