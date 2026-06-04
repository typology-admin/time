-- Phase 1: unified spatial timeline index (PostGIS GiST for interval/bbox queries)
-- Project: time.typology.network | ref: xkkwpjiabvlokrtisdmc

create extension if not exists postgis with schema extensions;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------

create type public.mesh_source as enum ('global', 'personal');

create type public.lod_tier as enum (
  'tier_1_galactic',
  'tier_2_geologic',
  'tier_3_era',
  'tier_4_cultural',
  'tier_6_science',
  'tier_5_human'
);

-- ---------------------------------------------------------------------------
-- Core table: polymorphic timeline nodes (single mesh schema)
-- time_years: astronomical year numbering (negative = BCE, positive = CE/AD)
-- Deep-time values use the same numeric axis; UI applies log/linear transforms.
-- ---------------------------------------------------------------------------

create table public.timeline_nodes (
  id            uuid primary key default gen_random_uuid(),
  mesh_source   public.mesh_source not null default 'global',
  owner_id      uuid references auth.users (id) on delete cascade,
  entity_type   text not null,
  title         text not null,
  time_start    double precision not null,
  time_end      double precision not null,
  lod_tier      public.lod_tier not null,
  metadata      jsonb not null default '{}'::jsonb,
  wikidata_id   text,
  -- 1D spatial segment on the time axis (y=0); GiST enables bbox overlap queries
  time_geom     extensions.geometry (LineString, 4326) generated always as (
    extensions.st_setsrid(
      extensions.st_makeline(
        extensions.st_makepoint(time_start, 0),
        extensions.st_makepoint(time_end, 0)
      ),
      4326
    )
  ) stored,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint timeline_nodes_time_order check (time_end >= time_start),
  constraint timeline_nodes_personal_owner check (
    (mesh_source = 'global' and owner_id is null)
    or (mesh_source = 'personal' and owner_id is not null)
  )
);

comment on table public.timeline_nodes is
  'Unified polymorphic timeline mesh. Global = read-only Wikidata facts; Personal = user overlay.';

-- ---------------------------------------------------------------------------
-- Indexes: GiST (spatial), partial by mesh, composite for LOD-filtered fetches
-- ---------------------------------------------------------------------------

create index timeline_nodes_time_geom_gist
  on public.timeline_nodes
  using gist (time_geom);

create index timeline_nodes_lod_tier_idx
  on public.timeline_nodes (lod_tier);

create index timeline_nodes_global_mesh_idx
  on public.timeline_nodes (lod_tier, time_start, time_end)
  where mesh_source = 'global';

create index timeline_nodes_personal_mesh_idx
  on public.timeline_nodes (owner_id, lod_tier, time_start, time_end)
  where mesh_source = 'personal';

create index timeline_nodes_entity_type_idx
  on public.timeline_nodes (entity_type);

create index timeline_nodes_metadata_gin
  on public.timeline_nodes
  using gin (metadata jsonb_path_ops);

-- ---------------------------------------------------------------------------
-- Bounding-box query RPC (viewport in years, LOD tier filter)
-- ---------------------------------------------------------------------------

create or replace function public.fetch_timeline_nodes_in_viewport(
  p_time_min   double precision,
  p_time_max   double precision,
  p_lod_tiers  public.lod_tier[],
  p_mesh       public.mesh_source default 'global',
  p_owner_id   uuid default null
)
returns setof public.timeline_nodes
language sql
stable
security invoker
set search_path = public, extensions
as $$
  select n.*
  from public.timeline_nodes n
  where n.mesh_source = p_mesh
    and (p_mesh = 'global' or n.owner_id = p_owner_id)
    and n.lod_tier = any (p_lod_tiers)
    and n.time_geom && extensions.st_makeenvelope(
      least(p_time_min, p_time_max),
      -1,
      greatest(p_time_min, p_time_max),
      1,
      4326
    );
$$;

comment on function public.fetch_timeline_nodes_in_viewport is
  'GiST overlap query: returns nodes intersecting [time_min, time_max] for given LOD tiers.';

-- ---------------------------------------------------------------------------
-- updated_at trigger
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger timeline_nodes_updated_at
  before update on public.timeline_nodes
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.timeline_nodes enable row level security;

-- Global mesh: read-only for everyone
create policy timeline_nodes_global_select
  on public.timeline_nodes
  for select
  to anon, authenticated
  using (mesh_source = 'global');

-- Personal overlay: owner CRUD
create policy timeline_nodes_personal_select
  on public.timeline_nodes
  for select
  to authenticated
  using (mesh_source = 'personal' and owner_id = auth.uid());

create policy timeline_nodes_personal_insert
  on public.timeline_nodes
  for insert
  to authenticated
  with check (mesh_source = 'personal' and owner_id = auth.uid());

create policy timeline_nodes_personal_update
  on public.timeline_nodes
  for update
  to authenticated
  using (mesh_source = 'personal' and owner_id = auth.uid())
  with check (mesh_source = 'personal' and owner_id = auth.uid());

create policy timeline_nodes_personal_delete
  on public.timeline_nodes
  for delete
  to authenticated
  using (mesh_source = 'personal' and owner_id = auth.uid());
