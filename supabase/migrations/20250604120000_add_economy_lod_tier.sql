-- Economy & business LOD row (companies, crises, macro eras)
do $$
begin
  if not exists (
    select 1
    from pg_enum e
    join pg_type t on e.enumtypid = t.oid
    join pg_namespace n on t.typnamespace = n.oid
    where n.nspname = 'public'
      and t.typname = 'lod_tier'
      and e.enumlabel = 'tier_7_economy'
  ) then
    alter type public.lod_tier add value 'tier_7_economy';
  end if;
end
$$;
