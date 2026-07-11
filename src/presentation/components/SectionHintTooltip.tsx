import { IconInfo } from './navIcons'

export interface SectionHintTooltipProps {
  title: string
  hint: string
  hintId: string
  className?: string
}

export function SectionHintTooltip({
  title,
  hint,
  hintId,
  className = '',
}: SectionHintTooltipProps) {
  return (
    <div className={`timeline-section-heading${className ? ` ${className}` : ''}`}>
      <h3 className="timeline-section-heading-title">{title}</h3>
      <span className="timeline-hover-tooltip">
        <button
          type="button"
          className="timeline-hover-tooltip-trigger"
          aria-label={`About ${title}`}
          aria-describedby={hintId}
        >
          <IconInfo size={14} />
        </button>
        <span
          id={hintId}
          role="tooltip"
          className="timeline-section-hint-tooltip timeline-hover-tooltip-bubble"
        >
          {hint}
        </span>
      </span>
    </div>
  )
}
