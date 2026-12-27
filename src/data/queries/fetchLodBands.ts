import type { LodBand } from '../types/lodBand'
import type { LodTier } from '../types/timeline'
import { getInitError, getSupabase, initSupabase } from '../supabase/bootstrap'

export async function fetchVisibleLodBands(options?: {
  includeHidden?: boolean
  query?: string | null
}): Promise<LodBand[]> {
  await initSupabase()
  const configError = getInitError()
  if (configError) return []

  const { data, error } = await getSupabase().rpc('fetch_visible_lod_bands', {
    p_include_hidden: options?.includeHidden ?? false,
    p_query: options?.query ?? undefined,
  })

  if (error) throw new Error(error.message)
  return (data ?? []) as LodBand[]
}

export async function fetchAllLodBandsForAdmin(): Promise<LodBand[]> {
  return fetchVisibleLodBands({ includeHidden: true })
}

export async function adminUpdateLodBand(
  bandId: LodTier,
  defaultVisible: boolean,
  revealMode?: LodBand['reveal_mode'],
): Promise<LodBand> {
  await initSupabase()
  const configError = getInitError()
  if (configError) throw new Error(configError)

  const { data, error } = await getSupabase().rpc('admin_update_lod_band', {
    p_band_id: bandId,
    p_default_visible: defaultVisible,
    p_reveal_mode: revealMode,
  })

  if (error) throw new Error(error.message)
  return data as LodBand
}

export function lodBandsToDisplayTiers(bands: LodBand[]): LodTier[] {
  return [...bands].sort((a, b) => b.scale_order - a.scale_order).map((b) => b.id)
}

export function lodBandLabelMap(bands: LodBand[]): Record<string, string> {
  const out: Record<string, string> = {}
  for (const band of bands) {
    out[band.id] = band.label
    out[band.slug] = band.short_label
  }
  return out
}

export function lodBandForTier(bands: LodBand[], tier: LodTier): LodBand | undefined {
  return bands.find((band) => band.id === tier)
}
