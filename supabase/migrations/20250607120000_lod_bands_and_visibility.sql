-- LOD band registry, thematic tracks, segment visibility tiers, and search-aware RPCs.
-- Enables a large preloaded catalog with featured/standard default display.

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------

do $$
begin
  if not exists (select 1 from pg_type where typname = 'segment_visibility' and typnamespace = 'public'::regnamespace) then
    create type public.segment_visibility as enum (
      'featured',
      'standard',
      'extended',
      'search_only'
    );
  end if;

  if not exists (select 1 from pg_type where typname = 'lod_reveal_mode' and typnamespace = 'public'::regnamespace) then
    create type public.lod_reveal_mode as enum (
      'default',
      'zoom',
      'search',
      'manual'
    );
  end if;
end
$$;

-- Extend lod_tier enum (existing values unchanged; new specialized bands appended)
do $$
declare
  v_label text;
  v_labels text[] := array[
    'tier_0_cosmological',
    'tier_1_stellar',
    'tier_2_planetary',
    'tier_2_paleoclimate',
    'tier_3_evolution',
    'tier_4_technology',
    'tier_8_environment',
    'tier_9_health',
    'tier_10_religion',
    'tier_11_linguistic',
    'tier_12_agricultural',
    'tier_13_misc'
  ];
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

-- ---------------------------------------------------------------------------
-- LOD band registry (source of truth for labels, order, default visibility)
-- ---------------------------------------------------------------------------

create table if not exists public.lod_bands (
  id              public.lod_tier primary key,
  slug            text not null unique,
  label           text not null,
  short_label     text not null,
  description     text not null default '',
  scale_order     smallint not null,
  scale_group     text not null default 'general',
  default_visible boolean not null default false,
  reveal_mode     public.lod_reveal_mode not null default 'search',
  min_zoom        real,
  max_zoom        real,
  search_aliases  text[] not null default '{}',
  wikidata_hints  jsonb not null default '{}'::jsonb,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint lod_bands_scale_order_unique unique (scale_order)
);

comment on table public.lod_bands is
  'Registry of all LOD scale bands. UI shows default_visible bands; others revealed via search or manual toggle.';

create index if not exists lod_bands_default_visible_idx
  on public.lod_bands (default_visible, scale_order);

create index if not exists lod_bands_search_aliases_gin
  on public.lod_bands
  using gin (search_aliases);

-- ---------------------------------------------------------------------------
-- Thematic tracks (culinary, animals, punk rock, …)
-- ---------------------------------------------------------------------------

create table if not exists public.timeline_tracks (
  id              text primary key,
  label           text not null,
  description     text not null default '',
  lod_tiers       public.lod_tier[] not null default '{}',
  default_visible boolean not null default false,
  reveal_mode     public.lod_reveal_mode not null default 'search',
  filter          jsonb not null default '{}'::jsonb,
  search_aliases  text[] not null default '{}',
  sort_order      smallint not null default 0,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

comment on table public.timeline_tracks is
  'Thematic lenses that filter segments and optionally reveal hidden LOD bands.';

create index if not exists timeline_tracks_search_aliases_gin
  on public.timeline_tracks
  using gin (search_aliases);

create index if not exists timeline_tracks_lod_tiers_gin
  on public.timeline_tracks
  using gin (lod_tiers);

-- ---------------------------------------------------------------------------
-- Segment visibility columns on timeline_nodes
-- ---------------------------------------------------------------------------

alter table public.timeline_nodes
  add column if not exists visibility public.segment_visibility not null default 'standard';

alter table public.timeline_nodes
  add column if not exists notability smallint not null default 50;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'timeline_nodes_notability_range'
      and conrelid = 'public.timeline_nodes'::regclass
  ) then
    alter table public.timeline_nodes
      add constraint timeline_nodes_notability_range
      check (notability between 0 and 100);
  end if;
end
$$;

comment on column public.timeline_nodes.visibility is
  'Display tier: featured/standard shown by default; extended/search_only require show-more or search.';

comment on column public.timeline_nodes.notability is
  '0–100 prominence score for ordering and row-cap tie-breaks.';

create index if not exists timeline_nodes_global_visibility_idx
  on public.timeline_nodes (lod_tier, visibility, notability desc)
  where mesh_source = 'global';

create index if not exists timeline_nodes_metadata_track_gin
  on public.timeline_nodes
  using gin ((metadata -> 'track'));

-- Dedupe global Wikidata rows on upsert (ingest pipeline)
create unique index if not exists timeline_nodes_global_wikidata_uidx
  on public.timeline_nodes (wikidata_id)
  where mesh_source = 'global'
    and wikidata_id is not null;

-- ---------------------------------------------------------------------------
-- Seed LOD bands (upsert — safe to re-run)
-- ---------------------------------------------------------------------------

insert into public.lod_bands (
  id, slug, label, short_label, description, scale_order, scale_group,
  default_visible, reveal_mode, search_aliases, wikidata_hints
) values
  (
    'tier_0_cosmological', 'cosmological', 'Cosmological', 'Cosmic',
    'Earliest universe: inflation, nucleosynthesis, recombination.',
    0, 'cosmological', false, 'search',
    array['cosmology', 'big bang', 'inflation', 'cmb', 'early universe'],
    '{"classes":["Q3193753","Q1138494"]}'::jsonb
  ),
  (
    'tier_1_galactic', 'galactic', 'Galactic / cosmological', 'Galactic',
    'Galaxy-scale structure, dark ages, large-scale cosmic evolution.',
    10, 'cosmological', true, 'default',
    array['galaxy', 'milky way', 'cosmic', 'dark ages', 'reionization'],
    '{"classes":["Q318","Q728036"]}'::jsonb
  ),
  (
    'tier_1_stellar', 'stellar', 'Stellar', 'Stellar',
    'Star formation, main-sequence lifetimes, supernovae, stellar populations.',
    20, 'cosmological', false, 'search',
    array['stars', 'supernova', 'stellar evolution', 'sun'],
    '{"classes":["Q523","Q1142192"]}'::jsonb
  ),
  (
    'tier_2_planetary', 'planetary', 'Planetary', 'Planetary',
    'Solar system bodies, planetary formation, moons, orbital history.',
    30, 'planetary', false, 'search',
    array['planets', 'solar system', 'moon', 'mars', 'orbit'],
    '{"classes":["Q634","Q544"]}'::jsonb
  ),
  (
    'tier_2_geologic', 'geologic', 'Geologic', 'Geologic',
    'Geologic eons, periods, orogeny, and Earth-system milestones.',
    40, 'earthly', true, 'default',
    array['geology', 'period', 'eon', 'extinction', 'earth history'],
    '{"classes":["Q8068","Q12043905"]}'::jsonb
  ),
  (
    'tier_2_paleoclimate', 'paleoclimate', 'Paleoclimate', 'Climate',
    'Glacial cycles, interglacials, and long-term climate oscillations.',
    45, 'earthly', false, 'search',
    array['ice age', 'glaciation', 'climate', 'holocene', 'pleistocene'],
    '{"classes":["Q757258","Q147977"]}'::jsonb
  ),
  (
    'tier_3_evolution', 'evolution', 'Biological evolution', 'Evolution',
    'Species, genera, clades, and evolutionary spans.',
    50, 'biological', false, 'search',
    array['species', 'evolution', 'taxonomy', 'domestication', 'animals'],
    '{"classes":["Q16521","Q7432","Q729"]}'::jsonb
  ),
  (
    'tier_3_era', 'era', 'Historical era', 'Era',
    'Empires, wars, treaties, and geopolitical arcs.',
    60, 'human_civilization', true, 'default',
    array['history', 'empire', 'war', 'civilization', 'politics'],
    '{"classes":["Q11514315","Q198"]}'::jsonb
  ),
  (
    'tier_4_cultural', 'cultural', 'Art & culture', 'Culture',
    'Movements, literature, film, music, and design.',
    70, 'human_civilization', true, 'default',
    array['art', 'culture', 'music', 'literature', 'film', 'design'],
    '{"classes":["Q968159","Q201659"]}'::jsonb
  ),
  (
    'tier_4_technology', 'technology', 'Technology', 'Tech',
    'Industrial revolutions, computing eras, and infrastructure paradigms.',
    75, 'human_civilization', false, 'search',
    array['technology', 'industrial', 'computing', 'internet', 'spaceflight'],
    '{"classes":["Q11016","Q2695280"]}'::jsonb
  ),
  (
    'tier_5_human', 'human', 'Human lifespans', 'Human',
    'Individual people, careers, offices, and biographical spans.',
    80, 'human_civilization', true, 'default',
    array['people', 'person', 'biography', 'lifespan'],
    '{"classes":["Q5"]}'::jsonb
  ),
  (
    'tier_6_science', 'science', 'Science & philosophy', 'Science',
    'Discoveries, theories, institutions, and philosophical schools.',
    90, 'human_civilization', true, 'default',
    array['science', 'physics', 'biology', 'philosophy', 'discovery'],
    '{"classes":["Q336","Q17737"]}'::jsonb
  ),
  (
    'tier_7_economy', 'economy', 'Economy & business', 'Economy',
    'Companies, markets, crises, and macro-economic eras.',
    100, 'human_civilization', true, 'default',
    array['economy', 'business', 'company', 'market', 'finance'],
    '{"classes":["Q4830453","Q8148"]}'::jsonb
  ),
  (
    'tier_8_environment', 'environment', 'Environment & ecology', 'Ecology',
    'Biomes, conservation eras, pollution, and anthropocene markers.',
    110, 'earthly', false, 'search',
    array['environment', 'ecology', 'conservation', 'anthropocene'],
    '{"classes":["Q107425","Q15324"]}'::jsonb
  ),
  (
    'tier_9_health', 'health', 'Health & epidemiology', 'Health',
    'Pandemics, public-health policy, and medical milestones.',
    120, 'specialized', false, 'search',
    array['health', 'medicine', 'pandemic', 'epidemic', 'disease'],
    '{"classes":["Q12136","Q8142"]}'::jsonb
  ),
  (
    'tier_10_religion', 'religion', 'Religion & belief', 'Religion',
    'Religious traditions, schisms, reforms, and missionary periods.',
    130, 'specialized', false, 'search',
    array['religion', 'faith', 'church', 'islam', 'christianity', 'buddhism'],
    '{"classes":["Q9174","Q5043"]}'::jsonb
  ),
  (
    'tier_11_linguistic', 'linguistic', 'Language & writing', 'Language',
    'Language families, scripts, standardization, and literacy shifts.',
    140, 'specialized', false, 'search',
    array['language', 'linguistics', 'writing', 'script', 'alphabet'],
    '{"classes":["Q34770","Q498992"]}'::jsonb
  ),
  (
    'tier_12_agricultural', 'agricultural', 'Agriculture & food', 'Food',
    'Domestication, agricultural revolutions, and culinary history.',
    150, 'specialized', false, 'search',
    array['agriculture', 'food', 'culinary', 'farming', 'domestication', 'cuisine'],
    '{"classes":["Q11451","Q2095"]}'::jsonb
  ),
  (
    'tier_13_misc', 'misc', 'Miscellaneous', 'Misc',
    'Catch-all for segments that do not fit any other scale band (user notes, odd facts, unclassified spans).',
    999, 'misc', false, 'manual',
    array['misc', 'miscellaneous', 'other', 'unclassified', 'custom', 'note'],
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
  search_aliases = excluded.search_aliases,
  wikidata_hints = excluded.wikidata_hints,
  updated_at = now();

-- ---------------------------------------------------------------------------
-- Seed thematic tracks
-- ---------------------------------------------------------------------------

insert into public.timeline_tracks (
  id, label, description, lod_tiers, default_visible, reveal_mode, filter, search_aliases, sort_order
) values
  (
    'culinary', 'Culinary history', 'Food, cuisine, and agricultural milestones.',
    array['tier_12_agricultural', 'tier_4_cultural']::public.lod_tier[],
    false, 'search',
    '{"categories":["food","culinary","agriculture"]}'::jsonb,
    array['food', 'cuisine', 'cooking', 'restaurant', 'recipe'],
    10
  ),
  (
    'animals', 'Animals & species', 'Species lifespans and zoological history.',
    array['tier_3_evolution']::public.lod_tier[],
    false, 'search',
    '{"categories":["species","animal","taxonomy"]}'::jsonb,
    array['animal', 'species', 'mammal', 'bird', 'dinosaur', 'extinction'],
    20
  ),
  (
    'music-releases', 'Record releases', 'Albums, singles, and recorded music.',
    array['tier_4_cultural']::public.lod_tier[],
    false, 'search',
    '{"facets":["music-release","album"]}'::jsonb,
    array['album', 'single', 'record', 'release', 'discography'],
    30
  ),
  (
    'punk-rock', 'Punk rock', 'Punk movement and associated musicians.',
    array['tier_4_cultural', 'tier_5_human']::public.lod_tier[],
    false, 'search',
    '{"facets":["punk","music-genre"],"wikidata_genre":"Q3071"}'::jsonb,
    array['punk', 'punk rock', 'sex pistols', 'ramones', 'johnny rotten'],
    40
  ),
  (
    'locations', 'Places & cities', 'Cities, regions, and geographic entities.',
    array['tier_3_era', 'tier_5_human']::public.lod_tier[],
    false, 'search',
    '{"categories":["place","city","region"]}'::jsonb,
    array['city', 'country', 'capital', 'region', 'place'],
    50
  ),
  (
    'climate', 'Climate events', 'Paleoclimate spans and modern climate markers.',
    array['tier_2_paleoclimate', 'tier_8_environment']::public.lod_tier[],
    false, 'search',
    '{"categories":["climate","paleoclimate"]}'::jsonb,
    array['climate change', 'warming', 'ice age', 'drought'],
    60
  ),
  (
    'pandemics', 'Pandemics & epidemics', 'Outbreaks and public-health responses.',
    array['tier_9_health']::public.lod_tier[],
    false, 'search',
    '{"categories":["pandemic","epidemic","health"]}'::jsonb,
    array['plague', 'covid', 'influenza', 'cholera', 'smallpox'],
    70
  ),
  (
    'spaceflight', 'Space exploration', 'Missions, programs, and space technology.',
    array['tier_4_technology', 'tier_6_science']::public.lod_tier[],
    false, 'search',
    '{"facets":["spaceflight","space"]}'::jsonb,
    array['nasa', 'apollo', 'spacex', 'satellite', 'moon landing'],
    80
  )
on conflict (id) do update set
  label = excluded.label,
  description = excluded.description,
  lod_tiers = excluded.lod_tiers,
  default_visible = excluded.default_visible,
  reveal_mode = excluded.reveal_mode,
  filter = excluded.filter,
  search_aliases = excluded.search_aliases,
  sort_order = excluded.sort_order,
  updated_at = now();

-- Existing rows receive visibility = 'standard' from column default on add.
-- Featured backfill below promotes iconic anchors.
update public.timeline_nodes
set
  visibility = 'featured',
  notability = greatest(notability, 90)
where mesh_source = 'global'
  and wikidata_id in (
    'Q331',   -- Big Bang
    'Q5377',  -- Earth
    'Q254',   -- Mozart
    'Q255',   -- Beethoven
    'Q937',   -- Einstein
    'Q5582',  -- Churchill (if present)
    'Q361',   -- WW2
    'Q2277',  -- Roman Empire
    'Q762',   -- Renaissance
    'Q183',   -- Germany (example empire anchor)
    'Q145',   -- UK
    'Q30',    -- USA
    'Q142',   -- France
    'Q7318',  -- Napoleon
    'Q5593',  -- Darwin
    'Q7186',  -- Marie Curie
    'Q7251',  -- Plato
    'Q859',   -- Shakespeare
    'Q5597',  -- Newton
    'Q5879',  -- Aristotle
    'Q9235',  -- Socrates
    'Q8027',  -- Leonardo
    'Q5592',  -- Galileo
    'Q5878',  -- Michelangelo
    'Q405',   -- Moon
    'Q11396', -- Late Heavy Bombardment
    'Q75450', -- K-Pg extinction
    'Q8468'   -- Industrial Revolution
  );

-- Title-based featured fallback for demo slugs without stable Q-ids
update public.timeline_nodes
set
  visibility = 'featured',
  notability = greatest(notability, 85)
where mesh_source = 'global'
  and visibility <> 'featured'
  and title in (
    'Big Bang',
    'World War II',
    'World War I',
    'Roman Empire',
    'Industrial Revolution',
    'Internet Era',
    'Moon landing',
    'French Revolution',
    'American Civil War',
    'Cold War',
    'Black Death',
    'Printing press',
    'Renaissance'
  );

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create or replace function public.visibility_rank(p_visibility public.segment_visibility)
returns smallint
language sql
immutable
as $$
  select case p_visibility
    when 'featured' then 1
    when 'standard' then 2
    when 'extended' then 3
    when 'search_only' then 4
  end;
$$;

create or replace function public.node_matches_track(p_node public.timeline_nodes, p_track public.timeline_tracks)
returns boolean
language sql
stable
as $$
  select
    (cardinality(p_track.lod_tiers) = 0 or p_node.lod_tier = any (p_track.lod_tiers))
    and (
      coalesce(jsonb_array_length(p_track.filter -> 'categories'), 0) = 0
      or (p_node.metadata ->> 'category') = any (
        select jsonb_array_elements_text(p_track.filter -> 'categories')
      )
    )
    and (
      coalesce(jsonb_array_length(p_track.filter -> 'facets'), 0) = 0
      or (p_node.metadata ->> 'facet') = any (
        select jsonb_array_elements_text(p_track.filter -> 'facets')
      )
    )
    and (
      not (p_track.filter ? 'track')
      or (p_node.metadata ->> 'track') = (p_track.filter ->> 'track')
      or (p_node.metadata -> 'track') ? (p_track.filter ->> 'track')
    );
$$;

-- ---------------------------------------------------------------------------
-- RPC: visible LOD bands
-- ---------------------------------------------------------------------------

create or replace function public.fetch_visible_lod_bands(
  p_include_hidden boolean default false,
  p_query          text default null
)
returns setof public.lod_bands
language sql
stable
security invoker
set search_path = public
as $$
  with normalized as (
    select nullif(lower(trim(coalesce(p_query, ''))), '') as q
  )
  select b.*
  from public.lod_bands b
  cross join normalized n
  where
    p_include_hidden
    or b.default_visible
    or (
      n.q is not null
      and (
        lower(b.label) like '%' || n.q || '%'
        or lower(b.short_label) like '%' || n.q || '%'
        or lower(b.slug) like '%' || n.q || '%'
        or exists (
          select 1
          from unnest(b.search_aliases) alias
          where lower(alias) like '%' || n.q || '%'
        )
      )
    )
  order by b.scale_order;
$$;

comment on function public.fetch_visible_lod_bands is
  'Returns LOD bands for sidebar: default_visible bands, optionally all, or query-matched hidden bands.';

-- ---------------------------------------------------------------------------
-- RPC: search LOD bands
-- ---------------------------------------------------------------------------

create or replace function public.search_lod_bands(
  p_query text,
  p_limit integer default 20
)
returns setof public.lod_bands
language sql
stable
security invoker
set search_path = public
as $$
  select b.*
  from public.lod_bands b
  cross join lateral (
    select nullif(lower(trim(coalesce(p_query, ''))), '') as q
  ) n
  where n.q is not null
    and (
      lower(b.label) like '%' || n.q || '%'
      or lower(b.short_label) like '%' || n.q || '%'
      or lower(b.slug) like '%' || n.q || '%'
      or exists (
        select 1
        from unnest(b.search_aliases) alias
        where lower(alias) like '%' || n.q || '%'
      )
    )
  order by b.default_visible desc, b.scale_order
  limit greatest(p_limit, 1);
$$;

-- ---------------------------------------------------------------------------
-- RPC: search timeline tracks
-- ---------------------------------------------------------------------------

create or replace function public.search_timeline_tracks(
  p_query text,
  p_limit integer default 20
)
returns setof public.timeline_tracks
language sql
stable
security invoker
set search_path = public
as $$
  select t.*
  from public.timeline_tracks t
  cross join lateral (
    select nullif(lower(trim(coalesce(p_query, ''))), '') as q
  ) n
  where n.q is not null
    and (
      lower(t.label) like '%' || n.q || '%'
      or lower(t.id) like '%' || n.q || '%'
      or exists (
        select 1
        from unnest(t.search_aliases) alias
        where lower(alias) like '%' || n.q || '%'
      )
    )
  order by t.sort_order, t.label
  limit greatest(p_limit, 1);
$$;

-- ---------------------------------------------------------------------------
-- RPC: viewport fetch (extended with visibility, tracks, limit)
-- Drop prior 5-arg signature so clients resolve to the version with defaults.
-- ---------------------------------------------------------------------------

drop function if exists public.fetch_timeline_nodes_in_viewport(
  double precision,
  double precision,
  public.lod_tier[],
  public.mesh_source,
  uuid
);

create or replace function public.fetch_timeline_nodes_in_viewport(
  p_time_min          double precision,
  p_time_max          double precision,
  p_lod_tiers         public.lod_tier[],
  p_mesh              public.mesh_source default 'global',
  p_owner_id          uuid default null,
  p_visibility_levels public.segment_visibility[] default array['featured', 'standard']::public.segment_visibility[],
  p_track_ids         text[] default null,
  p_limit             integer default 2000
)
returns setof public.timeline_nodes
language sql
stable
security invoker
set search_path = public, extensions
as $$
  with track_filter as (
    select t.*
    from public.timeline_tracks t
    where p_track_ids is not null
      and cardinality(p_track_ids) > 0
      and t.id = any (p_track_ids)
  ),
  has_tracks as (
    select exists (select 1 from track_filter) as value
  )
  select n.*
  from public.timeline_nodes n
  cross join has_tracks ht
  where n.mesh_source = p_mesh
    and (p_mesh = 'global' or n.owner_id = p_owner_id)
    and n.lod_tier = any (p_lod_tiers)
    and n.time_geom && extensions.st_makeenvelope(
      least(p_time_min, p_time_max),
      -1,
      greatest(p_time_min, p_time_max),
      1,
      4326
    )
    and (
      p_mesh = 'personal'
      or public.visibility_rank(n.visibility) <= (
        select max(public.visibility_rank(v))
        from unnest(p_visibility_levels) as v
      )
    )
    and (
      not ht.value
      or exists (
        select 1
        from track_filter tf
        where public.node_matches_track(n, tf)
      )
    )
  order by
    public.visibility_rank(n.visibility),
    n.notability desc,
    n.time_start
  limit greatest(p_limit, 1);
$$;

comment on function public.fetch_timeline_nodes_in_viewport is
  'GiST overlap query with visibility tiers, optional track filter, and row cap.';

-- ---------------------------------------------------------------------------
-- RPC: segment search (title + metadata, respects visibility unless widened)
-- ---------------------------------------------------------------------------

create or replace function public.search_timeline_nodes(
  p_query             text,
  p_time_min          double precision default -13800000000,
  p_time_max          double precision default 10000000000,
  p_lod_tiers         public.lod_tier[] default null,
  p_visibility_levels public.segment_visibility[] default array['featured', 'standard', 'extended', 'search_only']::public.segment_visibility[],
  p_limit             integer default 100
)
returns setof public.timeline_nodes
language sql
stable
security invoker
set search_path = public, extensions
as $$
  with normalized as (
    select nullif(lower(trim(coalesce(p_query, ''))), '') as q
  )
  select n.*
  from public.timeline_nodes n
  cross join normalized q
  where n.mesh_source = 'global'
    and q.q is not null
    and (
      p_lod_tiers is null
      or cardinality(p_lod_tiers) = 0
      or n.lod_tier = any (p_lod_tiers)
    )
    and public.visibility_rank(n.visibility) <= (
      select max(public.visibility_rank(v))
      from unnest(p_visibility_levels) as v
    )
    and n.time_geom && extensions.st_makeenvelope(
      least(p_time_min, p_time_max),
      -1,
      greatest(p_time_min, p_time_max),
      1,
      4326
    )
    and (
      lower(n.title) like '%' || q.q || '%'
      or lower(coalesce(n.wikidata_id, '')) like q.q || '%'
      or lower(coalesce(n.metadata ->> 'category', '')) like '%' || q.q || '%'
      or lower(coalesce(n.metadata ->> 'facet', '')) like '%' || q.q || '%'
      or lower(coalesce(n.metadata ->> 'track', '')) like '%' || q.q || '%'
    )
  order by
    n.notability desc,
    public.visibility_rank(n.visibility),
    n.time_start desc
  limit greatest(p_limit, 1);
$$;

comment on function public.search_timeline_nodes is
  'Full-text-ish search over preloaded segments; defaults to all visibility levels.';

-- ---------------------------------------------------------------------------
-- RLS for registry tables (read-only for clients)
-- ---------------------------------------------------------------------------

alter table public.lod_bands enable row level security;
alter table public.timeline_tracks enable row level security;

drop policy if exists lod_bands_public_select on public.lod_bands;
create policy lod_bands_public_select
  on public.lod_bands
  for select
  to anon, authenticated
  using (true);

drop policy if exists timeline_tracks_public_select on public.timeline_tracks;
create policy timeline_tracks_public_select
  on public.timeline_tracks
  for select
  to anon, authenticated
  using (true);

-- ---------------------------------------------------------------------------
-- updated_at triggers for registry tables
-- ---------------------------------------------------------------------------

drop trigger if exists lod_bands_updated_at on public.lod_bands;
create trigger lod_bands_updated_at
  before update on public.lod_bands
  for each row execute function public.set_updated_at();

drop trigger if exists timeline_tracks_updated_at on public.timeline_tracks;
create trigger timeline_tracks_updated_at
  before update on public.timeline_tracks
  for each row execute function public.set_updated_at();
