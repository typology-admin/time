import type { Messages } from '../../i18n/types'

export interface ThemeToggleProps {
  theme: 'light' | 'dark'
  onToggle: () => void
  labels?: Messages['theme']
}

export function ThemeToggle({ theme, onToggle, labels }: ThemeToggleProps) {
  const light = labels?.light ?? '☀ Light'
  const dark = labels?.dark ?? '☾ Dark'
  const switchToLight = labels?.switchToLight ?? 'Switch to light mode'
  const switchToDark = labels?.switchToDark ?? 'Switch to dark mode'
  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={onToggle}
      title={theme === 'dark' ? switchToLight : switchToDark}
      aria-label={theme === 'dark' ? switchToLight : switchToDark}
    >
      {theme === 'dark' ? light : dark}
    </button>
  )
}
