/**
 * Source of truth for demo timeline events.
 * Run: node scripts/build-demo-catalog.mjs
 * Writes src/data/demo-catalog.json and supabase/seed.sql
 */
import { spawnSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { FUTURE_TIMELINE_CATALOG } from './futuretimeline-catalog.mjs'
import { GRANULARITY_CATALOG } from './catalog-granularity.mjs'
import { EXPANDED_PEOPLE_CATALOG, OFFICE_TERMS_BY_SLUG } from './catalog-expanded-people.mjs'
import {
  DE_CHANCELLORS_DATA,
  UK_PMS_DATA,
  US_PRESIDENTS_DATA,
} from './office-leaders-data.mjs'
import { SEGMENT_DETAILS_BY_SLUG } from './segment-details-data.mjs'
import { MORE_HISTORY_CULTURE_CATALOG } from './catalog-more-history-culture.mjs'
import { ECONOMY_CATALOG } from './catalog-economy.mjs'
import { PEOPLE_AWARDS_SPORTS_CATALOG } from './catalog-people-awards-sports.mjs'
import { DESIGN_CATALOG } from './catalog-design.mjs'
import { SCIENCE_CATALOG } from './catalog-science.mjs'
import { RELATIONS_CONTEXT_CATALOG } from './catalog-relations-context.mjs'
import { ROMAN_EMPERORS_CATALOG } from './catalog-roman-emperors.mjs'
import { CLASSICAL_EMPIRES_PEOPLE_CATALOG } from './catalog-classical-empires-people.mjs'
import { GLOBAL_BALANCED_CATALOG } from './catalog-global-balanced.mjs'
import { HIDDEN_LOD_BANDS_CATALOG } from './catalog-hidden-lod-bands.mjs'
import { DETAIL_TIER_CATALOG } from './catalog-detail-tier.mjs'

/** Slug → award facet for laureates already in the main catalog (no duplicate bars). */
const AWARD_BY_SLUG = {
  curie: 'nobel',
  einstein: 'nobel',
  mlk: 'nobel',
  mandela: 'nobel',
  'uk-pm-churchill': 'nobel',
  'bob-dylan': 'nobel',
}

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const SOURCE_FT = 'https://www.futuretimeline.net/'

/** [slug, entity_type, title, time_start, time_end, lod_tier, category, wikidata_id] */
const HISTORICAL_CATALOG = [
  // tier_1_galactic
  ['bang', 'epoch', 'Big Bang', -13800000000, -13799000000, 'tier_1_galactic', 'cosmology', 'Q331'],
  ['inflation', 'epoch', 'Cosmic inflation', -13800000000, -13799500000, 'tier_1_galactic', 'cosmology', 'Q31990'],
  ['dark-ages', 'epoch', 'Dark ages', -380000, -180000000, 'tier_1_galactic', 'cosmology', 'Q7188'],
  ['recombination', 'epoch', 'Recombination (CMB)', -380000, -370000, 'tier_1_galactic', 'cosmology', 'Q31990b'],
  ['reionization', 'epoch', 'Reionization', -150000000, -1000000000, 'tier_1_galactic', 'cosmology', 'Q7189'],
  ['milky-way', 'epoch', 'Milky Way forms', -13000000000, -12500000000, 'tier_1_galactic', 'cosmology', 'Q321'],
  ['andromeda', 'epoch', 'Andromeda collision (future)', 3000000000, 5000000000, 'tier_1_galactic', 'cosmology', 'Q25316'],
  ['sun-formation', 'epoch', 'Formation of the Sun', -4600000000, -4500000000, 'tier_1_galactic', 'stellar', 'Q41179'],
  ['solar-main', 'epoch', 'Sun main sequence', -4500000000, 5000000000, 'tier_1_galactic', 'stellar', 'Q41179b'],
  ['olbers-paradox', 'epoch', 'Observable universe limit', -13800000000, 2026, 'tier_1_galactic', 'cosmology', 'Q323'],
  ['hubble-law', 'epoch', 'Metric expansion recognized', 1920, 2026, 'tier_1_galactic', 'cosmology', 'Q6530'],
  ['cmb-discovery', 'epoch', 'CMB discovered', 1964, 1965, 'tier_1_galactic', 'cosmology', 'Q31990c'],
  // tier_2_geologic
  ['earth-form', 'epoch', 'Formation of Earth', -4540000000, -4000000000, 'tier_2_geologic', 'geology', 'Q5377'],
  ['moon-form', 'epoch', 'Moon formation', -4500000000, -4400000000, 'tier_2_geologic', 'geology', 'Q405'],
  ['late-heavy', 'epoch', 'Late Heavy Bombardment', -4100000000, -3800000000, 'tier_2_geologic', 'geology', 'Q11396'],
  ['first-life', 'epoch', 'First life on Earth', -4100000000, -3500000000, 'tier_2_geologic', 'geology', 'Q1073'],
  ['photosynthesis', 'epoch', 'Oxygenic photosynthesis', -2800000000, -2500000000, 'tier_2_geologic', 'geology', 'Q11467'],
  ['great-oxidation', 'epoch', 'Great Oxidation Event', -2400000000, -2000000000, 'tier_2_geologic', 'geology', 'Q11399b'],
  ['eurasia', 'epoch', 'Supercontinent Columbia', -1800000000, -1500000000, 'tier_2_geologic', 'geology', 'Q7338'],
  ['snowball', 'epoch', 'Snowball Earth', -720000000, -580000000, 'tier_2_geologic', 'geology', 'Q113869'],
  ['cambrian', 'epoch', 'Cambrian explosion', -538800000, -514000000, 'tier_2_geologic', 'geology', 'Q25348'],
  ['ordovician', 'epoch', 'Ordovician period', -485400000, -443800000, 'tier_2_geologic', 'geology', 'Q47083'],
  ['devonian', 'epoch', 'Devonian period', -419200000, -358900000, 'tier_2_geologic', 'geology', 'Q44338'],
  ['carboniferous', 'epoch', 'Carboniferous period', -358900000, -298900000, 'tier_2_geologic', 'geology', 'Q47084'],
  ['permian', 'epoch', 'Permian period', -298900000, -252200000, 'tier_2_geologic', 'geology', 'Q47085'],
  ['permian-triassic', 'epoch', 'Permian–Triassic extinction', -252000000, -247000000, 'tier_2_geologic', 'geology', 'Q146083'],
  ['triassic', 'epoch', 'Triassic period', -252200000, -201300000, 'tier_2_geologic', 'geology', 'Q46959'],
  ['jurassic', 'epoch', 'Jurassic period', -201300000, -145000000, 'tier_2_geologic', 'geology', 'Q44350'],
  ['cretaceous', 'epoch', 'Cretaceous period', -145000000, -66000000, 'tier_2_geologic', 'geology', 'Q44354'],
  ['kpg', 'epoch', 'K–Pg extinction', -66000000, -65500000, 'tier_2_geologic', 'geology', 'Q75450'],
  ['phanerozoic', 'era', 'Phanerozoic Eon', -538800000, 0, 'tier_2_geologic', 'geology', 'Q26963'],
  ['mesozoic', 'era', 'Mesozoic Era', -252000000, -66000000, 'tier_2_geologic', 'geology', 'Q46947'],
  ['cenozoic', 'era', 'Cenozoic Era', -66000000, 0, 'tier_2_geologic', 'geology', 'Q26963b'],
  ['paleogene', 'epoch', 'Paleogene Period', -66000000, -23000000, 'tier_2_geologic', 'geology', 'Q47086'],
  ['neogene', 'epoch', 'Neogene Period', -23000000, -2580000, 'tier_2_geologic', 'geology', 'Q47087'],
  ['quaternary', 'epoch', 'Quaternary Period', -2580000, 0, 'tier_2_geologic', 'geology', 'Q47088'],
  ['ice-age', 'epoch', 'Last Glacial Maximum', -26500, -19000, 'tier_2_geologic', 'geology', 'Q182746'],
  ['pangaea', 'epoch', 'Pangaea', -335000000, -175000000, 'tier_2_geologic', 'geology', 'Q16503'],
  ['dinosaurs', 'epoch', 'Age of dinosaurs', -252000000, -66000000, 'tier_2_geologic', 'geology', 'Q44348'],
  ['plate-tectonics', 'epoch', 'Plate tectonics consensus', 1960, 1970, 'tier_2_geologic', 'geology', 'Q11468'],
  // tier_3_era — ancient to modern
  ['sumer', 'era', 'Sumer', -4000, -2000, 'tier_3_era', 'history', 'Q159618'],
  ['akkad', 'era', 'Akkadian Empire', -2334, -2154, 'tier_3_era', 'history', 'Q130721'],
  ['egypt-old', 'era', 'Old Kingdom Egypt', -2686, -2181, 'tier_3_era', 'history', 'Q11768a'],
  ['egypt', 'era', 'Ancient Egypt', -3100, -30, 'tier_3_era', 'history', 'Q11768'],
  ['babylon', 'era', 'Babylonian Empire', -1894, -539, 'tier_3_era', 'history', 'Q41410'],
  ['assyria', 'era', 'Assyrian Empire', -2500, -609, 'tier_3_era', 'history', 'Q130721b'],
  ['china-shang', 'era', 'Shang dynasty', -1600, -1046, 'tier_3_era', 'history', 'Q272284'],
  ['china-zhou', 'era', 'Zhou dynasty', -1046, -256, 'tier_3_era', 'history', 'Q107351'],
  ['greece', 'era', 'Classical Greece', -800, -146, 'tier_3_era', 'history', 'Q11772'],
  ['alexander', 'era', 'Hellenistic period', -323, -31, 'tier_3_era', 'history', 'Q11772b'],
  ['rome-republic', 'era', 'Roman Republic', -509, -27, 'tier_3_era', 'history', 'Q17167'],
  ['roman', 'era', 'Roman Empire', -27, 476, 'tier_3_era', 'history', 'Q2277'],
  ['han', 'era', 'Han dynasty', -206, 220, 'tier_3_era', 'history', 'Q7209'],
  ['byzantine', 'era', 'Byzantine Empire', 330, 1453, 'tier_3_era', 'history', 'Q12544'],
  ['medieval', 'era', 'Middle Ages', 476, 1450, 'tier_3_era', 'history', 'Q12554'],
  ['crusades', 'era', 'Crusades', 1096, 1291, 'tier_3_era', 'history', 'Q12506'],
  ['mongol', 'era', 'Mongol Empire', 1206, 1368, 'tier_3_era', 'history', 'Q12557'],
  ['renaissance-era', 'era', 'Renaissance period', 1400, 1600, 'tier_3_era', 'history', 'Q4692b'],
  ['discovery', 'era', 'Age of Discovery', 1400, 1700, 'tier_3_era', 'history', 'Q119888'],
  ['ottoman', 'era', 'Ottoman Empire', 1299, 1922, 'tier_3_era', 'history', 'Q12560'],
  ['enlightenment', 'era', 'Age of Enlightenment', 1685, 1815, 'tier_3_era', 'history', 'Q12564'],
  ['industrial', 'era', 'Industrial Revolution', 1760, 1840, 'tier_3_era', 'history', 'Q2269'],
  ['napoleonic', 'era', 'Napoleonic era', 1799, 1815, 'tier_3_era', 'history', 'Q179818'],
  ['american-civil', 'era', 'American Civil War', 1861, 1865, 'tier_3_era', 'history', 'Q8676'],
  ['ww1', 'era', 'World War I', 1914, 1918, 'tier_3_era', 'history', 'Q361'],
  ['interwar', 'era', 'Interwar period', 1918, 1939, 'tier_3_era', 'history', 'Q361b'],
  ['ww2', 'era', 'World War II', 1939, 1945, 'tier_3_era', 'history', 'Q362'],
  ['cold-war', 'era', 'Cold War', 1947, 1991, 'tier_3_era', 'history', 'Q8683'],
  ['decolonization', 'era', 'Decolonization', 1945, 1975, 'tier_3_era', 'history', 'Q8684'],
  ['eu', 'era', 'European Union era', 1993, 2026, 'tier_3_era', 'history', 'Q458'],
  ['internet-era', 'era', 'World Wide Web era', 1991, 2026, 'tier_3_era', 'history', 'Q355'],
  ['covid', 'era', 'COVID-19 pandemic', 2019, 2023, 'tier_3_era', 'history', 'Q84263196'],
  ['westphalia', 'event', 'Peace of Westphalia', 1648, 1648, 'tier_3_era', 'geopolitics', 'Q150684'],
  ['congress-vienna', 'event', 'Congress of Vienna', 1814, 1815, 'tier_3_era', 'geopolitics', 'Q160038'],
  ['usa-founded', 'event', 'United States founded', 1776, 1776, 'tier_3_era', 'geopolitics', 'Q30'],
  ['french-republic', 'event', 'French First Republic declared', 1792, 1792, 'tier_3_era', 'geopolitics', 'Q142'],
  ['germany-unified', 'event', 'German Empire proclaimed', 1871, 1871, 'tier_3_era', 'geopolitics', 'Q43287'],
  ['berlin-conference', 'event', 'Berlin Conference (Scramble for Africa)', 1884, 1885, 'tier_3_era', 'geopolitics', 'Q151616'],
  ['versailles-treaty', 'event', 'Treaty of Versailles signed', 1919, 1919, 'tier_3_era', 'geopolitics', 'Q152750'],
  ['un-founded', 'event', 'United Nations founded', 1945, 1945, 'tier_3_era', 'geopolitics', 'Q1065'],
  ['india-partition', 'event', 'Partition of India', 1947, 1947, 'tier_3_era', 'geopolitics', 'Q150807'],
  ['israel-founded', 'event', 'State of Israel established', 1948, 1948, 'tier_3_era', 'geopolitics', 'Q801'],
  ['ussr-dissolved', 'event', 'Dissolution of the Soviet Union', 1991, 1991, 'tier_3_era', 'geopolitics', 'Q15180'],
  ['eu-founded', 'event', 'European Union established', 1993, 1993, 'tier_3_era', 'geopolitics', 'Q458'],
  ['china-founded-prc', 'event', "People's Republic of China founded", 1949, 1949, 'tier_3_era', 'geopolitics', 'Q148'],
  ['bronze-age', 'era', 'Bronze Age', -3300, -1200, 'tier_3_era', 'history', 'Q11761'],
  ['iron-age', 'era', 'Iron Age', -1200, -500, 'tier_3_era', 'history', 'Q11762'],
  ['printing', 'era', 'Print revolution', 1440, 1550, 'tier_3_era', 'history', 'Q12568'],
  ['french-rev', 'era', 'French Revolution', 1789, 1799, 'tier_3_era', 'history', 'Q6534'],
  ['space-race', 'era', 'Space Race', 1955, 1975, 'tier_3_era', 'history', 'Q32925'],
  // tier_4_cultural
  ['gothic', 'movement', 'Gothic art', 1140, 1500, 'tier_4_cultural', 'art', 'Q37853b'],
  ['renaissance-art', 'movement', 'Renaissance', 1300, 1600, 'tier_4_cultural', 'art', 'Q4692'],
  ['baroque', 'movement', 'Baroque', 1600, 1750, 'tier_4_cultural', 'art', 'Q37853'],
  ['rococo', 'movement', 'Rococo', 1730, 1770, 'tier_4_cultural', 'art', 'Q122960'],
  ['neoclassical', 'movement', 'Neoclassicism', 1760, 1850, 'tier_4_cultural', 'art', 'Q122961'],
  ['romantic', 'movement', 'Romanticism', 1800, 1850, 'tier_4_cultural', 'art', 'Q37068'],
  ['realism', 'movement', 'Realism', 1850, 1880, 'tier_4_cultural', 'art', 'Q37069'],
  ['impressionism', 'movement', 'Impressionism', 1860, 1890, 'tier_4_cultural', 'art', 'Q40415'],
  ['post-impression', 'movement', 'Post-Impressionism', 1886, 1905, 'tier_4_cultural', 'art', 'Q40416'],
  ['expressionism', 'movement', 'Expressionism', 1905, 1925, 'tier_4_cultural', 'art', 'Q42943'],
  ['cubism', 'movement', 'Cubism', 1907, 1920, 'tier_4_cultural', 'art', 'Q42944'],
  ['surrealism', 'movement', 'Surrealism', 1924, 1966, 'tier_4_cultural', 'art', 'Q42945'],
  ['modernism', 'movement', 'Modernism', 1900, 1950, 'tier_4_cultural', 'art', 'Q42942'],
  ['abstract', 'movement', 'Abstract expressionism', 1943, 1965, 'tier_4_cultural', 'art', 'Q42946'],
  ['pop-art', 'movement', 'Pop art', 1955, 1970, 'tier_4_cultural', 'art', 'Q42947'],
  ['baroque-music', 'movement', 'Baroque music', 1600, 1750, 'tier_4_cultural', 'music', 'Q8361'],
  ['classical-music', 'movement', 'Classical period (music)', 1730, 1820, 'tier_4_cultural', 'music', 'Q8362'],
  ['romantic-music', 'movement', 'Romantic music', 1810, 1910, 'tier_4_cultural', 'music', 'Q8363'],
  ['jazz', 'movement', 'Jazz Age', 1920, 1935, 'tier_4_cultural', 'music', 'Q188539'],
  ['bebop', 'movement', 'Bebop', 1940, 1955, 'tier_4_cultural', 'music', 'Q188540'],
  ['rock', 'movement', 'Rock and roll', 1950, 1970, 'tier_4_cultural', 'music', 'Q11399'],
  ['punk', 'movement', 'Punk rock', 1974, 1985, 'tier_4_cultural', 'music', 'Q188541'],
  ['hip-hop', 'movement', 'Hip hop', 1973, 2026, 'tier_4_cultural', 'music', 'Q11401'],
  ['silent-film', 'movement', 'Silent film era', 1895, 1929, 'tier_4_cultural', 'film', 'Q125255a'],
  ['hollywood', 'movement', 'Classical Hollywood', 1927, 1960, 'tier_4_cultural', 'film', 'Q125255'],
  ['new-wave', 'movement', 'French New Wave', 1959, 1973, 'tier_4_cultural', 'film', 'Q125256'],
  ['greek-drama', 'movement', 'Greek theatre', -700, -200, 'tier_4_cultural', 'theatre', 'Q8364'],
  ['shakespeare-era', 'movement', 'Elizabethan theatre', 1558, 1603, 'tier_4_cultural', 'theatre', 'Q8365'],
  ['beat-gen', 'movement', 'Beat Generation', 1944, 1965, 'tier_4_cultural', 'literature', 'Q8367'],
  ['star-wars', 'event', 'Star Wars released', 1977, 1977, 'tier_4_cultural', 'film', 'Q462'],
  ['godfather', 'event', 'The Godfather released', 1972, 1972, 'tier_4_cultural', 'film', 'Q47797'],
  ['lotr-published', 'event', 'The Lord of the Rings published', 1954, 1954, 'tier_4_cultural', 'literature', 'Q33203'],
  ['1984-published', 'event', 'Nineteen Eighty-Four published', 1949, 1949, 'tier_4_cultural', 'literature', 'Q208402'],
  ['thriller-video', 'event', 'Michael Jackson — Thriller video', 1983, 1983, 'tier_4_cultural', 'music', 'Q756'],
  // tier_6_science — science & philosophy (separate from art & culture)
  ['ancient-philosophy', 'movement', 'Ancient Greek philosophy', -800, -300, 'tier_6_science', 'philosophy', 'Q5131'],
  ['hellenistic-philosophy', 'movement', 'Hellenistic philosophy', -323, 100, 'tier_6_science', 'philosophy', 'Q48362'],
  ['scholasticism', 'movement', 'Scholasticism', 1100, 1700, 'tier_6_science', 'philosophy', 'Q7332'],
  ['enlightenment-philosophy', 'movement', 'Enlightenment philosophy', 1685, 1815, 'tier_6_science', 'philosophy', 'Q8974'],
  ['existentialism', 'movement', 'Existentialism', 1920, 1960, 'tier_6_science', 'philosophy', 'Q8366'],
  ['stoicism', 'movement', 'Stoicism', -300, 200, 'tier_6_science', 'philosophy', 'Q48235'],
  ['scientific-revolution', 'movement', 'Scientific revolution', 1543, 1687, 'tier_6_science', 'science', 'Q13136'],
  ['age-of-reason-science', 'movement', 'Age of Reason (science)', 1600, 1800, 'tier_6_science', 'science', 'Q188539b'],
  ['second-scientific-rev', 'movement', 'Second scientific revolution', 1800, 1950, 'tier_6_science', 'science', 'Q13136b'],
  // tier_5_human — figures & precise events
  ['homer', 'person', 'Homer (trad.)', -800, -700, 'tier_5_human', 'person', 'Q6691'],
  ['socrates', 'person', 'Socrates', -470, -399, 'tier_5_human', 'person', 'Q913'],
  ['plato', 'person', 'Plato', -428, -348, 'tier_5_human', 'person', 'Q859'],
  ['aristotle', 'person', 'Aristotle', -384, -322, 'tier_5_human', 'person', 'Q868b'],
  ['alexander-g', 'person', 'Alexander the Great', -356, -323, 'tier_5_human', 'person', 'Q8409'],
  ['confucius', 'person', 'Confucius', -551, -479, 'tier_5_human', 'person', 'Q4604'],
  ['buddha', 'person', 'Gautama Buddha', -563, -483, 'tier_5_human', 'person', 'Q9441'],
  ['caesar', 'person', 'Julius Caesar', -100, -44, 'tier_5_human', 'person', 'Q1048'],
  ['cleopatra', 'person', 'Cleopatra VII', -69, -30, 'tier_5_human', 'person', 'Q635'],
  ['jesus', 'person', 'Jesus (trad.)', -6, 30, 'tier_5_human', 'person', 'Q302'],
  ['muhammad', 'person', 'Muhammad', 570, 632, 'tier_5_human', 'person', 'Q9458'],
  ['charlemagne', 'person', 'Charlemagne', 742, 814, 'tier_5_human', 'person', 'Q3044'],
  ['genghis', 'person', 'Genghis Khan', 1162, 1227, 'tier_5_human', 'person', 'Q720'],
  ['dante', 'person', 'Dante Alighieri', 1265, 1321, 'tier_5_human', 'person', 'Q1067'],
  ['gutenberg', 'person', 'Johannes Gutenberg', 1398, 1468, 'tier_5_human', 'person', 'Q8958'],
  ['leonardo', 'person', 'Leonardo da Vinci', 1452, 1519, 'tier_5_human', 'person', 'Q762'],
  ['michelangelo', 'person', 'Michelangelo', 1475, 1564, 'tier_5_human', 'person', 'Q5592'],
  ['columbus', 'person', 'Christopher Columbus', 1451, 1506, 'tier_5_human', 'person', 'Q7322'],
  ['luther', 'person', 'Martin Luther', 1483, 1546, 'tier_5_human', 'person', 'Q9554'],
  ['galileo', 'person', 'Galileo Galilei', 1564, 1642, 'tier_5_human', 'person', 'Q307'],
  ['shakespeare', 'person', 'William Shakespeare', 1564, 1616, 'tier_5_human', 'person', 'Q692'],
  ['elizabeth-i', 'person', 'Elizabeth I (England)', 1533, 1603, 'tier_5_human', 'politics', 'Q7207'],
  ['james-i', 'person', 'James VI and I', 1566, 1625, 'tier_5_human', 'politics', 'Q79972'],
  ['henry-viii', 'person', 'Henry VIII', 1491, 1547, 'tier_5_human', 'politics', 'Q38370'],
  ['mary-tudor', 'person', 'Mary I of England', 1516, 1558, 'tier_5_human', 'politics', 'Q82674'],
  ['victoria', 'person', 'Queen Victoria', 1819, 1901, 'tier_5_human', 'politics', 'Q9439'],
  ['thatcher', 'person', 'Margaret Thatcher', 1925, 2013, 'tier_5_human', 'politics', 'Q132524'],
  ['louis-xiv', 'person', 'Louis XIV', 1638, 1715, 'tier_5_human', 'politics', 'Q7742'],
  ['louis-xvi', 'person', 'Louis XVI', 1754, 1793, 'tier_5_human', 'politics', 'Q7732'],
  ['catherine-great', 'person', 'Catherine the Great', 1729, 1796, 'tier_5_human', 'politics', 'Q36450'],
  ['peter-great', 'person', 'Peter the Great', 1672, 1725, 'tier_5_human', 'politics', 'Q8479'],
  ['washington', 'person', 'George Washington', 1732, 1799, 'tier_5_human', 'politics', 'Q23'],
  ['lenin', 'person', 'Vladimir Lenin', 1870, 1924, 'tier_5_human', 'politics', 'Q1394'],
  ['stalin', 'person', 'Joseph Stalin', 1878, 1953, 'tier_5_human', 'politics', 'Q855'],
  ['mao', 'person', 'Mao Zedong', 1893, 1976, 'tier_5_human', 'politics', 'Q5816'],
  ['adam-smith', 'person', 'Adam Smith', 1723, 1790, 'tier_5_human', 'economics', 'Q9381'],
  ['keynes', 'person', 'John Maynard Keynes', 1883, 1946, 'tier_5_human', 'economics', 'Q9317'],
  ['austen', 'person', 'Jane Austen', 1775, 1817, 'tier_5_human', 'culture', 'Q36322'],
  ['dickens', 'person', 'Charles Dickens', 1812, 1870, 'tier_5_human', 'culture', 'Q5686'],
  ['rembrandt', 'person', 'Rembrandt', 1606, 1669, 'tier_5_human', 'culture', 'Q5598'],
  ['augustus', 'person', 'Augustus', -63, 14, 'tier_5_human', 'politics', 'Q1405'],
  ['hannibal', 'person', 'Hannibal', -247, -183, 'tier_5_human', 'politics', 'Q36456'],
  ['newton', 'person', 'Isaac Newton', 1643, 1727, 'tier_5_human', 'person', 'Q935'],
  ['bach', 'person', 'Johann Sebastian Bach', 1685, 1750, 'tier_5_human', 'person', 'Q1339'],
  ['voltaire', 'person', 'Voltaire', 1694, 1778, 'tier_5_human', 'person', 'Q9068'],
  ['mozart', 'person', 'Wolfgang Amadeus Mozart', 1756, 1791, 'tier_5_human', 'person', 'Q254'],
  ['napoleon', 'person', 'Napoleon Bonaparte', 1769, 1821, 'tier_5_human', 'person', 'Q517'],
  ['beethoven', 'person', 'Ludwig van Beethoven', 1770, 1827, 'tier_5_human', 'person', 'Q255'],
  ['darwin', 'person', 'Charles Darwin', 1809, 1882, 'tier_5_human', 'person', 'Q1035'],
  ['lovelace', 'person', 'Ada Lovelace', 1815, 1852, 'tier_5_human', 'person', 'Q7259'],
  ['marx', 'person', 'Karl Marx', 1818, 1883, 'tier_5_human', 'person', 'Q9061'],
  ['lincoln', 'person', 'Abraham Lincoln', 1809, 1865, 'tier_5_human', 'person', 'Q91'],
  ['pasteur', 'person', 'Louis Pasteur', 1822, 1895, 'tier_5_human', 'person', 'Q529'],
  ['edison', 'person', 'Thomas Edison', 1847, 1931, 'tier_5_human', 'person', 'Q8743'],
  ['van-gogh', 'person', 'Vincent van Gogh', 1853, 1890, 'tier_5_human', 'person', 'Q5582'],
  ['curie', 'person', 'Marie Curie', 1867, 1934, 'tier_5_human', 'person', 'Q7186'],
  ['wright', 'person', 'Orville Wright', 1871, 1948, 'tier_5_human', 'person', 'Q494455'],
  ['einstein', 'person', 'Albert Einstein', 1879, 1955, 'tier_5_human', 'person', 'Q937'],
  ['churchill', 'person', 'Winston Churchill', 1874, 1965, 'tier_5_human', 'politics', 'Q8102'],
  ['gandhi', 'person', 'Mahatma Gandhi', 1869, 1948, 'tier_5_human', 'person', 'Q1001'],
  ['franklin-r', 'person', 'Rosalind Franklin', 1920, 1958, 'tier_5_human', 'person', 'Q7474'],
  ['turing', 'person', 'Alan Turing', 1912, 1954, 'tier_5_human', 'person', 'Q7251'],
  ['mlk', 'person', 'Martin Luther King Jr.', 1929, 1968, 'tier_5_human', 'person', 'Q8027'],
  ['mandela', 'person', 'Nelson Mandela', 1918, 2013, 'tier_5_human', 'person', 'Q8023'],
  ['hawking', 'person', 'Stephen Hawking', 1942, 2018, 'tier_5_human', 'person', 'Q17714'],
  ['moon-landing', 'event', 'Apollo 11 Moon landing', 1969, 1969, 'tier_6_science', 'science', 'Q43653'],
  ['magna-carta', 'event', 'Magna Carta', 1215, 1215, 'tier_3_era', 'geopolitics', 'Q15175'],
  ['printing-press', 'event', 'Gutenberg Bible printed', 1455, 1455, 'tier_4_cultural', 'literature', 'Q8958b'],
  ['us-independence', 'event', 'US Declaration signed', 1776, 1776, 'tier_3_era', 'geopolitics', 'Q16450'],
  ['french-rev-start', 'event', 'Storming of the Bastille', 1789, 1789, 'tier_3_era', 'geopolitics', 'Q6534b'],
  ['telegraph', 'event', 'First telegraph message', 1844, 1844, 'tier_6_science', 'science', 'Q8744'],
  ['relativity', 'event', 'Special relativity published', 1905, 1905, 'tier_6_science', 'science', 'Q937'],
  ['penicillin', 'event', 'Penicillin in clinical use', 1942, 1942, 'tier_6_science', 'science', 'Q529'],
  ['dna-structure', 'event', 'DNA double helix published', 1953, 1953, 'tier_6_science', 'science', 'Q129081'],
  ['www-born', 'event', 'World Wide Web proposed', 1989, 1989, 'tier_6_science', 'science', 'Q355'],
]

function normalizeCatalogRow(row) {
  const [slug, entityType, title, start, end, tier, category, wid, facet] = row
  const cat = String(category)
  if (cat === 'philosophy' || cat === 'science' || cat.startsWith('future:science')) {
    return applyCatalogPatch([slug, entityType, title, start, end, 'tier_6_science', category, wid, facet])
  }
  return applyCatalogPatch(row)
}

/** Slug-level category/facet corrections applied after source merge. */
const CATALOG_ROW_PATCHES = {
  caesar: { category: 'office', facet: 'roman-republic' },
  augustus: { category: 'office', facet: 'roman-empire' },
  hannibal: { category: 'politics', facet: 'africa' },
  cleopatra: { category: 'politics', facet: 'africa' },
  washington: { category: 'politics', facet: 'americas' },
  mao: { category: 'politics', facet: 'asia' },
  lenin: { category: 'politics', facet: 'europe' },
  stalin: { category: 'politics', facet: 'europe' },
  churchill: { category: 'politics', facet: 'europe' },
  napoleon: { category: 'office', facet: 'france' },
  confucius: { facet: 'asia' },
  gandhi: { facet: 'asia' },
  mandela: { facet: 'africa' },
  lincoln: { category: 'politics', facet: 'americas' },
  austen: { category: 'culture', facet: 'literature' },
  dickens: { category: 'culture', facet: 'literature' },
  rembrandt: { category: 'culture', facet: 'literature' },
  shakespeare: { category: 'culture', facet: 'literature' },
  dante: { category: 'culture', facet: 'literature' },
  chopin: { category: 'culture', facet: 'music' },
  wagner: { category: 'culture', facet: 'music' },
  bach: { category: 'culture', facet: 'music' },
  mozart: { category: 'culture', facet: 'music' },
  beethoven: { category: 'culture', facet: 'music' },
}

function applyCatalogPatch(row) {
  const slug = String(row[0] ?? '')
  const patch = CATALOG_ROW_PATCHES[slug]
  if (!patch) return row
  const next = [...row]
  if (patch.category) next[6] = patch.category
  if (patch.facet !== undefined) next[8] = patch.facet
  return next
}

/** Wikidata ids already represented as National leaders (office) rows — drop duplicate person bars. */
const OFFICE_HOLDER_QIDS = new Set(
  [...US_PRESIDENTS_DATA, ...DE_CHANCELLORS_DATA, ...UK_PMS_DATA].map((row) =>
    String(row[4]).replace(/b$/, ''),
  ),
)

function dedupeOfficeHolders(rows) {
  return rows.filter((row) => {
    const [, entityType, , , , tier, category, wid] = row
    if (category === 'office') return true
    if (entityType !== 'person' || tier !== 'tier_5_human') return true
    const baseQid = String(wid).replace(/b$/, '')
    return !OFFICE_HOLDER_QIDS.has(baseQid)
  })
}

/** Drop later rows that repeat the same title and span (e.g. era + religion band duplicates). */
function dedupeOverlappingTitles(rows) {
  const seen = new Set()
  return rows.filter((row) => {
    const title = String(row[2] ?? '').trim().toLowerCase()
    const start = row[3]
    const end = row[4]
    if (!title || typeof start !== 'number' || typeof end !== 'number') return true
    const key = `${title}|${start}|${end}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

/** Drop later rows that reuse a catalog slug (ids become demo-${slug}). */
function dedupeCatalogSlugs(rows) {
  const seen = new Set()
  return rows.filter((row) => {
    const slug = String(row[0] ?? '')
    if (!slug) return true
    if (seen.has(slug)) return false
    seen.add(slug)
    return true
  })
}

const CATALOG = dedupeCatalogSlugs(
  dedupeOverlappingTitles(
  dedupeOfficeHolders(
  [
    ...HISTORICAL_CATALOG,
    ...GRANULARITY_CATALOG,
    ...EXPANDED_PEOPLE_CATALOG,
    ...MORE_HISTORY_CULTURE_CATALOG,
    ...ECONOMY_CATALOG,
    ...PEOPLE_AWARDS_SPORTS_CATALOG,
    ...DESIGN_CATALOG,
    ...SCIENCE_CATALOG,
    ...RELATIONS_CONTEXT_CATALOG,
    ...ROMAN_EMPERORS_CATALOG,
    ...CLASSICAL_EMPIRES_PEOPLE_CATALOG,
    ...GLOBAL_BALANCED_CATALOG,
    ...HIDDEN_LOD_BANDS_CATALOG,
    ...DETAIL_TIER_CATALOG,
    ...FUTURE_TIMELINE_CATALOG,
  ].map(normalizeCatalogRow),
  ),
  ),
)

function sqlEscape(s) {
  return s.replace(/'/g, "''")
}

const REGION_EMPIRE_SLUGS = new Set([
  'sumer',
  'akkad',
  'egypt-old',
  'egypt',
  'babylon',
  'assyria',
  'china-shang',
  'china-zhou',
  'greece',
  'alexander',
  'rome-republic',
  'roman',
  'han',
  'byzantine',
  'medieval',
  'mongol',
  'ottoman',
  'han',
])

function metadataJson(category, wid, slug, facet) {
  const base = { category }
  if (REGION_EMPIRE_SLUGS.has(slug)) base.region = slug
  if (facet) base.facet = facet
  const award = AWARD_BY_SLUG[slug]
  if (award) base.award = award
  if (category === 'awards' && facet) base.award = facet
  const terms = OFFICE_TERMS_BY_SLUG[slug]
  if (terms?.length) base.terms = terms
  const details = SEGMENT_DETAILS_BY_SLUG[slug]
  if (details?.length) base.details = details
  if (String(wid).startsWith('FT:')) {
    base.source = 'futuretimeline.net'
    base.sourceUrl = SOURCE_FT
  }
  return JSON.stringify(base)
}

const jsonPath = join(root, 'src/data/demo-catalog.json')
writeFileSync(jsonPath, JSON.stringify(CATALOG, null, 2) + '\n')

const officeTermsPath = join(root, 'src/data/office-terms-by-slug.json')
writeFileSync(officeTermsPath, JSON.stringify(OFFICE_TERMS_BY_SLUG, null, 2) + '\n')

/** Client shape matches SegmentDetailEvent (time_start / time_end). */
const segmentDetailsForClient = Object.fromEntries(
  Object.entries(SEGMENT_DETAILS_BY_SLUG).map(([slug, rows]) => [
    slug,
    rows.map((d) => ({
      id: d.id,
      title: d.title,
      time_start: d.start,
      time_end: d.end,
      kind: d.kind,
    })),
  ]),
)
const segmentDetailsPath = join(root, 'src/data/segment-details-by-slug.json')
writeFileSync(segmentDetailsPath, JSON.stringify(segmentDetailsForClient, null, 2) + '\n')

const values = CATALOG.map(
  ([slug, entityType, title, start, end, tier, category, wid, facet]) =>
    `  ('global', '${sqlEscape(entityType)}', '${sqlEscape(title)}', ${start}, ${end}, '${tier}', '${sqlEscape(metadataJson(category, wid, slug, facet))}', '${wid}')`,
).join(',\n')

const sql = `-- Demo global mesh nodes (generated by scripts/build-demo-catalog.mjs)
-- Includes ingest from https://www.futuretimeline.net/ (FT:* ids)
-- Safe to re-run: removes prior global demo rows with wikidata_id set

-- Required before inserts if DB predates LOD tier enum migrations
do $$
begin
  if not exists (
    select 1 from pg_enum e
    join pg_type t on e.enumtypid = t.oid
    join pg_namespace n on t.typnamespace = n.oid
    where n.nspname = 'public' and t.typname = 'lod_tier' and e.enumlabel = 'tier_6_science'
  ) then
    alter type public.lod_tier add value 'tier_6_science';
  end if;
  if not exists (
    select 1 from pg_enum e
    join pg_type t on e.enumtypid = t.oid
    join pg_namespace n on t.typnamespace = n.oid
    where n.nspname = 'public' and t.typname = 'lod_tier' and e.enumlabel = 'tier_7_economy'
  ) then
    alter type public.lod_tier add value 'tier_7_economy';
  end if;
end
$$;

delete from public.timeline_nodes
where mesh_source = 'global'
  and wikidata_id is not null;

insert into public.timeline_nodes (
  mesh_source, entity_type, title, time_start, time_end, lod_tier, metadata, wikidata_id
) values
${values};
`

writeFileSync(join(root, 'supabase/seed.sql'), sql)
console.log(
  `[time] Wrote ${CATALOG.length} events → demo-catalog.json + seed.sql`,
)

const verify = spawnSync(process.execPath, ['scripts/verify-wikidata-ids.mjs'], {
  cwd: root,
  stdio: 'inherit',
})
if (verify.status !== 0) {
  console.warn('[time] Wikidata verify reported mismatches (see above)')
}
