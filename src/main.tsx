import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './app/App'
import { LocaleProvider } from './i18n/LocaleProvider'
import { loadLocaleMessages, setRuntimeLocale, type Locale } from './i18n'
import { SUPPORTED_LOCALES } from './i18n/types'
import './styles/global.css'

const stored = localStorage.getItem('time-theme')
const theme = stored === 'dark' || stored === 'light' ? stored : 'light'
document.documentElement.dataset.theme = theme
document.documentElement.style.colorScheme = theme

const storedLocale = localStorage.getItem('time-locale')
if (SUPPORTED_LOCALES.some((l) => l.id === storedLocale)) {
  const locale = storedLocale as Locale
  setRuntimeLocale(locale)
  if (locale !== 'en') void loadLocaleMessages(locale)
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LocaleProvider>
      <App />
    </LocaleProvider>
  </StrictMode>,
)
