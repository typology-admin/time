import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { loadLocaleMessages, messagesFor, setRuntimeLocale, type Locale } from './index'
import type { Messages } from './types'
import { SUPPORTED_LOCALES } from './types'

const STORAGE_KEY = 'time-locale'

function readStoredLocale(): Locale {
  if (typeof window === 'undefined') return 'en'
  const stored = localStorage.getItem(STORAGE_KEY)
  if (SUPPORTED_LOCALES.some((l) => l.id === stored)) return stored as Locale
  return 'en'
}

interface LocaleContextValue {
  locale: Locale
  setLocale: (locale: Locale) => void
  t: Messages
}

const LocaleContext = createContext<LocaleContextValue | null>(null)

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(readStoredLocale)
  const [messages, setMessages] = useState<Messages>(() => messagesFor(readStoredLocale()))

  useEffect(() => {
    setRuntimeLocale(locale)
    localStorage.setItem(STORAGE_KEY, locale)
    let cancelled = false
    void loadLocaleMessages(locale).then((next) => {
      if (!cancelled) setMessages(next)
    })
    return () => {
      cancelled = true
    }
  }, [locale])

  const setLocale = useCallback((next: Locale) => setLocaleState(next), [])
  const value = useMemo(
    () => ({ locale, setLocale, t: messages }),
    [locale, setLocale, messages],
  )

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
}

export function useLocaleContext(): LocaleContextValue {
  const ctx = useContext(LocaleContext)
  if (!ctx) throw new Error('useLocale must be used within LocaleProvider')
  return ctx
}
