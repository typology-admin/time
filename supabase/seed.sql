-- Demo global mesh nodes (run after migrations)
insert into public.timeline_nodes (
  mesh_source, entity_type, title, time_start, time_end, lod_tier, metadata, wikidata_id
) values
  ('global', 'epoch', 'Big Bang', -13800000000, -13799000000, 'tier_1_galactic', '{"category":"cosmology"}', 'Q331'),
  ('global', 'epoch', 'Formation of Earth', -4540000000, -4000000000, 'tier_2_geologic', '{"category":"geology"}', 'Q5377'),
  ('global', 'era', 'Phanerozoic Eon', -538800000, 0, 'tier_2_geologic', '{"category":"geology"}', 'Q26963'),
  ('global', 'era', 'Roman Empire', -27, 476, 'tier_3_era', '{"category":"history"}', 'Q2277'),
  ('global', 'movement', 'Renaissance', 1300, 1600, 'tier_4_cultural', '{"category":"art"}', 'Q4692'),
  ('global', 'person', 'Leonardo da Vinci', 1452, 1519, 'tier_5_human', '{"category":"person"}', 'Q762');
