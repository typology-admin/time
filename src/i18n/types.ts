import type { LodTier } from '../data/types/timeline'

export type Locale = 'en' | 'de' | 'sv' | 'fr' | 'es'

export const SUPPORTED_LOCALES: readonly { id: Locale; label: string }[] = [
  { id: 'en', label: 'English' },
  { id: 'de', label: 'Deutsch' },
  { id: 'sv', label: 'Svenska' },
  { id: 'fr', label: 'Français' },
  { id: 'es', label: 'Español' },
] as const

export interface Messages {
  chrome: {
    signIn: string
    account: string
    about: string
  }
  language: {
    label: string
  }
  nav: {
    navigateTime: string
    deepTime: string
    deepTimeTitle: string
    year0: string
    year0Title: string
    now: string
    nowTitle: string
    zoomOut: string
    zoomIn: string
    minimizeNav: string
    showNav: string
    searchTimeline: string
    zoom: string
  }
  theme: {
    light: string
    dark: string
    switchToLight: string
    switchToDark: string
  }
  dates: {
    bce: string
  }
  status: {
    loading: string
    loadingDetails: string
    loadingRelated: string
    loadingTheme: string
  }
  empty: {
    noEvents: string
  }
  tiers: Partial<Record<LodTier, string>>
  tierDescriptions: Partial<Record<LodTier, string>>
}
