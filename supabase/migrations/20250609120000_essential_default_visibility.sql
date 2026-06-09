-- Tighter default visibility: essential LOD bands + featured-only fetch defaults stay in RPC client.

update public.lod_bands
set default_visible = false
where id in (
  'tier_4_cultural',
  'tier_6_science',
  'tier_7_economy',
  'tier_4_technology',
  'tier_8_environment',
  'tier_9_health',
  'tier_10_religion',
  'tier_11_linguistic',
  'tier_12_agricultural',
  'tier_13_misc'
);

update public.lod_bands
set default_visible = true
where id in (
  'tier_1_galactic',
  'tier_2_geologic',
  'tier_3_era',
  'tier_5_human'
);
