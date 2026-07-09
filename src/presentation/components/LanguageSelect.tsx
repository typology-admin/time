import { SUPPORTED_LOCALES, type Locale } from '../../i18n/types'

export interface LanguageSelectProps {
  locale: Locale
  onChange: (locale: Locale) => void
  languageLabel?: string
}

export function LanguageSelect({ locale, onChange, languageLabel = 'Language' }: LanguageSelectProps) {
  return (
    <label className="timeline-language-select">
      <span className="timeline-language-select-label">{languageLabel}</span>
      <select
        className="timeline-language-select-input"
        value={locale}
        onChange={(e) => onChange(e.target.value as Locale)}
        aria-label="Language"
      >
        {SUPPORTED_LOCALES.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  )
}
