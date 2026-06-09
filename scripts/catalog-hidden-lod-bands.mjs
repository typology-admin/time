/**
 * Starter segments for LOD bands hidden by default (no prior catalog rows).
 * [slug, entity_type, title, time_start, time_end, lod_tier, category, wikidata_id, facet?]
 */

export const HIDDEN_LOD_BANDS_CATALOG = [
  // tier_0_cosmological
  ['planck-era', 'epoch', 'Planck epoch', -13800000000, -13798000000, 'tier_0_cosmological', 'cosmology', 'Q747522'],
  ['inflation-cosmo', 'epoch', 'Cosmic inflation', -13800000000, -13799500000, 'tier_0_cosmological', 'cosmology', 'Q31990'],
  ['bb-nucleosynthesis', 'epoch', 'Big Bang nucleosynthesis', -100, 1000, 'tier_0_cosmological', 'cosmology', 'Q31991'],
  ['quark-hadron', 'epoch', 'Quark–hadron transition', -10000000, -1000000, 'tier_0_cosmological', 'cosmology', 'Q11468d'],

  // tier_1_stellar
  ['stellar-nurseries', 'epoch', 'Star formation in molecular clouds', -13000000000, 2026, 'tier_1_stellar', 'stellar', 'Q523'],
  ['main-sequence', 'epoch', 'Main sequence (stellar lifetime)', -13000000000, 2026, 'tier_1_stellar', 'stellar', 'Q6243'],
  ['supernova-era', 'event', 'Supernova', -13000000000, 2026, 'tier_1_stellar', 'stellar', 'Q178532'],
  ['red-giant-sun', 'epoch', 'Sun as red giant (future)', 5000000000, 8000000000, 'tier_1_stellar', 'stellar', 'Q11398'],
  ['neutron-stars', 'epoch', 'Neutron stars & pulsars', -13000000000, 2026, 'tier_1_stellar', 'stellar', 'Q11358'],

  // tier_2_planetary
  ['solar-system-form', 'epoch', 'Solar System formation', -4600000000, -4400000000, 'tier_2_planetary', 'planetary', 'Q544'],
  ['terrestrial-planets', 'epoch', 'Terrestrial planets', -4600000000, 2026, 'tier_2_planetary', 'planetary', 'Q596'],
  ['gas-giants', 'epoch', 'Gas giant planets', -4600000000, 2026, 'tier_2_planetary', 'planetary', 'Q6343'],
  ['moon-evolution', 'epoch', 'Moon geological evolution', -4400000000, 2026, 'tier_2_planetary', 'planetary', 'Q405'],
  ['kuiper-belt', 'epoch', 'Kuiper belt & trans-Neptunian objects', -4600000000, 2026, 'tier_2_planetary', 'planetary', 'Q184749'],

  // tier_2_paleoclimate
  ['huronian-glaciation', 'epoch', 'Huronian glaciation', -2400000000, -2100000000, 'tier_2_paleoclimate', 'climate', 'Q113869b'],
  ['ordovician-glaciation', 'epoch', 'Ordovician–Silurian glaciation', -450000000, -420000000, 'tier_2_paleoclimate', 'climate', 'Q113869c'],
  ['permian-climate', 'epoch', 'Permian warm period', -299000000, -252000000, 'tier_2_paleoclimate', 'climate', 'Q47085'],
  ['eocene-optimum', 'epoch', 'Paleocene–Eocene Thermal Maximum', -56000000, -48000000, 'tier_2_paleoclimate', 'climate', 'Q757'],
  ['holocene-climate', 'epoch', 'Holocene climate stability', -11700, 2026, 'tier_2_paleoclimate', 'climate', 'Q11708'],

  // tier_3_evolution
  ['lucy-australopithecus', 'epoch', 'Australopithecus afarensis', -3900000, -2900000, 'tier_3_evolution', 'evolution', 'Q179757'],
  ['homo-erectus', 'epoch', 'Homo erectus', -2000000, -100000, 'tier_3_evolution', 'evolution', 'Q181769'],
  ['neanderthals', 'epoch', 'Neanderthals', -400000, -40000, 'tier_3_evolution', 'evolution', 'Q8426'],
  ['homo-sapiens', 'epoch', 'Anatomically modern humans', -300000, 2026, 'tier_3_evolution', 'evolution', 'Q15978631'],
  ['dog-domestication', 'event', 'Dog domestication', -30000, -10000, 'tier_3_evolution', 'evolution', 'Q144'],
  ['horse-domestication', 'event', 'Horse domestication', -5500, -3000, 'tier_3_evolution', 'evolution', 'Q726'],

  // tier_4_technology
  ['steam-power', 'movement', 'Steam power era', 1700, 1850, 'tier_4_technology', 'technology', 'Q12761'],
  ['electricity-grid', 'movement', 'Electrification', 1880, 1950, 'tier_4_technology', 'technology', 'Q12725'],
  ['assembly-line', 'event', 'Moving assembly line (Ford)', 1913, 1913, 'tier_4_technology', 'technology', 'Q44294'],
  ['transistor-era', 'movement', 'Transistor & semiconductor era', 1947, 1975, 'tier_4_technology', 'technology', 'Q5330'],
  ['personal-computing', 'movement', 'Personal computing', 1975, 2000, 'tier_4_technology', 'technology', 'Q16338'],
  ['mobile-internet', 'movement', 'Smartphone & mobile internet', 2007, 2026, 'tier_4_technology', 'technology', 'Q22645'],

  // tier_8_environment
  ['amazon-biome', 'epoch', 'Amazon rainforest biome', -50000000, 2026, 'tier_8_environment', 'ecology', 'Q3783'],
  ['coral-reefs', 'epoch', 'Coral reef ecosystems', -500000000, 2026, 'tier_8_environment', 'ecology', 'Q11254'],
  ['sixth-extinction', 'movement', 'Holocene extinction event', -10000, 2026, 'tier_8_environment', 'ecology', 'Q75450b'],
  ['montreal-protocol', 'event', 'Montreal Protocol signed', 1987, 1987, 'tier_8_environment', 'ecology', 'Q188822'],
  ['paris-agreement', 'event', 'Paris Agreement adopted', 2015, 2015, 'tier_8_environment', 'ecology', 'Q216219'],

  // tier_9_health
  ['black-death', 'event', 'Black Death pandemic', 1346, 1353, 'tier_9_health', 'epidemiology', 'Q153'],
  ['cholera-pandemics', 'movement', 'Cholera pandemics', 1817, 1923, 'tier_9_health', 'epidemiology', 'Q182578'],
  ['1918-flu', 'event', '1918 influenza pandemic', 1918, 1920, 'tier_9_health', 'epidemiology', 'Q47502'],
  ['hiv-aids', 'movement', 'HIV/AIDS pandemic', 1981, 2026, 'tier_9_health', 'epidemiology', 'Q12199'],
  ['who-founded', 'event', 'World Health Organization founded', 1948, 1948, 'tier_9_health', 'epidemiology', 'Q7817'],

  // tier_10_religion
  ['judaism-origins', 'movement', 'Ancient Israelite religion', -1200, 500, 'tier_10_religion', 'religion', 'Q9268'],
  ['early-christianity', 'movement', 'Early Christianity', 30, 325, 'tier_10_religion', 'religion', 'Q5043'],
  ['islam-rise', 'movement', 'Early Islam', 610, 750, 'tier_10_religion', 'religion', 'Q432'],
  ['protestant-reformation', 'movement', 'Protestant Reformation', 1517, 1648, 'tier_10_religion', 'religion', 'Q12562'],
  ['buddhism-spread', 'movement', 'Buddhism spreads in Asia', -500, 1200, 'tier_10_religion', 'religion', 'Q748'],

  // tier_11_linguistic
  ['cuneiform', 'movement', 'Cuneiform writing', -3200, -100, 'tier_11_linguistic', 'language', 'Q11768c'],
  ['alphabet-phoenician', 'movement', 'Phoenician alphabet', -1200, -800, 'tier_11_linguistic', 'language', 'Q12567'],
  ['latin-language', 'movement', 'Latin language', -700, 1500, 'tier_11_linguistic', 'language', 'Q397'],
  ['printing-standardization', 'movement', 'Print standardizes vernaculars', 1450, 1700, 'tier_11_linguistic', 'language', 'Q12568'],
  ['esperanto', 'event', 'Esperanto published', 1887, 1887, 'tier_11_linguistic', 'language', 'Q143'],

  // tier_12_agricultural
  ['neolithic-revolution', 'movement', 'Neolithic Revolution', -12000, -4000, 'tier_12_agricultural', 'agriculture', 'Q11204'],
  ['rice-cultivation', 'movement', 'Rice cultivation in East Asia', -8000, 2026, 'tier_12_agricultural', 'agriculture', 'Q107713'],
  ['mesopotamian-agriculture', 'movement', 'Mesopotamian irrigation agriculture', -6000, -500, 'tier_12_agricultural', 'agriculture', 'Q159618'],
  ['green-revolution', 'movement', 'Green Revolution', 1945, 1970, 'tier_12_agricultural', 'agriculture', 'Q154018'],
  ['industrial-agriculture', 'movement', 'Industrial agriculture', 1950, 2026, 'tier_12_agricultural', 'agriculture', 'Q11469'],

  // tier_13_misc
  ['unicode-standard', 'event', 'Unicode standard published', 1991, 1991, 'tier_13_misc', 'misc', 'Q58199'],
  ['metric-system', 'movement', 'Metric system adoption', 1799, 2026, 'tier_13_misc', 'misc', 'Q47506'],
  ['universal-declaration', 'event', 'Universal Declaration of Human Rights', 1948, 1948, 'tier_13_misc', 'misc', 'Q7813'],
  ['internet-protocol', 'event', 'TCP/IP standardization', 1983, 1983, 'tier_13_misc', 'misc', 'Q8366b'],
]
