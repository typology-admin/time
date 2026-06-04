import type { LodTier } from '../../data/types/timeline'

export interface TierColorRange {
  hueMin: number
  hueMax: number
}

/** Distinct hue band per LOD row (human = cool blue, galactic = violet). */
export const TIER_COLOR_RANGES: Record<LodTier, TierColorRange> = {
  tier_5_human: { hueMin: 198, hueMax: 228 },
  tier_6_science: { hueMin: 168, hueMax: 188 },
  tier_4_cultural: { hueMin: 268, hueMax: 298 },
  tier_3_era: { hueMin: 28, hueMax: 48 },
  tier_2_geologic: { hueMin: 128, hueMax: 158 },
  tier_1_galactic: { hueMin: 278, hueMax: 308 },
}

export const TIER_BAND_TINT: Record<LodTier, string> = {
  tier_5_human: 'var(--tier-5-tint)',
  tier_6_science: 'var(--tier-6-tint)',
  tier_4_cultural: 'var(--tier-4-tint)',
  tier_3_era: 'var(--tier-3-tint)',
  tier_2_geologic: 'var(--tier-2-tint)',
  tier_1_galactic: 'var(--tier-1-tint)',
}

function hash01(text: string): number {
  let hash = 0
  for (let i = 0; i < text.length; i++) hash = text.charCodeAt(i) + ((hash << 5) - hash)
  return (Math.abs(hash) % 1000) / 1000
}

export function tierSegmentHue(tier: LodTier, category: string): number {
  const { hueMin, hueMax } = TIER_COLOR_RANGES[tier]
  return hueMin + hash01(category) * (hueMax - hueMin)
}

export type CanvasTheme = 'light' | 'dark'

export function getCanvasTheme(): CanvasTheme {
  if (typeof document === 'undefined') return 'light'
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
}

export interface CanvasPalette {
  gridMinor: string
  gridAxis: string
  gridOrigin: string
  gridNow: string
  tick: string
  segmentLabel: string
  sat: number
  light: number
  strokeLight: number
}

export function canvasPalette(theme: CanvasTheme): CanvasPalette {
  if (theme === 'dark') {
    return {
      gridMinor: 'rgba(255,255,255,0.06)',
      gridAxis: 'rgba(255,255,255,0.14)',
      gridOrigin: 'rgba(255,255,255,0.42)',
      gridNow: 'rgba(255, 140, 110, 0.9)',
      tick: 'rgba(255,255,255,0.45)',
      segmentLabel: 'rgba(250,250,250,0.96)',
      sat: 48,
      light: 62,
      strokeLight: 55,
    }
  }
  return {
    gridMinor: 'rgba(0,0,0,0.06)',
    gridAxis: 'rgba(0,0,0,0.12)',
    gridOrigin: 'rgba(0, 0, 0, 0.32)',
    gridNow: 'rgba(200, 55, 45, 0.82)',
    tick: 'rgba(0,0,0,0.5)',
    segmentLabel: 'rgba(9,9,11,0.92)',
    sat: 42,
    light: 48,
    strokeLight: 42,
  }
}

export function tierBandFill(tier: LodTier, theme: CanvasTheme): string {
  const alpha = theme === 'dark' ? 0.12 : 0.07
  const mid = (TIER_COLOR_RANGES[tier].hueMin + TIER_COLOR_RANGES[tier].hueMax) / 2
  const light = theme === 'dark' ? 18 : 94
  return `hsla(${mid}, 55%, ${light}%, ${alpha})`
}

export function segmentColor(
  tier: LodTier,
  category: string,
  theme: CanvasTheme,
  alpha: number,
): string {
  const hue = tierSegmentHue(tier, category)
  const { sat, light } = canvasPalette(theme)
  return `hsla(${hue}, ${sat}%, ${light}%, ${alpha})`
}

/** Muted fill for timeline bars — visible hue, toned down for label contrast. */
export function segmentBarFill(
  tier: LodTier,
  category: string,
  theme: CanvasTheme,
  options?: { isDetail?: boolean },
): string {
  const hue = tierSegmentHue(tier, category)
  if (theme === 'dark') {
    const alpha = options?.isDetail ? 0.8 : 0.88
    return `hsla(${hue}, 36%, 52%, ${alpha})`
  }
  const alpha = options?.isDetail ? 0.82 : 0.9
  return `hsla(${hue}, 38%, 74%, ${alpha})`
}

export function segmentBarStroke(
  tier: LodTier,
  category: string,
  theme: CanvasTheme,
  highlighted?: boolean,
): string {
  const hue = tierSegmentHue(tier, category)
  const alpha = highlighted ? 0.95 : 0.5
  if (theme === 'dark') {
    return `hsla(${hue}, 42%, 68%, ${alpha})`
  }
  return `hsla(${hue}, 44%, 42%, ${alpha})`
}

export function segmentAccentCss(tier: LodTier, category: string): string {
  const hue = tierSegmentHue(tier, category)
  return `hsl(${hue}, 42%, 48%)`
}
