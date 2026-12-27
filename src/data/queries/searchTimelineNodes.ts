import type { ViewportBounds } from '../types/timeline'
import { getInitError, getSupabase, initSupabase } from '../supabase/bootstrap'
import type { TimelineNode } from '../types/timeline'

export type SegmentVisibility = 'featured' | 'standard' | 'extended' | 'search_only'

export interface SearchTimelineParams {
  query: string
  viewport?: ViewportBounds
  visibilityLevels?: SegmentVisibility[]
  limit?: number
}

export async function searchTimelineNodes({
  query,
  viewport = { timeMin: -13_800_000_000, timeMax: 10_000_000_000 },
  visibilityLevels = ['featured', 'standard', 'extended', 'search_only'],
  limit = 100,
}: SearchTimelineParams): Promise<TimelineNode[]> {
  await initSupabase()
  const configError = getInitError()
  if (configError) return []

  const { data, error } = await getSupabase().rpc('search_timeline_nodes', {
    p_query: query,
    p_time_min: viewport.timeMin,
    p_time_max: viewport.timeMax,
    p_visibility_levels: visibilityLevels,
    p_limit: limit,
  })

  if (error) throw new Error(error.message)
  return (data ?? []) as TimelineNode[]
}
