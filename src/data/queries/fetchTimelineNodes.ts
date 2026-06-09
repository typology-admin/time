import type { LodTier, MeshSource, TimelineNode, ViewportBounds } from '../types/timeline'
import { getInitError, getSupabase } from '../supabase/bootstrap'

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
  const configError = getInitError()
  if (configError) {
    throw new Error(configError)
  }

  const { data, error } = await getSupabase().rpc('fetch_timeline_nodes_in_viewport', {
    p_time_min: viewport.timeMin,
    p_time_max: viewport.timeMax,
    p_lod_tiers: lodTiers,
    p_mesh: mesh,
    p_owner_id: ownerId ?? undefined,
    p_visibility_levels: ['featured', 'standard'],
  })

  if (error) {
    throw new Error(error.message)
  }

  return (data ?? []) as TimelineNode[]
}
