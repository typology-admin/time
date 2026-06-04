/**
 * Science & philosophy LOD row — discoveries, engineering, computing, AI.
 * [slug, entity_type, title, time_start, time_end, lod_tier, category, wikidata_id, facet?]
 */

export const SCIENCE_CATALOG = [
  // Physics & astronomy
  ['kepler-laws', 'event', 'Kepler’s laws of planetary motion', 1609, 1609, 'tier_6_science', 'science', 'Q224542'],
  ['newton-opticks', 'event', 'Newton publishes Opticks', 1704, 1704, 'tier_6_science', 'science', 'Q935c'],
  ['coulomb-law', 'event', 'Coulomb’s law published', 1785, 1785, 'tier_6_science', 'science', 'Q11468c'],
  ['faraday-induction', 'event', 'Electromagnetic induction discovered', 1831, 1831, 'tier_6_science', 'science', 'Q8750'],
  ['maxwell-equations', 'event', 'Maxwell’s equations unified', 1865, 1865, 'tier_6_science', 'science', 'Q181651'],
  ['x-rays', 'event', 'X-rays discovered', 1895, 1895, 'tier_6_science', 'science', 'Q83035'],
  ['radioactivity', 'event', 'Radioactivity discovered', 1896, 1896, 'tier_6_science', 'science', 'Q1123'],
  ['planck-quantum', 'event', 'Planck proposes quantum energy', 1900, 1900, 'tier_6_science', 'science', 'Q41388'],
  ['bohr-model', 'event', 'Bohr model of the atom', 1913, 1913, 'tier_6_science', 'science', 'Q80930'],
  ['general-relativity', 'event', 'General relativity published', 1915, 1915, 'tier_6_science', 'science', 'Q11474'],
  ['quantum-mechanics', 'movement', 'Quantum mechanics developed', 1925, 1935, 'tier_6_science', 'science', 'Q944'],
  ['nuclear-fission', 'event', 'Nuclear fission discovered', 1938, 1939, 'tier_6_science', 'science', 'Q11439'],
  ['manhattan-first-bomb', 'event', 'First nuclear weapon detonated', 1945, 1945, 'tier_6_science', 'science', 'Q170000'],
  ['laser-invented', 'event', 'Laser demonstrated', 1960, 1960, 'tier_6_science', 'science', 'Q161439'],
  ['cosmic-microwave', 'event', 'COBE maps cosmic microwave background', 1992, 1992, 'tier_6_science', 'science', 'Q623'],
  ['higgs-boson', 'event', 'Higgs boson discovery announced', 2012, 2012, 'tier_6_science', 'science', 'Q207007'],
  ['gravitational-waves', 'event', 'Gravitational waves detected (LIGO)', 2016, 2016, 'tier_6_science', 'science', 'Q2744642'],
  ['black-hole-image', 'event', 'First black hole image (EHT)', 2019, 2019, 'tier_6_science', 'science', 'Q48802733'],
  ['jwst-launch', 'event', 'James Webb Space Telescope launched', 2021, 2021, 'tier_6_science', 'science', 'Q108767041'],
  ['space-age', 'movement', 'Space Age', 1957, 1975, 'tier_6_science', 'science', 'Q40561b'],

  // Chemistry & materials
  ['lavoisier-chemistry', 'event', 'Modern chemistry (Lavoisier)', 1789, 1789, 'tier_6_science', 'science', 'Q39609'],
  ['volta-battery', 'event', 'Voltaic pile (first battery)', 1800, 1800, 'tier_6_science', 'science', 'Q47428'],
  ['periodic-table', 'event', 'Periodic table published', 1869, 1869, 'tier_6_science', 'science', 'Q106893'],
  ['graphene', 'event', 'Graphene isolated', 2004, 2004, 'tier_6_science', 'science', 'Q671867'],

  // Biology & medicine
  ['microscope-era', 'movement', 'Microscopy transforms biology', 1670, 1700, 'tier_6_science', 'science', 'Q11412'],
  ['smallpox-vaccine', 'event', 'Smallpox vaccine (Jenner)', 1796, 1796, 'tier_6_science', 'science', 'Q49636'],
  ['cell-theory', 'event', 'Cell theory established', 1839, 1839, 'tier_6_science', 'science', 'Q190590'],
  ['germ-theory', 'event', 'Germ theory of disease', 1861, 1861, 'tier_6_science', 'science', 'Q41265'],
  ['origin-of-species', 'event', 'On the Origin of Species published', 1859, 1859, 'tier_6_science', 'science', 'Q12665'],
  ['insulin-therapy', 'event', 'Insulin used to treat diabetes', 1922, 1922, 'tier_6_science', 'science', 'Q41267'],
  ['polio-vaccine', 'event', 'Salk polio vaccine licensed', 1955, 1955, 'tier_6_science', 'science', 'Q183356'],
  ['heart-transplant', 'event', 'First human heart transplant', 1967, 1967, 'tier_6_science', 'science', 'Q131322'],
  ['recombinant-dna', 'event', 'Recombinant DNA created', 1973, 1973, 'tier_6_science', 'science', 'Q166283'],
  ['pcr-invented', 'event', 'PCR technique invented', 1983, 1983, 'tier_6_science', 'science', 'Q186442'],
  ['dolly-sheep', 'event', 'First mammal cloned (Dolly)', 1996, 1996, 'tier_6_science', 'science', 'Q2113'],
  ['neanderthal-genome', 'event', 'Neanderthal genome sequenced', 2010, 2010, 'tier_6_science', 'science', 'Q83310'],
  ['crispr-editing', 'event', 'CRISPR-Cas9 gene editing demonstrated', 2012, 2012, 'tier_6_science', 'science', 'Q138948'],
  ['mrna-vaccines', 'event', 'mRNA COVID-19 vaccines deployed', 2020, 2021, 'tier_6_science', 'science', 'Q84263196c'],
  ['genomics-era', 'movement', 'Genomics & biotech era', 1990, 2026, 'tier_6_science', 'science', 'Q7197b'],

  // Engineering & infrastructure
  ['steam-engine-watt', 'event', 'Watt steam engine patented', 1769, 1769, 'tier_6_science', 'science', 'Q201149'],
  ['first-flight', 'event', 'First powered airplane flight', 1903, 1903, 'tier_6_science', 'science', 'Q6106'],
  ['nuclear-power-grid', 'event', 'First grid nuclear power', 1954, 1954, 'tier_6_science', 'science', 'Q12705'],
  ['sputnik', 'event', 'Sputnik 1 launched', 1957, 1957, 'tier_6_science', 'science', 'Q40561'],
  ['voyager-launch', 'event', 'Voyager probes launched', 1977, 1977, 'tier_6_science', 'science', 'Q74361'],
  ['hubble-launch', 'event', 'Hubble Space Telescope launched', 1990, 1990, 'tier_6_science', 'science', 'Q2516'],
  ['iss-started', 'event', 'International Space Station assembly begins', 1998, 1998, 'tier_6_science', 'science', 'Q25271'],
  ['mars-perseverance', 'event', 'Perseverance rover lands on Mars', 2021, 2021, 'tier_6_science', 'science', 'Q100272924'],

  // Computing, networks & electronics
  ['transistor', 'event', 'Transistor invented', 1947, 1947, 'tier_6_science', 'science', 'Q5339'],
  ['eniac', 'event', 'ENIAC operational', 1945, 1945, 'tier_6_science', 'science', 'Q169094'],
  ['integrated-circuit', 'event', 'Integrated circuit demonstrated', 1958, 1958, 'tier_6_science', 'science', 'Q182453'],
  ['arpanet', 'event', 'ARPANET first message', 1969, 1969, 'tier_6_science', 'science', 'Q161081'],
  ['tcp-ip', 'event', 'TCP/IP protocol standard', 1983, 1983, 'tier_6_science', 'science', 'Q150741'],
  ['linux-released', 'event', 'Linux kernel released', 1991, 1991, 'tier_6_science', 'science', 'Q388'],
  ['information-age', 'movement', 'Information age', 1970, 2026, 'tier_6_science', 'science', 'Q166142b'],

  // Artificial intelligence & machine learning
  ['turing-test', 'event', 'Turing’s “Computing Machinery” paper', 1950, 1950, 'tier_6_science', 'science', 'Q3045147'],
  ['dartmouth-ai', 'event', 'Dartmouth AI summer workshop', 1956, 1956, 'tier_6_science', 'science', 'Q1167563'],
  ['expert-systems-era', 'movement', 'Expert systems era', 1970, 1990, 'tier_6_science', 'science', 'Q1167563b'],
  ['deep-blue', 'event', 'Deep Blue defeats Kasparov', 1997, 1997, 'tier_6_science', 'science', 'Q272275'],
  ['imagenet-breakthrough', 'event', 'AlexNet wins ImageNet', 2012, 2012, 'tier_6_science', 'science', 'Q17026580'],
  ['alphago', 'event', 'AlphaGo defeats Lee Sedol', 2016, 2016, 'tier_6_science', 'science', 'Q21158902'],
  ['transformer-architecture', 'event', '“Attention Is All You Need” published', 2017, 2017, 'tier_6_science', 'science', 'Q55648252'],
  ['alphafold', 'event', 'AlphaFold solves protein folding', 2020, 2020, 'tier_6_science', 'science', 'Q104839459'],
  ['deepmind-founded', 'organization', 'DeepMind', 2010, 2026, 'tier_6_science', 'science', 'Q15943372'],
  ['gpt-3', 'event', 'GPT-3 released', 2020, 2020, 'tier_6_science', 'science', 'Q97213543'],
  ['chatgpt-launch', 'event', 'ChatGPT launched', 2022, 2022, 'tier_6_science', 'science', 'Q115772687'],
  ['llm-era', 'movement', 'Large language model era', 2017, 2026, 'tier_6_science', 'science', 'Q1167563c'],

  // Cross-disciplinary & contemporary
  ['godel-incompleteness', 'event', 'Gödel incompleteness theorems', 1931, 1931, 'tier_6_science', 'science', 'Q434020'],
  ['ipcc-founded', 'event', 'IPCC established', 1988, 1988, 'tier_6_science', 'science', 'Q478318'],
  ['montreal-protocol', 'event', 'Montreal Protocol signed', 1987, 1987, 'tier_6_science', 'science', 'Q131066'],
  ['human-genome-draft', 'event', 'Human Genome Project draft', 2001, 2001, 'tier_6_science', 'science', 'Q7197c'],
  ['large-hadron-collider', 'event', 'Large Hadron Collider operational', 2008, 2008, 'tier_6_science', 'science', 'Q40608'],
  ['covid-genome', 'event', 'SARS-CoV-2 genome sequenced', 2020, 2020, 'tier_6_science', 'science', 'Q84263196d'],
]
