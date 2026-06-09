-- Admin controls for LOD band default visibility.

create or replace function public.is_admin()
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    return false;
  end if;

  -- Timeline app profiles (local / when auth_roles migration is applied)
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
      and table_name = 'profiles'
      and column_name = 'role'
  ) then
    return exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    );
  end if;

  -- Shared Supabase project (webshop admin_users)
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'admin_users'
  ) then
    return exists (
      select 1 from public.admin_users where user_id = auth.uid()
    );
  end if;

  return false;
end;
$$;

grant execute on function public.is_admin() to authenticated;

comment on function public.is_admin is
  'True when the authenticated user has the admin role.';

drop policy if exists lod_bands_admin_update on public.lod_bands;
create policy lod_bands_admin_update
  on public.lod_bands
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create or replace function public.admin_update_lod_band(
  p_band_id         public.lod_tier,
  p_default_visible boolean,
  p_reveal_mode     public.lod_reveal_mode default null
)
returns public.lod_bands
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.lod_bands;
begin
  if not public.is_admin() then
    raise exception 'Admin role required';
  end if;

  update public.lod_bands
  set
    default_visible = p_default_visible,
    reveal_mode = coalesce(p_reveal_mode, reveal_mode),
    updated_at = now()
  where id = p_band_id
  returning * into v_row;

  if v_row.id is null then
    raise exception 'LOD band not found: %', p_band_id;
  end if;

  return v_row;
end;
$$;

comment on function public.admin_update_lod_band is
  'Admin-only: toggle whether an LOD band is visible by default for all users.';

grant execute on function public.admin_update_lod_band(public.lod_tier, boolean, public.lod_reveal_mode)
  to authenticated;
