import type { LodTier, MeshSource, TimelineNode, ViewportBounds } from '../types/timeline'
import { getSupabaseConfigError } from '../supabase/env'
import { supabase } from '../supabase/client'

export interface FetchTimelineParams {
  viewport: ViewportBounds
  lodTiers: LodTier[]
  mesh?: MeshSource
  ownerId?: string | null
}

export async function fetchTimelineNodes({
  viewport,
  lodTiers,
  mesh = 'global',
  ownerId = null,
}: FetchTimelineParams): Promise<TimelineNode[]> {
  const configError = getSupabaseConfigError()
  if (configError) {
    throw new Error(configError)
  }

  const { data, error } = await supabase.rpc('fetch_timeline_nodes_in_viewport', {
    p_time_min: viewport.timeMin,
    p_time_max: viewport.timeMax,
    p_lod_tiers: lodTiers,
    p_mesh: mesh,
    p_owner_id: ownerId ?? undefined,
  })

  if (error) {
    throw new Error(error.message)
  }

  return (data ?? []) as TimelineNode[]
}
