import type { LodTier } from '../../data/types/timeline'
import { LOD_TIERS } from './tiers'

/** Visual stack: human lifespans on top, galactic scale on the bottom row. */
export const DISPLAY_TIERS_TOP_TO_BOTTOM: readonly LodTier[] = [
  ...LOD_TIERS,
].reverse() as LodTier[]
