/**
 * High-density people & office-holder rows (merged by build-demo-catalog.mjs).
 * [slug, entity_type, title, time_start, time_end, lod_tier, category, wikidata_id, facet?]
 */
import {
  DE_CHANCELLORS_DATA,
  UK_PMS_DATA,
  US_PRESIDENTS_DATA,
} from './office-leaders-data.mjs'

const CURRENT_YEAR = 2026

/** @param {[string, string, number, number|null, string, [number, number, string?][]][]} data */
function officeCatalogRows(data, facet, defaultTermLabel) {
  /** @type {Record<string, { start: number, end: number, label: string }[]>} */
  const termsBySlug = {}
  const rows = data.map(([slug, title, birth, death, qid, terms]) => {
    termsBySlug[slug] = terms.map(([start, end, label], index) => ({
      start,
      end,
      label: label ?? `${defaultTermLabel} (${start}–${end})`,
    }))
    return [
      slug,
      'person',
      title,
      birth,
      death ?? CURRENT_YEAR,
      'tier_5_human',
      'office',
      qid,
      facet,
    ]
  })
  return { rows, termsBySlug }
}

const us = officeCatalogRows(US_PRESIDENTS_DATA, 'us-president', 'US president')
const de = officeCatalogRows(DE_CHANCELLORS_DATA, 'de-chancellor', 'Chancellor of Germany')
const uk = officeCatalogRows(UK_PMS_DATA, 'uk-pm', 'Prime Minister')

const US_PRESIDENTS = us.rows
const DE_CHANCELLORS = de.rows
const UK_PMS = uk.rows

/** Slug → terms in office (embedded in node metadata by build-demo-catalog.mjs). */
export const OFFICE_TERMS_BY_SLUG = {
  ...us.termsBySlug,
  ...de.termsBySlug,
  ...uk.termsBySlug,
}

const TECH_BUSINESS = [
  ['gates', 'person', 'Bill Gates', 1955, 2026, 'tier_5_human', 'economics', 'Q5284', 'americas'],
  ['musk', 'person', 'Elon Musk', 1971, 2026, 'tier_5_human', 'economics', 'Q317521', 'americas'],
  ['jobs', 'person', 'Steve Jobs', 1955, 2011, 'tier_5_human', 'economics', 'Q19837', 'americas'],
  ['bezos', 'person', 'Jeff Bezos', 1964, 2026, 'tier_5_human', 'economics', 'Q312556', 'americas'],
  ['zuckerberg', 'person', 'Mark Zuckerberg', 1984, 2026, 'tier_5_human', 'economics', 'Q36215', 'americas'],
  ['berners-lee', 'person', 'Tim Berners-Lee', 1955, 2026, 'tier_5_human', 'economics', 'Q80', 'europe'],
  ['oppenheimer', 'person', 'J. Robert Oppenheimer', 1904, 1967, 'tier_5_human', 'person', 'Q132537', 'americas'],
  ['wozniak', 'person', 'Steve Wozniak', 1950, 2026, 'tier_5_human', 'economics', 'Q483382', 'americas'],
  ['buffett', 'person', 'Warren Buffett', 1930, 2026, 'tier_5_human', 'economics', 'Q47213', 'americas'],
  ['oprah', 'person', 'Oprah Winfrey', 1954, 2026, 'tier_5_human', 'culture', 'Q55800', 'americas'],
]

const FILM_TV = [
  ['james-dean', 'person', 'James Dean', 1931, 1955, 'tier_5_human', 'culture', 'Q83359', 'film'],
  ['brad-pitt', 'person', 'Brad Pitt', 1963, 2026, 'tier_5_human', 'culture', 'Q35332', 'film'],
  ['marilyn-monroe', 'person', 'Marilyn Monroe', 1926, 1962, 'tier_5_human', 'culture', 'Q4616', 'film'],
  ['meryl-streep', 'person', 'Meryl Streep', 1949, 2026, 'tier_5_human', 'culture', 'Q873', 'film'],
  ['tom-hanks', 'person', 'Tom Hanks', 1956, 2026, 'tier_5_human', 'culture', 'Q2263', 'film'],
  ['audrey-hepburn', 'person', 'Audrey Hepburn', 1929, 1993, 'tier_5_human', 'culture', 'Q42786', 'film'],
  ['charlie-chaplin', 'person', 'Charlie Chaplin', 1889, 1977, 'tier_5_human', 'culture', 'Q882', 'film'],
  ['buster-keaton', 'person', 'Buster Keaton', 1895, 1966, 'tier_5_human', 'culture', 'Q103949', 'film'],
  ['hitchcock', 'person', 'Alfred Hitchcock', 1899, 1980, 'tier_5_human', 'culture', 'Q7374', 'film'],
  ['scorsese', 'person', 'Martin Scorsese', 1942, 2026, 'tier_5_human', 'culture', 'Q41148', 'film'],
  ['tarantino', 'person', 'Quentin Tarantino', 1963, 2026, 'tier_5_human', 'culture', 'Q3772', 'film'],
  ['denzel-washington', 'person', 'Denzel Washington', 1954, 2026, 'tier_5_human', 'culture', 'Q42101', 'film'],
  ['leonardo-dicaprio', 'person', 'Leonardo DiCaprio', 1974, 2026, 'tier_5_human', 'culture', 'Q38111', 'film'],
]

const MUSICIANS = [
  ['jc-bach', 'person', 'Johann Christian Bach', 1735, 1782, 'tier_5_human', 'culture', 'Q106641', 'music'],
  ['hendrix', 'person', 'Jimi Hendrix', 1942, 1970, 'tier_5_human', 'culture', 'Q5928', 'music'],
  ['elvis', 'person', 'Elvis Presley', 1935, 1977, 'tier_5_human', 'culture', 'Q303', 'music'],
  ['beatles-lennon', 'person', 'John Lennon', 1940, 1980, 'tier_5_human', 'culture', 'Q1203', 'music'],
  ['beatles-mccartney', 'person', 'Paul McCartney', 1942, 2026, 'tier_5_human', 'culture', 'Q2599', 'music'],
  ['bob-dylan', 'person', 'Bob Dylan', 1941, 2026, 'tier_5_human', 'culture', 'Q392', 'music'],
  ['madonna', 'person', 'Madonna', 1958, 2026, 'tier_5_human', 'culture', 'Q1744', 'music'],
  ['prince', 'person', 'Prince', 1958, 2016, 'tier_5_human', 'culture', 'Q7542', 'music'],
  ['beyonce', 'person', 'Beyoncé', 1981, 2026, 'tier_5_human', 'culture', 'Q36153', 'music'],
  ['taylor-swift', 'person', 'Taylor Swift', 1989, 2026, 'tier_5_human', 'culture', 'Q26876', 'music'],
  ['freddie-mercury', 'person', 'Freddie Mercury', 1946, 1991, 'tier_5_human', 'culture', 'Q15869', 'music'],
  ['david-bowie', 'person', 'David Bowie', 1947, 2016, 'tier_5_human', 'culture', 'Q5383', 'music'],
  ['michael-jackson', 'person', 'Michael Jackson', 1958, 2009, 'tier_5_human', 'culture', 'Q2831', 'music'],
  ['frank-sinatra', 'person', 'Frank Sinatra', 1915, 1998, 'tier_5_human', 'culture', 'Q40912', 'music'],
  ['aretha-franklin', 'person', 'Aretha Franklin', 1942, 2018, 'tier_5_human', 'culture', 'Q125121', 'music'],
]

const CONTEMPORARY_POLITICS = [
  ['putin', 'person', 'Vladimir Putin', 1952, 2026, 'tier_5_human', 'politics', 'Q7747', 'europe'],
  ['xi-jinping', 'person', 'Xi Jinping', 1953, 2026, 'tier_5_human', 'politics', 'Q15031', 'asia'],
  ['zelenskyy', 'person', 'Volodymyr Zelenskyy', 1978, 2026, 'tier_5_human', 'politics', 'Q3874799', 'europe'],
  ['macron', 'person', 'Emmanuel Macron', 1977, 2026, 'tier_5_human', 'politics', 'Q3052772', 'europe'],
  ['trudeau', 'person', 'Justin Trudeau', 1971, 2026, 'tier_5_human', 'politics', 'Q3099714', 'americas'],
  ['modi', 'person', 'Narendra Modi', 1950, 2026, 'tier_5_human', 'politics', 'Q1058', 'asia'],
]

export const EXPANDED_PEOPLE_CATALOG = [
  ...US_PRESIDENTS,
  ...DE_CHANCELLORS,
  ...UK_PMS,
  ...TECH_BUSINESS,
  ...FILM_TV,
  ...MUSICIANS,
  ...CONTEMPORARY_POLITICS,
]
