import type { LodTier, TimelineNode } from '../types/timeline'
import { getSupabase, initSupabase, tryGetSupabase } from '../supabase/bootstrap'

export async function fetchPersonalNodesInViewport(
  ownerId: string,
  timeMin: number,
  timeMax: number,
  lodTiers: LodTier[],
): Promise<TimelineNode[]> {
  await initSupabase()
  const supabase = tryGetSupabase()
  if (!supabase) return []
  const { data, error } = await supabase.rpc('fetch_timeline_nodes_in_viewport', {
    p_time_min: timeMin,
    p_time_max: timeMax,
    p_lod_tiers: lodTiers,
    p_mesh: 'personal',
    p_owner_id: ownerId,
  })
  if (error) throw error
  return (data ?? []).map((row) => ({
    id: row.id,
    mesh_source: 'personal' as const,
    owner_id: row.owner_id,
    entity_type: row.entity_type,
    title: row.title,
    time_start: row.time_start,
    time_end: row.time_end,
    lod_tier: row.lod_tier as LodTier,
    metadata: (row.metadata ?? {}) as Record<string, unknown>,
    wikidata_id: row.wikidata_id,
  }))
}

export async function createPersonalNode(input: {
  ownerId: string
  title: string
  timeStart: number
  timeEnd: number
  lodTier: LodTier
  entityType?: string
  metadata?: Record<string, unknown>
}) {
  await initSupabase()
  const supabase = getSupabase()
  const { data, error } = await supabase
    .from('timeline_nodes')
    .insert({
      mesh_source: 'personal',
      owner_id: input.ownerId,
      entity_type: input.entityType ?? 'event',
      title: input.title,
      time_start: input.timeStart,
      time_end: input.timeEnd,
      lod_tier: input.lodTier,
      metadata: { category: 'personal', ...input.metadata },
    })
    .select('id')
    .single()
  if (error) throw error
  return data.id as string
}
