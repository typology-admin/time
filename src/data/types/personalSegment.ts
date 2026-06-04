/** User-defined lifespan stored in localStorage (browser-local only). */
export interface PersonalSegment {
  birthYear: number
  endYear: number
  label?: string
  /** When false, values are kept but the band is hidden. Default true. */
  enabled?: boolean
}
