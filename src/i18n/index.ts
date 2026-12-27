import type { Locale, Messages } from './types'
import { en } from './messages/en'

export type { Locale, Messages }
export { SUPPORTED_LOCALES } from './types'
export { en }

const cache: Partial<Record<Locale, Messages>> = { en }

const loaders: Record<Exclude<Locale, 'en'>, () => Promise<{ [key: string]: Messages }>> = {
  de: () => import('./messages/de'),
  sv: () => import('./messages/sv'),
  fr: () => import('./messages/fr'),
  es: () => import('./messages/es'),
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
  return cache[locale] ?? en
}

export async function loadLocaleMessages(locale: Locale): Promise<Messages> {
  const hit = cache[locale]
  if (hit) return hit
  if (locale === 'en') return en
  const mod = await loaders[locale]()
  const messages = mod[locale] ?? en
  cache[locale] = messages
  return messages
}

export function tierLabelFor(locale: Locale, tier: keyof Messages['tiers']): string | undefined {
  return messagesFor(locale).tiers[tier]
}

export function tierDescriptionFor(locale: Locale, tier: keyof Messages['tierDescriptions']): string | undefined {
  return messagesFor(locale).tierDescriptions[tier]
}
