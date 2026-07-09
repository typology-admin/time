import type { Locale, Messages } from './types'
import { de } from './messages/de'
import { en } from './messages/en'
import { es } from './messages/es'
import { fr } from './messages/fr'
import { sv } from './messages/sv'

export type { Locale, Messages }
export { SUPPORTED_LOCALES } from './types'
export { en, de, sv, fr, es }

const messages: Record<Locale, Messages> = {
  en,
  de,
  sv,
  fr,
  es,
}

let runtimeLocale: Locale = 'en'

export function getLocale(): Locale {
  return runtimeLocale
}

export function setRuntimeLocale(locale: Locale) {
  runtimeLocale = locale
  document.documentElement.lang = locale
}

export function messagesFor(locale: Locale): Messages {
  return messages[locale] ?? en
}

export function tierLabelFor(locale: Locale, tier: keyof Messages['tiers']): string | undefined {
  return messagesFor(locale).tiers[tier]
}

export function tierDescriptionFor(locale: Locale, tier: keyof Messages['tierDescriptions']): string | undefined {
  return messagesFor(locale).tierDescriptions[tier]
}
