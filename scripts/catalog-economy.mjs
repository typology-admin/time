/**
 * Economy LOD row: macro eras, companies, financial crises.
 * [slug, entity_type, title, time_start, time_end, lod_tier, category, wikidata_id, facet?]
 */

export const ECONOMY_CATALOG = [
  // Macro economic eras
  ['mercantilism', 'era', 'Mercantilism era', 1500, 1800, 'tier_7_economy', 'macro', 'Q192504', 'era-naming'],
  ['gold-standard', 'era', 'Classical gold standard', 1870, 1914, 'tier_7_economy', 'macro', 'Q182590', 'era-naming'],
  ['bretton-woods', 'era', 'Bretton Woods system', 1944, 1971, 'tier_7_economy', 'macro', 'Q179195', 'era-naming'],
  ['neoliberal-era', 'era', 'Neoliberal globalization era', 1980, 2026, 'tier_7_economy', 'macro', 'Q188569', 'era-naming'],
  ['digital-economy', 'era', 'Digital platform economy', 1995, 2026, 'tier_7_economy', 'macro', 'Q166142', 'era-naming'],
  // Financial crises & shocks
  ['tulip-mania', 'event', 'Dutch tulip mania', 1637, 1637, 'tier_7_economy', 'crisis', 'Q463912', 'crisis'],
  ['south-sea', 'event', 'South Sea Bubble', 1720, 1720, 'tier_7_economy', 'crisis', 'Q501549', 'crisis'],
  ['panic-1907', 'event', 'Panic of 1907', 1907, 1907, 'tier_7_economy', 'crisis', 'Q1752164', 'crisis'],
  ['wall-street-1929', 'event', 'Wall Street crash of 1929', 1929, 1929, 'tier_7_economy', 'crisis', 'Q8691', 'crisis'],
  ['great-depression-crisis', 'event', 'Great Depression (global)', 1929, 1939, 'tier_7_economy', 'crisis', 'Q8691b', 'crisis'],
  ['oil-shock-73', 'event', '1973 oil crisis', 1973, 1974, 'tier_7_economy', 'crisis', 'Q193078', 'crisis'],
  ['stagflation-70s', 'era', 'Stagflation decade', 1973, 1982, 'tier_7_economy', 'crisis', 'Q1198885', 'crisis'],
  ['black-monday-87', 'event', 'Black Monday (1987)', 1987, 1987, 'tier_7_economy', 'crisis', 'Q828490', 'crisis'],
  ['asian-financial-97', 'event', 'Asian financial crisis', 1997, 1998, 'tier_7_economy', 'crisis', 'Q319642', 'crisis'],
  ['dot-com-bust', 'event', 'Dot-com bubble burst', 2000, 2002, 'tier_7_economy', 'crisis', 'Q329931', 'crisis'],
  ['gfc-2008', 'event', 'Global financial crisis', 2007, 2009, 'tier_7_economy', 'crisis', 'Q459490', 'crisis'],
  ['eurozone-debt', 'era', 'Eurozone debt crisis', 2010, 2015, 'tier_7_economy', 'crisis', 'Q52847', 'crisis'],
  ['covid-recession', 'event', 'COVID-19 recession', 2020, 2020, 'tier_7_economy', 'crisis', 'Q84263196b', 'crisis'],
  // Companies (lifespan as operating era)
  ['east-india-co', 'organization', 'British East India Company', 1600, 1874, 'tier_7_economy', 'company', 'Q83164', 'company'],
  ['standard-oil', 'organization', 'Standard Oil', 1870, 1911, 'tier_7_economy', 'company', 'Q180376', 'company'],
  ['ford-motor', 'organization', 'Ford Motor Company', 1903, 2026, 'tier_7_economy', 'company', 'Q44294', 'company'],
  ['general-motors', 'organization', 'General Motors', 1908, 2026, 'tier_7_economy', 'company', 'Q35962', 'company'],
  ['ibm-corp', 'organization', 'IBM', 1911, 2026, 'tier_7_economy', 'company', 'Q37156', 'company'],
  ['toyota', 'organization', 'Toyota', 1937, 2026, 'tier_7_economy', 'company', 'Q53268', 'company'],
  ['volkswagen', 'organization', 'Volkswagen Group', 1937, 2026, 'tier_7_economy', 'company', 'Q156578', 'company'],
  ['sony-corp', 'organization', 'Sony', 1946, 2026, 'tier_7_economy', 'company', 'Q41187', 'company'],
  ['samsung', 'organization', 'Samsung', 1938, 2026, 'tier_7_economy', 'company', 'Q20718', 'company'],
  ['microsoft-corp', 'organization', 'Microsoft', 1975, 2026, 'tier_7_economy', 'company', 'Q2283', 'company'],
  ['apple-inc', 'organization', 'Apple Inc.', 1976, 2026, 'tier_7_economy', 'company', 'Q312', 'company'],
  ['amazon-inc', 'organization', 'Amazon', 1994, 2026, 'tier_7_economy', 'company', 'Q3884', 'company'],
  ['google-alphabet', 'organization', 'Google / Alphabet', 1998, 2026, 'tier_7_economy', 'company', 'Q95', 'company'],
  ['tesla-inc', 'organization', 'Tesla, Inc.', 2003, 2026, 'tier_7_economy', 'company', 'Q478214', 'company'],
  ['alibaba', 'organization', 'Alibaba Group', 1999, 2026, 'tier_7_economy', 'company', 'Q1359568', 'company'],
]
