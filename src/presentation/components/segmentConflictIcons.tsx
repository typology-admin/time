/** Small inline markers for wars (crossed swords) and catastrophes (blast). */

export function IconCrossedSwords({ size = 11 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.35"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M3.5 2.5 12.5 13.5" />
      <path d="M12.5 2.5 3.5 13.5" />
      <path d="M2.5 4.5h3M10.5 4.5h3" />
      <path d="M4 12.5h-1.5M13.5 12.5H12" />
    </svg>
  )
}

export function IconExplosion({ size = 11 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.35"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M8 2.5v2.2M8 11.3v2.2M2.5 8h2.2M11.3 8h2.2" />
      <path d="M4.2 4.2 5.7 5.7M10.3 10.3l1.5 1.5M10.3 5.7l1.5-1.5M4.2 11.8 5.7 10.3" />
      <circle cx="8" cy="8" r="2.2" />
    </svg>
  )
}
