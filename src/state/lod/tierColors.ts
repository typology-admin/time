import type { LodTier } from '../../data/types/timeline'
import type { TierAccentHueOverrides } from '../tierAccentColors'

function tierHash01(tier: LodTier): number {
  let hash = 0
  for (let i = 0; i < tier.length; i++) hash = tier.charCodeAt(i) + ((hash << 5) - hash)
  return (Math.abs(hash) % 1000) / 1000
}

function tierHueRange(tier: LodTier): { hueMin: number; hueMax: number } {
  const anchor = 40 + tierHash01(tier) * 220
  return { hueMin: anchor - 12, hueMax: anchor + 12 }
}

export interface TierColorRange {
  hueMin: number
  hueMax: number
}

/**
 * Distinct hue bands per LOD row (reference palette: sky, lime, violet, pink, yellow, green).
 * Galactic = violet; cultural = coral/pink — intentionally far apart.
 */
export const TIER_COLOR_RANGES: Record<LodTier, TierColorRange> = {
  tier_0_cosmological: { hueMin: 278, hueMax: 292 },
  tier_5_human: { hueMin: 192, hueMax: 208 },
  tier_7_economy: { hueMin: 215, hueMax: 228 },
  tier_6_science: { hueMin: 98, hueMax: 128 },
  tier_4_cultural: { hueMin: 2, hueMax: 22 },
  tier_3_era: { hueMin: 32, hueMax: 52 },
  tier_2_geologic: { hueMin: 132, hueMax: 158 },
  tier_1_galactic: { hueMin: 262, hueMax: 282 },
  tier_1_stellar: { hueMin: 248, hueMax: 268 },
  tier_2_planetary: { hueMin: 210, hueMax: 230 },
  tier_2_paleoclimate: { hueMin: 168, hueMax: 188 },
  tier_3_evolution: { hueMin: 118, hueMax: 138 },
  tier_4_technology: { hueMin: 205, hueMax: 225 },
  tier_8_environment: { hueMin: 138, hueMax: 158 },
  tier_9_health: { hueMin: 348, hueMax: 8 },
  tier_10_religion: { hueMin: 38, hueMax: 58 },
  tier_11_linguistic: { hueMin: 278, hueMax: 298 },
  tier_12_agricultural: { hueMin: 78, hueMax: 98 },
  tier_13_misc: { hueMin: 0, hueMax: 18 },
  tier_14_news: { hueMin: 12, hueMax: 32 },
  tier_15_weather: { hueMin: 188, hueMax: 208 },
}

/** Row band / sidebar accent anchor per tier. */
export const TIER_ANCHOR_HUE: Record<LodTier, number> = {
  tier_0_cosmological: 285,
  tier_1_galactic: 272,
  tier_1_stellar: 258,
  tier_2_planetary: 220,
  tier_2_geologic: 145,
  tier_2_paleoclimate: 178,
  tier_3_evolution: 128,
  tier_3_era: 42,
  tier_4_cultural: 12,
  tier_4_technology: 215,
  tier_5_human: 200,
  tier_7_economy: 220,
  tier_6_science: 108,
  tier_8_environment: 148,
  tier_9_health: 358,
  tier_10_religion: 48,
  tier_11_linguistic: 288,
  tier_12_agricultural: 88,
  tier_13_misc: 8,
  tier_14_news: 22,
  tier_15_weather: 198,
}

export const TIER_BAND_TINT: Record<LodTier, string> = {
  tier_0_cosmological: 'var(--tier-1-tint)',
  tier_5_human: 'var(--tier-5-tint)',
  tier_7_economy: 'var(--tier-7-tint)',
  tier_6_science: 'var(--tier-6-tint)',
  tier_4_cultural: 'var(--tier-4-tint)',
  tier_3_era: 'var(--tier-3-tint)',
  tier_2_geologic: 'var(--tier-2-tint)',
  tier_1_galactic: 'var(--tier-1-tint)',
  tier_1_stellar: 'var(--tier-1-tint)',
  tier_2_planetary: 'var(--tier-2-tint)',
  tier_2_paleoclimate: 'var(--tier-2-tint)',
  tier_3_evolution: 'var(--tier-6-tint)',
  tier_4_technology: 'var(--tier-4-tint)',
  tier_8_environment: 'var(--tier-2-tint)',
  tier_9_health: 'var(--tier-5-tint)',
  tier_10_religion: 'var(--tier-3-tint)',
  tier_11_linguistic: 'var(--tier-4-tint)',
  tier_12_agricultural: 'var(--tier-6-tint)',
  tier_13_misc: 'var(--tier-3-tint)',
  tier_14_news: 'var(--tier-3-tint)',
  tier_15_weather: 'var(--tier-5-tint)',
}

function hash01(text: string): number {
  let hash = 0
  for (let i = 0; i < text.length; i++) hash = text.charCodeAt(i) + ((hash << 5) - hash)
  return (Math.abs(hash) % 1000) / 1000
}

let tierHueOverrides: TierAccentHueOverrides = {}

/** Apply user row-color overrides before canvas draw / label render. */
export function setTierHueOverrides(overrides: TierAccentHueOverrides): void {
  tierHueOverrides = overrides
}

export function defaultTierAccentHue(tier: LodTier): number {
  return TIER_ANCHOR_HUE[tier] ?? 40 + tierHash01(tier) * 220
}

export function resolveTierAccentHue(
  tier: LodTier,
  overrides: TierAccentHueOverrides = {},
): number {
  const custom = overrides[tier]
  if (typeof custom === 'number' && Number.isFinite(custom)) {
    return ((custom % 360) + 360) % 360
  }
  return defaultTierAccentHue(tier)
}

export function tierAnchorHue(tier: LodTier): number {
  const custom = tierHueOverrides[tier]
  if (typeof custom === 'number' && Number.isFinite(custom)) {
    return ((custom % 360) + 360) % 360
  }
  return defaultTierAccentHue(tier)
}

export function tierSegmentHue(tier: LodTier, category: string): number {
  const custom = tierHueOverrides[tier]
  if (typeof custom === 'number' && Number.isFinite(custom)) {
    return tierAnchorHue(tier) - 12 + hash01(category) * 24
  }
  const range = TIER_COLOR_RANGES[tier] ?? tierHueRange(tier)
  const { hueMin, hueMax } = range
  return hueMin + hash01(category) * (hueMax - hueMin)
}

/** Economy row uses low-saturation greys instead of a hue band. */
function tierSegmentHsl(
  tier: LodTier,
  category: string,
  theme: CanvasTheme,
): { hue: number; sat: number; light: number } {
  const hue = tierSegmentHue(tier, category)
  if (tier === 'tier_7_economy') {
    if (theme === 'dark') {
      return { hue, sat: 12, light: 58 + hash01(category) * 10 }
    }
    return { hue, sat: 12, light: 62 + hash01(category) * 10 }
  }
  const { sat, light } = canvasPalette(theme)
  return { hue, sat, light }
}

export type CanvasTheme = 'light' | 'dark'

export function getCanvasTheme(): CanvasTheme {
  if (typeof document === 'undefined') return 'light'
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
}

export interface CanvasPalette {
  gridMinor: string
  gridMajor: string
  gridAxis: string
  gridOrigin: string
  gridNow: string
  tick: string
  segmentLabel: string
  /** Segment fill saturation (%). */
  sat: number
  /** Segment fill lightness (%). */
  light: number
  strokeLight: number
}

export function canvasPalette(theme: CanvasTheme): CanvasPalette {
  if (theme === 'dark') {
    return {
      gridMinor: 'rgba(255,255,255,0.05)',
      gridMajor: 'rgba(255,255,255,0.13)',
      gridAxis: 'rgba(255,255,255,0.14)',
      gridOrigin: 'rgba(255,255,255,0.42)',
      gridNow: 'rgba(255, 140, 110, 0.9)',
      tick: 'rgba(255,255,255,0.45)',
      segmentLabel: 'rgba(250,250,250,0.96)',
      sat: 64,
      light: 66,
      strokeLight: 74,
    }
  }
  return {
    gridMinor: 'rgba(0,0,0,0.05)',
    gridMajor: 'rgba(0,0,0,0.13)',
    gridAxis: 'rgba(0,0,0,0.12)',
    gridOrigin: 'rgba(0, 0, 0, 0.32)',
    gridNow: 'rgba(200, 55, 45, 0.82)',
    tick: 'rgba(0,0,0,0.5)',
    segmentLabel: 'rgba(9,9,11,0.92)',
    sat: 58,
    light: 74,
    strokeLight: 48,
  }
}

export function tierBandFill(tier: LodTier, theme: CanvasTheme): string {
  const hue = tierAnchorHue(tier)
  if (tier === 'tier_7_economy') {
    if (theme === 'dark') {
      return `hsla(${hue}, 8%, 26%, 0.28)`
    }
    return `hsla(${hue}, 10%, 82%, 0.4)`
  }
  if (theme === 'dark') {
    return `hsla(${hue}, 52%, 28%, 0.22)`
  }
  return `hsla(${hue}, 55%, 88%, 0.35)`
}

export function segmentColor(
  tier: LodTier,
  category: string,
  theme: CanvasTheme,
  alpha: number,
): string {
  const { hue, sat, light } = tierSegmentHsl(tier, category, theme)
  return `hsla(${hue}, ${sat}%, ${light}%, ${alpha})`
}

export type SegmentBarEmphasis = 'normal' | 'emphasized' | 'dimmed'

/** Vibrant pastel fills for timeline bars — readable dark labels on light theme. */
export function segmentBarFill(
  tier: LodTier,
  category: string,
  theme: CanvasTheme,
  options?: { isDetail?: boolean; isCollection?: boolean; emphasis?: SegmentBarEmphasis },
): string {
  const { hue, sat, light } = tierSegmentHsl(tier, category, theme)
  const emphasis = options?.emphasis ?? 'normal'
  if (options?.isCollection) {
    const alpha = theme === 'dark' ? 0.72 : 0.78
    return `hsla(${hue}, ${Math.min(sat + 8, 72)}%, ${light}%, ${alpha})`
  }
  if (tier === 'tier_7_economy') {
    let alpha = options?.isDetail ? 0.88 : 0.94
    let effSat = sat
    let effLight = light
    if (emphasis === 'emphasized') {
      effSat = Math.min(sat + 18, 42)
      effLight = theme === 'dark' ? light + 8 : light - 6
      alpha = 0.98
    } else if (emphasis === 'dimmed') {
      effSat = Math.max(sat - 6, 4)
      alpha = options?.isDetail ? 0.5 : 0.58
    }
    return `hsla(${hue}, ${effSat}%, ${effLight}%, ${alpha})`
  }
  if (emphasis === 'emphasized') {
    const alpha = options?.isDetail ? 0.92 : 0.98
    if (theme === 'dark') {
      return `hsla(${hue}, 78%, 58%, ${alpha})`
    }
    return `hsla(${hue}, 78%, 58%, ${alpha})`
  }
  if (emphasis === 'dimmed') {
    const alpha = options?.isDetail ? 0.42 : 0.48
    if (theme === 'dark') {
      return `hsla(${hue}, 32%, 46%, ${alpha})`
    }
    return `hsla(${hue}, 24%, 78%, ${alpha})`
  }
  if (theme === 'dark') {
    const alpha = options?.isDetail ? 0.88 : 0.96
    return `hsla(${hue}, 62%, 56%, ${alpha})`
  }
  const alpha = options?.isDetail ? 0.85 : 0.92
  return `hsla(${hue}, 54%, 72%, ${alpha})`
}

export function segmentBarStroke(
  tier: LodTier,
  category: string,
  theme: CanvasTheme,
  highlighted?: boolean,
): string {
  const { hue, sat, light } = tierSegmentHsl(tier, category, theme)
  const alpha = highlighted ? 0.95 : 0.55
  if (tier === 'tier_7_economy') {
    const strokeLight = theme === 'dark' ? light + 14 : light - 18
    return `hsla(${hue}, ${sat + 4}%, ${strokeLight}%, ${alpha})`
  }
  if (theme === 'dark') {
    return `hsla(${hue}, 68%, 72%, ${highlighted ? 0.95 : 0.78})`
  }
  return `hsla(${hue}, 58%, 46%, ${alpha})`
}

/** Soft fill for meta timeframe underlay bands behind other segments. */
export function segmentUnderlayFill(
  tier: LodTier,
  category: string,
  theme: CanvasTheme,
  emphasized = false,
): string {
  const { hue, sat, light } = tierSegmentHsl(tier, category, theme)
  if (theme === 'dark') {
    return `hsla(${hue}, ${Math.min(sat + 4, 48)}%, ${light}%, ${emphasized ? 0.34 : 0.2})`
  }
  return `hsla(${hue}, ${Math.max(sat - 8, 18)}%, ${Math.min(light + 6, 88)}%, ${emphasized ? 0.26 : 0.15})`
}

export function segmentUnderlayStroke(
  tier: LodTier,
  category: string,
  theme: CanvasTheme,
  emphasized = false,
): string {
  const { hue, sat } = tierSegmentHsl(tier, category, theme)
  if (theme === 'dark') {
    return `hsla(${hue}, 50%, 62%, ${emphasized ? 0.45 : 0.28})`
  }
  return `hsla(${hue}, ${Math.min(sat, 42)}%, 42%, ${emphasized ? 0.32 : 0.18})`
}

export function segmentAccentCss(tier: LodTier, category: string): string {
  const theme = getCanvasTheme()
  const { hue, sat, light } = tierSegmentHsl(tier, category, theme)
  if (tier === 'tier_7_economy') {
    return `hsl(${hue}, ${sat + 2}%, ${theme === 'dark' ? light + 6 : light - 14}%)`
  }
  return `hsl(${hue}, 52%, 44%)`
}

/** Sidebar row accent — matches the row's segment palette anchor. */
export function tierRowAccentCss(tier: LodTier): string {
  return segmentAccentCss(tier, 'row')
}

export function tierAccentCssFromHue(tier: LodTier, hue: number, theme: CanvasTheme = getCanvasTheme()): string {
  const h = ((hue % 360) + 360) % 360
  if (tier === 'tier_7_economy') {
    return theme === 'dark' ? `hsl(${h}, 10%, 58%)` : `hsl(${h}, 12%, 42%)`
  }
  return theme === 'dark' ? `hsl(${h}, 62%, 62%)` : `hsl(${h}, 58%, 42%)`
}
