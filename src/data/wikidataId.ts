/** Canonical `Q123` from catalog/API ids (`Q331`, `Q331-foo`, etc.). */
export function normalizeWikidataQid(raw: string | null | undefined): string | null {
  const match = raw?.match(/^(Q\d+)/i)
  return match ? match[1].toUpperCase() : null
}

/** True when a display string is still an unresolved Wikidata id (`Q123`). */
export function isUnresolvedQidLabel(label: string | null | undefined): boolean {
  return /^Q\d+$/i.test(String(label ?? '').trim())
}

export function wikidataEntityUrl(qid: string): string {
  return `https://www.wikidata.org/wiki/${qid}`
}

export function wikipediaSearchUrl(title: string, language = 'en'): string {
  return `https://${language}.wikipedia.org/w/index.php?search=${encodeURIComponent(title)}`
}
