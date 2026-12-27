import type { LodTier, MeshSource, TimelineNode, ViewportBounds } from '../types/timeline'
import { expandViewportForFetch } from '../../state/effectiveNodeTime'
import { getInitError, getSupabase, initSupabase } from '../supabase/bootstrap'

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
  await initSupabase()
  const configError = getInitError()
  if (configError) {
    throw new Error(configError)
  }

  const fetchViewport = expandViewportForFetch(viewport)

  const { data, error } = await getSupabase().rpc('fetch_timeline_nodes_in_viewport', {
    p_time_min: fetchViewport.timeMin,
    p_time_max: fetchViewport.timeMax,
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
