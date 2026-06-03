import type { LodTier, MeshSource, TimelineNode, ViewportBounds } from '../types/timeline'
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
  const { data, error } = await supabase.rpc('fetch_timeline_nodes_in_viewport', {
    p_time_min: viewport.timeMin,
    p_time_max: viewport.timeMax,
    p_lod_tiers: lodTiers,
    p_mesh: mesh,
    p_owner_id: ownerId ?? undefined,
  })

  if (error) {
    throw error
  }

  return (data ?? []) as TimelineNode[]
}
