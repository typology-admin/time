import type { SegmentDetailKind } from '../../data/segmentDetails'

/** Small SVG glyphs for expanded detail events (infographic-style highlights). */
export function DetailEventIcon({
  kind,
  size = 12,
}: {
  kind: SegmentDetailKind | string
  size?: number
}) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 16 16',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.5,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true as const,
  }

  switch (kind) {
    case 'birth':
      return (
        <svg {...common}>
          <circle cx="8" cy="8" r="5.5" />
          <path d="M8 5.5v5M5.5 8h5" />
        </svg>
      )
    case 'death':
      return (
        <svg {...common}>
          <path d="M8 2.5v11M4.5 6.5h7" />
          <path d="M5.5 11.5h5" />
        </svg>
      )
    case 'marriage':
      return (
        <svg {...common}>
          <circle cx="5.5" cy="6.5" r="2.2" />
          <circle cx="10.5" cy="6.5" r="2.2" />
          <path d="M7.2 8.2 8 9.2l.8-1" />
          <path d="M8 9.2v3.3" />
        </svg>
      )
    case 'child':
      return (
        <svg {...common}>
          <circle cx="8" cy="4.5" r="2" />
          <path d="M5 13.5c.6-2.2 1.8-3.5 3-3.5s2.4 1.3 3 3.5" />
          <path d="M8 8.5v2" />
        </svg>
      )
    case 'award':
      return (
        <svg {...common}>
          <circle cx="8" cy="6" r="3.2" />
          <path d="M6.2 9.2 5 13.5l3-1.5 3 1.5-1.2-4.3" />
        </svg>
      )
    case 'publication':
    case 'work':
      return (
        <svg {...common}>
          <path d="M4 3.5h6.5a1.5 1.5 0 0 1 1.5 1.5V13H5.5A1.5 1.5 0 0 0 4 14.5z" />
          <path d="M4 3.5v11" />
          <path d="M6.5 6.5h4M6.5 9h4" />
        </svg>
      )
    case 'location':
      return (
        <svg {...common}>
          <path d="M8 13.5s4-3.6 4-6.5a4 4 0 1 0-8 0c0 2.9 4 6.5 4 6.5z" />
          <circle cx="8" cy="7" r="1.4" />
        </svg>
      )
    case 'family':
      return (
        <svg {...common}>
          <circle cx="5" cy="5.5" r="1.8" />
          <circle cx="11" cy="5.5" r="1.8" />
          <circle cx="8" cy="10.5" r="1.6" />
          <path d="M5 7.5v2.2c0 .8.7 1.5 1.5 1.5h3c.8 0 1.5-.7 1.5-1.5V7.5" />
        </svg>
      )
    case 'relationship':
      return (
        <svg {...common}>
          <path d="M8 13.2 3.8 9A2.6 2.6 0 0 1 8 5.6 2.6 2.6 0 0 1 12.2 9z" />
        </svg>
      )
    default:
      return (
        <svg {...common}>
          <circle cx="8" cy="8" r="2" fill="currentColor" stroke="none" />
        </svg>
      )
  }
}

export function detailKindLabel(kind: SegmentDetailKind | string): string {
  switch (kind) {
    case 'birth':
      return 'Birth'
    case 'death':
      return 'Death'
    case 'marriage':
      return 'Marriage'
    case 'child':
      return 'Family'
    case 'award':
      return 'Award'
    case 'publication':
      return 'Publication'
    case 'work':
      return 'Work'
    case 'location':
      return 'Place'
    case 'family':
      return 'Family'
    case 'relationship':
      return 'Relation'
    default:
      return 'Event'
  }
}
