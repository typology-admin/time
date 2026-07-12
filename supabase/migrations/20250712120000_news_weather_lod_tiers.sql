-- Sub-year LOD bands: GDELT news and Open-Meteo weather (forecast + historical temps).

do $$
declare
  v_label text;
  v_labels text[] := array['tier_14_news', 'tier_15_weather'];
begin
  foreach v_label in array v_labels loop
    if not exists (
      select 1
      from pg_enum e
      join pg_type t on e.enumtypid = t.oid
      join pg_namespace n on t.typnamespace = n.oid
      where n.nspname = 'public'
        and t.typname = 'lod_tier'
        and e.enumlabel = v_label
    ) then
      execute format('alter type public.lod_tier add value %L', v_label);
    end if;
  end loop;
end
$$;

insert into public.lod_bands (
  id, slug, label, short_label, description, scale_order, scale_group,
  default_visible, reveal_mode, min_zoom, max_zoom, search_aliases, wikidata_hints
) values
  (
    'tier_14_news', 'news', 'News & current events', 'News',
    'Headlines from GDELT — auto-revealed when zooming below year scale.',
    105, 'current', false, 'zoom', 0.75, 1.0,
    array['news', 'headlines', 'current events', 'gdelt', 'today', 'breaking'],
    '{}'::jsonb
  ),
  (
    'tier_15_weather', 'weather', 'Weather & temperatures', 'Weather',
    'Daily forecast and historical temperatures from Open-Meteo — sub-year zoom only.',
    106, 'current', false, 'zoom', 0.75, 1.0,
    array['weather', 'forecast', 'temperature', 'climate', 'rain', 'snow'],
    '{}'::jsonb
  )
on conflict (id) do update set
  slug = excluded.slug,
  label = excluded.label,
  short_label = excluded.short_label,
  description = excluded.description,
  scale_order = excluded.scale_order,
  scale_group = excluded.scale_group,
  default_visible = excluded.default_visible,
  reveal_mode = excluded.reveal_mode,
  min_zoom = excluded.min_zoom,
  max_zoom = excluded.max_zoom,
  search_aliases = excluded.search_aliases,
  wikidata_hints = excluded.wikidata_hints,
  updated_at = now();
