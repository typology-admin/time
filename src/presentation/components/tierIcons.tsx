import type { ReactNode } from 'react'
import type { LodTier } from '../../data/types/timeline'

interface TierIconProps {
  tier: LodTier
  size?: number
}

function IconSvg({
  size,
  children,
}: {
  size: number
  children: ReactNode
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {children}
    </svg>
  )
}

const TIER_ICONS: Record<LodTier, (size: number) => ReactNode> = {
  tier_0_cosmological: (size) => (
    <IconSvg size={size}>
      <circle cx="12" cy="12" r="2" fill="currentColor" stroke="none" />
      <path d="M12 2v4M12 18v4M2 12h4M18 12h4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M4.9 19.1l2.8-2.8M16.3 7.7l2.8-2.8" />
    </IconSvg>
  ),
  tier_1_galactic: (size) => (
    <IconSvg size={size}>
      <path d="M12 12c3.5-4 8-4.5 8-4.5s-1 4.5-4.5 8-8 4.5-8 4.5 1-4.5 4.5-8z" />
      <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
    </IconSvg>
  ),
  tier_1_stellar: (size) => (
    <IconSvg size={size}>
      <path d="M12 3l1.6 4.9L18.5 9l-4.9 1.6L12 15.5 10.4 10.6 5.5 9l4.9-1.6L12 3z" />
    </IconSvg>
  ),
  tier_2_planetary: (size) => (
    <IconSvg size={size}>
      <circle cx="12" cy="12" r="5" />
      <ellipse cx="12" cy="12" rx="9" ry="3" transform="rotate(-20 12 12)" />
    </IconSvg>
  ),
  tier_2_geologic: (size) => (
    <IconSvg size={size}>
      <path d="M4 18l4-6 4 3 4-8 4 11" />
      <path d="M3 18h18" />
    </IconSvg>
  ),
  tier_2_paleoclimate: (size) => (
    <IconSvg size={size}>
      <path d="M12 3v18M8 7c0 2.2 1.8 4 4 4s4-1.8 4-4M8 17c0-2.2 1.8-4 4-4s4 1.8 4 4" />
    </IconSvg>
  ),
  tier_3_evolution: (size) => (
    <IconSvg size={size}>
      <path d="M12 4c-3 4-3 8 0 12M12 4c3 4 3 8 0 12M8 10h8M8 14h8" />
    </IconSvg>
  ),
  tier_3_era: (size) => (
    <IconSvg size={size}>
      <path d="M6 20V8l6-4 6 4v12" />
      <path d="M9 20v-6h6v6" />
    </IconSvg>
  ),
  tier_4_cultural: (size) => (
    <IconSvg size={size}>
      <circle cx="8" cy="10" r="2.5" />
      <circle cx="16" cy="8" r="2.5" />
      <circle cx="12" cy="16" r="2.5" />
      <path d="M10 11.5l2 2M14 10l-2 4" />
    </IconSvg>
  ),
  tier_4_technology: (size) => (
    <IconSvg size={size}>
      <rect x="5" y="5" width="14" height="14" rx="2" />
      <path d="M9 9h6M9 12h6M9 15h4" />
    </IconSvg>
  ),
  tier_5_human: (size) => (
    <IconSvg size={size}>
      <circle cx="12" cy="7" r="3" />
      <path d="M6 20c0-3.3 2.7-6 6-6s6 2.7 6 6" />
    </IconSvg>
  ),
  tier_6_science: (size) => (
    <IconSvg size={size}>
      <circle cx="12" cy="12" r="2" />
      <ellipse cx="12" cy="12" rx="9" ry="3.5" />
      <ellipse cx="12" cy="12" rx="9" ry="3.5" transform="rotate(60 12 12)" />
      <ellipse cx="12" cy="12" rx="9" ry="3.5" transform="rotate(120 12 12)" />
    </IconSvg>
  ),
  tier_7_economy: (size) => (
    <IconSvg size={size}>
      <path d="M4 18V8M10 18V5M16 18v-8M22 18H2" />
    </IconSvg>
  ),
  tier_8_environment: (size) => (
    <IconSvg size={size}>
      <path d="M12 21c-4-3.5-7-7-7-11a7 7 0 0 1 14 0c0 4-3 7.5-7 11z" />
      <path d="M12 11v6" />
    </IconSvg>
  ),
  tier_9_health: (size) => (
    <IconSvg size={size}>
      <path d="M12 21s-7-4.5-7-10a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 5.5-7 10-7 10z" />
    </IconSvg>
  ),
  tier_10_religion: (size) => (
    <IconSvg size={size}>
      <path d="M12 4v16M8 8h8M6 20h12" />
      <path d="M9 8V6h6v2" />
    </IconSvg>
  ),
  tier_11_linguistic: (size) => (
    <IconSvg size={size}>
      <path d="M4 6h16M4 12h10M4 18h14" />
      <path d="M18 10l2 2-2 2" />
    </IconSvg>
  ),
  tier_12_agricultural: (size) => (
    <IconSvg size={size}>
      <path d="M12 21V10M12 10C12 6 8 4 6 4c0 4 2 6 6 6M12 10c0-4 4-6 6-6-0 4-2 6-6 6" />
    </IconSvg>
  ),
  tier_13_misc: (size) => (
    <IconSvg size={size}>
      <circle cx="7" cy="12" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="17" cy="12" r="1.5" fill="currentColor" stroke="none" />
    </IconSvg>
  ),
  tier_14_news: (size) => (
    <IconSvg size={size}>
      <path d="M6 4h12a1 1 0 0 1 1 1v14l-4-2-4 2-4-2-4 2V5a1 1 0 0 1 1-1z" />
      <path d="M8 8h8M8 11h8M8 14h5" />
    </IconSvg>
  ),
  tier_15_weather: (size) => (
    <IconSvg size={size}>
      <path d="M8 17a4 4 0 1 1 1.2-7.9A5 5 0 0 1 19 11a3 3 0 0 1 .5 6H8" />
      <path d="M12 3v2M4.2 5.2l1.4 1.4M3 12h2" />
    </IconSvg>
  ),
}

/** Compact row icon for collapsed tier sidebar. */
export function TierIcon({ tier, size = 14 }: TierIconProps) {
  const render = TIER_ICONS[tier]
  return <>{render ? render(size) : TIER_ICONS.tier_13_misc(size)}</>
}
