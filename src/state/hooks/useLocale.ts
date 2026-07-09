import { useCallback, useEffect, useState } from 'react'
import { messagesFor, setRuntimeLocale, type Locale } from '../../i18n'
import { SUPPORTED_LOCALES } from '../../i18n/types'

const STORAGE_KEY = 'time-locale'

function readStoredLocale(): Locale {
  if (typeof window === 'undefined') return 'en'
  const stored = localStorage.getItem(STORAGE_KEY)
  if (SUPPORTED_LOCALES.some((l) => l.id === stored)) return stored as Locale
  return 'en'
}

export function useLocale() {
  const [locale, setLocaleState] = useState<Locale>(readStoredLocale)

  useEffect(() => {
    setRuntimeLocale(locale)
    localStorage.setItem(STORAGE_KEY, locale)
  }, [locale])

  const setLocale = useCallback((next: Locale) => setLocaleState(next), [])
  const t = messagesFor(locale)

  return { locale, setLocale, t }
}
