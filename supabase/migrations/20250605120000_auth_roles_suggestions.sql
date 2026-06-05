-- Auth profiles (viewer / editor / admin), segment suggestions, editor global writes

create type public.user_role as enum ('viewer', 'editor', 'admin');

create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  email         text,
  display_name  text,
  role          public.user_role not null default 'viewer',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

comment on table public.profiles is
  'App roles: viewer (personal + suggest), editor/admin (global mesh + review).';

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;

create policy profiles_select_own
  on public.profiles for select to authenticated
  using (id = auth.uid());

create policy profiles_select_admin
  on public.profiles for select to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

create policy profiles_update_own_display
  on public.profiles for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- Bootstrap profile on signup (default viewer)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)),
    'viewer'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Segment suggestions (viewers → editors/admins)
-- ---------------------------------------------------------------------------

create type public.suggestion_status as enum ('pending', 'approved', 'rejected');
create type public.suggestion_kind as enum ('segment', 'detail', 'edit');

create table public.segment_suggestions (
  id              uuid primary key default gen_random_uuid(),
  submitted_by    uuid not null references auth.users (id) on delete cascade,
  status          public.suggestion_status not null default 'pending',
  kind            public.suggestion_kind not null,
  title           text not null,
  payload         jsonb not null default '{}'::jsonb,
  reviewer_id     uuid references auth.users (id),
  review_note     text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index segment_suggestions_status_idx on public.segment_suggestions (status, created_at desc);
create index segment_suggestions_submitter_idx on public.segment_suggestions (submitted_by);

create trigger segment_suggestions_updated_at
  before update on public.segment_suggestions
  for each row execute function public.set_updated_at();

alter table public.segment_suggestions enable row level security;

create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select role from public.profiles where id = auth.uid()),
    'viewer'::public.user_role
  );
$$;

create or replace function public.is_editor_or_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.current_user_role() in ('editor', 'admin');
$$;

-- Viewers: insert own suggestions, read own
create policy segment_suggestions_insert_viewer
  on public.segment_suggestions for insert to authenticated
  with check (submitted_by = auth.uid());

create policy segment_suggestions_select_own
  on public.segment_suggestions for select to authenticated
  using (submitted_by = auth.uid());

-- Editors/admins: read all pending + review
create policy segment_suggestions_select_editor
  on public.segment_suggestions for select to authenticated
  using (public.is_editor_or_admin());

create policy segment_suggestions_update_editor
  on public.segment_suggestions for update to authenticated
  using (public.is_editor_or_admin())
  with check (public.is_editor_or_admin());

-- ---------------------------------------------------------------------------
-- Global mesh writes for editors/admins
-- ---------------------------------------------------------------------------

create policy timeline_nodes_global_insert_editor
  on public.timeline_nodes for insert to authenticated
  with check (mesh_source = 'global' and owner_id is null and public.is_editor_or_admin());

create policy timeline_nodes_global_update_editor
  on public.timeline_nodes for update to authenticated
  using (mesh_source = 'global' and public.is_editor_or_admin())
  with check (mesh_source = 'global' and owner_id is null);

create policy timeline_nodes_global_delete_editor
  on public.timeline_nodes for delete to authenticated
  using (mesh_source = 'global' and public.is_editor_or_admin());
