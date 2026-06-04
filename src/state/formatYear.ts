/** Calendar year without thousands separators (1984, not 1,984). */
export function formatYearPlain(year: number): string {
  const y = Math.round(year)
  if (y < 0) return `${Math.abs(y)} BCE`
  if (y === 0) return '0'
  return String(y)
}

export function parseYearInput(raw: string): number | null {
  const trimmed = raw.trim().replace(/,/g, '')
  if (!trimmed) return null
  const n = Number(trimmed)
  return Number.isFinite(n) ? Math.round(n) : null
}
