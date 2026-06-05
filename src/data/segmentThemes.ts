export interface SegmentTheme {
  id: string
  label: string
  /** Catalog slugs whose bars are emphasized when this theme is active. */
  slugs: string[]
}

export const SEGMENT_THEMES: SegmentTheme[] = [
  {
    id: 'classical-music',
    label: 'Classical music',
    slugs: [
      'bach',
      'jc-bach',
      'mozart',
      'beethoven',
      'haydn',
      'handel',
      'vivaldi',
      'baroque-music',
      'classical-music',
      'romantic-music',
    ],
  },
  {
    id: 'impressionism',
    label: 'Impressionism',
    slugs: ['impressionism', 'post-impression', 'van-gogh', 'monet', 'degas'],
  },
  {
    id: 'philosophy',
    label: 'Philosophy',
    slugs: [
      'ancient-philosophy',
      'enlightenment-philosophy',
      'existentialism',
      'stoicism',
      'scholasticism',
      'socrates',
      'plato',
      'aristotle',
    ],
  },
  {
    id: 'world-wars',
    label: 'World wars',
    slugs: ['ww1', 'ww2', 'interwar', 'churchill', 'uk-pm-churchill', 'us-pres-fdr'],
  },
  {
    id: 'us-presidents',
    label: 'US presidents',
    slugs: [
      'us-pres-washington',
      'us-pres-lincoln',
      'us-pres-fdr',
      'us-pres-kennedy',
      'us-pres-obama',
    ],
  },
  {
    id: 'science',
    label: 'Science & discovery',
    slugs: ['einstein', 'newton', 'darwin', 'curie', 'turing', 'relativity', 'dna-structure'],
  },
  {
    id: 'renaissance',
    label: 'Renaissance',
    slugs: ['renaissance-art', 'renaissance-era', 'rembrandt', 'leonardo', 'michelangelo'],
  },
  {
    id: 'silent-film',
    label: 'Silent film',
    slugs: [
      'silent-film',
      'charlie-chaplin',
      'buster-keaton',
      'metropolis',
      'hollywood',
      'golden-age-hollywood',
    ],
  },
]

export function nodeIdsForTheme(
  themeId: string | null,
  nodes: { id: string }[],
): Set<string> {
  const theme = SEGMENT_THEMES.find((t) => t.id === themeId)
  if (!theme) return new Set()
  const slugSet = new Set(theme.slugs)
  const ids = new Set<string>()
  for (const node of nodes) {
    if (!node.id.startsWith('demo-')) continue
    const slug = node.id.slice(5)
    if (slugSet.has(slug)) ids.add(node.id)
  }
  return ids
}
