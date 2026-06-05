import { SEGMENT_THEMES } from '../../data/segmentThemes'

export interface ThemeTagCloudProps {
  activeThemeId: string | null
  onSelectTheme: (themeId: string | null) => void
}

export function ThemeTagCloud({ activeThemeId, onSelectTheme }: ThemeTagCloudProps) {
  return (
    <div className="timeline-theme-cloud">
      <p className="timeline-theme-cloud-label">Highlight by theme</p>
      <div className="timeline-theme-cloud-tags" role="list">
        {SEGMENT_THEMES.map((theme) => {
          const active = activeThemeId === theme.id
          return (
            <button
              key={theme.id}
              type="button"
              role="listitem"
              className={`timeline-theme-tag${active ? ' is-active' : ''}`}
              aria-pressed={active}
              onClick={() => onSelectTheme(active ? null : theme.id)}
            >
              {theme.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
