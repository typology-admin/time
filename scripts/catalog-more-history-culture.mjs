/**
 * Additional historical eras and cultural segments.
 * [slug, entity_type, title, time_start, time_end, lod_tier, category, wikidata_id, facet?]
 */

export const MORE_HISTORY_CULTURE_CATALOG = [
  // tier_3_era — history
  ['carolingian', 'era', 'Carolingian Empire', 800, 888, 'tier_3_era', 'history', 'Q3044b', 'medieval'],
  ['norman-conquest', 'event', 'Norman conquest of England', 1066, 1066, 'tier_3_era', 'history', 'Q8743b', 'medieval'],
  ['black-death', 'era', 'Black Death pandemic', 1347, 1353, 'tier_3_era', 'history', 'Q12192', 'medieval'],
  ['italian-wars', 'era', 'Italian Wars', 1494, 1559, 'tier_3_era', 'history', 'Q12509', 'medieval'],
  ['thirty-years-war', 'era', "Thirty Years' War", 1618, 1648, 'tier_3_era', 'history', 'Q152750b', 'medieval'],
  ['scientific-rev-era', 'era', 'Scientific Revolution era', 1543, 1687, 'tier_3_era', 'history', 'Q13136c', 'modern'],
  ['seven-years-war', 'era', "Seven Years' War", 1756, 1763, 'tier_3_era', 'history', 'Q7520', 'modern'],
  ['revolutions-1848', 'era', 'Revolutions of 1848', 1848, 1849, 'tier_3_era', 'history', 'Q1848', 'modern'],
  ['belle-epoque', 'era', 'Belle Époque', 1871, 1914, 'tier_3_era', 'history', 'Q131021', 'modern'],
  ['roaring-twenties', 'era', 'Roaring Twenties', 1920, 1929, 'tier_3_era', 'history', 'Q131022', 'modern'],
  ['great-migration', 'era', 'Great Migration (US)', 1916, 1970, 'tier_3_era', 'history', 'Q1542323', 'modern'],
  ['civil-rights-era', 'era', 'US civil rights movement', 1954, 1968, 'tier_3_era', 'history', 'Q48537', 'modern'],
  ['fall-ussr-era', 'era', 'Post–Cold War transition', 1989, 1991, 'tier_3_era', 'history', 'Q15180b', 'modern'],
  ['war-terror', 'era', 'War on Terror', 2001, 2021, 'tier_3_era', 'history', 'Q185682', 'modern'],
  ['arab-spring-era', 'era', 'Arab Spring wave', 2010, 2012, 'tier_3_era', 'history', 'Q337b', 'modern'],
  // tier_3_era — region / geopolitics
  ['holy-roman', 'era', 'Holy Roman Empire', 962, 1806, 'tier_3_era', 'region', 'Q12548', 'europe'],
  ['habsburg', 'era', 'Habsburg monarchy peak', 1526, 1918, 'tier_3_era', 'region', 'Q71084', 'europe'],
  ['prussia', 'era', 'Kingdom of Prussia', 1701, 1871, 'tier_3_era', 'region', 'Q27306', 'europe'],
  ['mughal', 'era', 'Mughal Empire', 1526, 1857, 'tier_3_era', 'region', 'Q33296', 'asia'],
  ['safavid', 'era', 'Safavid Iran', 1501, 1736, 'tier_3_era', 'region', 'Q42421', 'asia'],
  ['song-dynasty', 'era', 'Song dynasty', 960, 1279, 'tier_3_era', 'region', 'Q7462', 'asia'],
  ['maya-classic', 'era', 'Maya civilization (Classic)', 250, 900, 'tier_3_era', 'region', 'Q28567b', 'americas'],
  ['zulu-kingdom', 'era', 'Zulu Kingdom', 1816, 1897, 'tier_3_era', 'region', 'Q253953', 'africa'],
  ['berlin-wall', 'event', 'Berlin Wall falls', 1989, 1989, 'tier_3_era', 'geopolitics', 'Q5083b', 'europe'],
  ['tiananmen', 'event', 'Tiananmen Square protests', 1989, 1989, 'tier_3_era', 'geopolitics', 'Q99717', 'asia'],
  ['911-attacks', 'event', 'September 11 attacks', 2001, 2001, 'tier_3_era', 'geopolitics', 'Q10806', 'americas'],
  ['crimea-annex', 'event', 'Annexation of Crimea', 2014, 2014, 'tier_3_era', 'geopolitics', 'Q15916880', 'europe'],
  // tier_4_cultural — art & movements
  ['byzantine-art', 'movement', 'Byzantine art', 330, 1453, 'tier_4_cultural', 'art', 'Q37853c', 'europe'],
  ['art-nouveau', 'movement', 'Art Nouveau', 1890, 1910, 'tier_4_cultural', 'art', 'Q34636', 'europe'],
  ['art-deco', 'movement', 'Art Deco', 1925, 1940, 'tier_4_cultural', 'art', 'Q173436', 'europe'],
  ['minimalism-art', 'movement', 'Minimalism (art)', 1960, 1980, 'tier_4_cultural', 'art', 'Q203209', 'americas'],
  ['street-art', 'movement', 'Street art & graffiti', 1970, 2026, 'tier_4_cultural', 'art', 'Q201469', 'americas'],
  // tier_4_cultural — music
  ['gregorian-chant', 'movement', 'Gregorian chant tradition', 600, 1500, 'tier_4_cultural', 'music', 'Q209232', 'classical'],
  ['opera-era', 'movement', 'Opera tradition', 1600, 1900, 'tier_4_cultural', 'music', 'Q1344', 'classical'],
  ['blues', 'movement', 'Blues', 1890, 1950, 'tier_4_cultural', 'music', 'Q188538', 'modern'],
  ['disco', 'movement', 'Disco era', 1972, 1980, 'tier_4_cultural', 'music', 'Q131421', 'modern'],
  ['electronic-dance', 'movement', 'Electronic dance music', 1985, 2026, 'tier_4_cultural', 'music', 'Q131422', 'modern'],
  ['k-pop', 'movement', 'K-pop global wave', 1992, 2026, 'tier_4_cultural', 'music', 'Q213405', 'modern'],
  // tier_4_cultural — film
  ['golden-age-hollywood', 'movement', 'Golden Age of Hollywood', 1927, 1960, 'tier_4_cultural', 'film', 'Q125255c', 'hollywood'],
  ['blockbuster-era', 'movement', 'Blockbuster film era', 1975, 2026, 'tier_4_cultural', 'film', 'Q125255d', 'hollywood'],
  ['bollywood', 'movement', 'Bollywood', 1950, 2026, 'tier_4_cultural', 'film', 'Q43473', 'hollywood'],
  ['anime-wave', 'movement', 'Anime global rise', 1988, 2026, 'tier_4_cultural', 'film', 'Q1107', 'hollywood'],
  ['matrix-released', 'event', 'The Matrix released', 1999, 1999, 'tier_4_cultural', 'film', 'Q83495', 'hollywood'],
  ['parasite-oscar', 'event', 'Parasite wins Best Picture', 2020, 2020, 'tier_4_cultural', 'film', 'Q27958298', 'hollywood'],
  // tier_4_cultural — literature & theatre
  ['epic-poetry', 'movement', 'Epic poetry tradition', -800, 500, 'tier_4_cultural', 'literature', 'Q6691b', 'europe'],
  ['harlem-renaissance', 'movement', 'Harlem Renaissance', 1918, 1935, 'tier_4_cultural', 'literature', 'Q8368', 'americas'],
  ['magical-realism', 'movement', 'Magical realism', 1940, 1980, 'tier_4_cultural', 'literature', 'Q8369', 'americas'],
  ['broadway-golden', 'movement', 'Broadway golden age', 1943, 1968, 'tier_4_cultural', 'theatre', 'Q8365b', 'americas'],
  ['hamilton-premiere', 'event', 'Hamilton premieres', 2015, 2015, 'tier_4_cultural', 'theatre', 'Q19878145', 'americas'],
  ['ulysses-published', 'event', 'Ulysses published', 1922, 1922, 'tier_4_cultural', 'literature', 'Q131224', 'europe'],
  ['one-hundred-years', 'event', 'One Hundred Years of Solitude published', 1967, 1967, 'tier_4_cultural', 'literature', 'Q242631', 'americas'],
]
