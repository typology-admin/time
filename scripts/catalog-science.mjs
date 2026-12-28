/**
 * Science & philosophy LOD row — discoveries, engineering, computing, AI.
 * [slug, entity_type, title, time_start, time_end, lod_tier, category, wikidata_id, facet?]
 */

export const SCIENCE_CATALOG = [
  // Physics & astronomy
  ['kepler-laws', 'event', 'Kepler’s laws of planetary motion', 1609, 1609, 'tier_6_science', 'science', ''],
  ['newton-opticks', 'event', 'Newton publishes Opticks', 1704, 1704, 'tier_6_science', 'science', ''],
  ['coulomb-law', 'event', 'Coulomb’s law published', 1785, 1785, 'tier_6_science', 'science', ''],
  ['faraday-induction', 'event', 'Electromagnetic induction discovered', 1831, 1831, 'tier_6_science', 'science', ''],
  ['maxwell-equations', 'event', 'Maxwell’s equations unified', 1865, 1865, 'tier_6_science', 'science', ''],
  ['x-rays', 'event', 'X-rays discovered', 1895, 1895, 'tier_6_science', 'science', ''],
  ['radioactivity', 'event', 'Radioactivity discovered', 1896, 1896, 'tier_6_science', 'science', ''],
  ['planck-quantum', 'event', 'Planck proposes quantum energy', 1900, 1900, 'tier_6_science', 'science', ''],
  ['bohr-model', 'event', 'Bohr model of the atom', 1913, 1913, 'tier_6_science', 'science', ''],
  ['general-relativity', 'event', 'General relativity published', 1915, 1915, 'tier_6_science', 'science', ''],
  ['quantum-mechanics', 'movement', 'Quantum mechanics developed', 1925, 1935, 'tier_6_science', 'science', 'Q944'],
  ['nuclear-fission', 'event', 'Nuclear fission discovered', 1938, 1939, 'tier_6_science', 'science', ''],
  ['manhattan-first-bomb', 'event', 'First nuclear weapon detonated', 1945, 1945, 'tier_6_science', 'science', ''],
  ['laser-invented', 'event', 'Laser demonstrated', 1960, 1960, 'tier_6_science', 'science', ''],
  ['cosmic-microwave', 'event', 'COBE maps cosmic microwave background', 1992, 1992, 'tier_6_science', 'science', ''],
  ['higgs-boson', 'event', 'Higgs boson discovery announced', 2012, 2012, 'tier_6_science', 'science', ''],
  ['gravitational-waves', 'event', 'Gravitational waves detected (LIGO)', 2016, 2016, 'tier_6_science', 'science', ''],
  ['black-hole-image', 'event', 'First black hole image (EHT)', 2019, 2019, 'tier_6_science', 'science', ''],
  ['jwst-launch', 'event', 'James Webb Space Telescope launched', 2021, 2021, 'tier_6_science', 'science', ''],
  ['space-age', 'movement', 'Space Age', 1957, 1975, 'tier_6_science', 'science', ''],

  // Chemistry & materials
  ['lavoisier-chemistry', 'event', 'Modern chemistry (Lavoisier)', 1789, 1789, 'tier_6_science', 'science', ''],
  ['volta-battery', 'event', 'Voltaic pile (first battery)', 1800, 1800, 'tier_6_science', 'science', ''],
  ['periodic-table', 'event', 'Periodic table published', 1869, 1869, 'tier_6_science', 'science', ''],
  ['graphene', 'event', 'Graphene isolated', 2004, 2004, 'tier_6_science', 'science', ''],

  // Biology & medicine
  ['microscope-era', 'movement', 'Microscopy transforms biology', 1670, 1700, 'tier_6_science', 'science', ''],
  ['smallpox-vaccine', 'event', 'Smallpox vaccine (Jenner)', 1796, 1796, 'tier_6_science', 'science', ''],
  ['cell-theory', 'event', 'Cell theory established', 1839, 1839, 'tier_6_science', 'science', ''],
  ['germ-theory', 'event', 'Germ theory of disease', 1861, 1861, 'tier_6_science', 'science', ''],
  ['origin-of-species', 'event', 'On the Origin of Species published', 1859, 1859, 'tier_6_science', 'science', ''],
  ['insulin-therapy', 'event', 'Insulin used to treat diabetes', 1922, 1922, 'tier_6_science', 'science', ''],
  ['polio-vaccine', 'event', 'Salk polio vaccine licensed', 1955, 1955, 'tier_6_science', 'science', ''],
  ['heart-transplant', 'event', 'First human heart transplant', 1967, 1967, 'tier_6_science', 'science', ''],
  ['recombinant-dna', 'event', 'Recombinant DNA created', 1973, 1973, 'tier_6_science', 'science', ''],
  ['pcr-invented', 'event', 'PCR technique invented', 1983, 1983, 'tier_6_science', 'science', ''],
  ['dolly-sheep', 'event', 'First mammal cloned (Dolly)', 1996, 1996, 'tier_6_science', 'science', ''],
  ['neanderthal-genome', 'event', 'Neanderthal genome sequenced', 2010, 2010, 'tier_6_science', 'science', ''],
  ['crispr-editing', 'event', 'CRISPR-Cas9 gene editing demonstrated', 2012, 2012, 'tier_6_science', 'science', ''],
  ['mrna-vaccines', 'event', 'mRNA COVID-19 vaccines deployed', 2020, 2021, 'tier_6_science', 'science', 'Q84263196c'],
  ['genomics-era', 'movement', 'Genomics & biotech era', 1990, 2026, 'tier_6_science', 'science', ''],

  // Engineering & infrastructure
  ['steam-engine-watt', 'event', 'Watt steam engine patented', 1769, 1769, 'tier_6_science', 'science', ''],
  ['first-flight', 'event', 'First powered airplane flight', 1903, 1903, 'tier_6_science', 'science', ''],
  ['nuclear-power-grid', 'event', 'First grid nuclear power', 1954, 1954, 'tier_6_science', 'science', ''],
  ['sputnik', 'event', 'Sputnik 1 launched', 1957, 1957, 'tier_6_science', 'science', ''],
  ['voyager-launch', 'event', 'Voyager probes launched', 1977, 1977, 'tier_6_science', 'science', ''],
  ['hubble-launch', 'event', 'Hubble Space Telescope launched', 1990, 1990, 'tier_6_science', 'science', ''],
  ['iss-started', 'event', 'International Space Station assembly begins', 1998, 1998, 'tier_6_science', 'science', 'Q25271'],
  ['mars-perseverance', 'event', 'Perseverance rover lands on Mars', 2021, 2021, 'tier_6_science', 'science', ''],

  // Computing, networks & electronics
  ['transistor', 'event', 'Transistor invented', 1947, 1947, 'tier_6_science', 'science', 'Q5339'],
  ['eniac', 'event', 'ENIAC operational', 1945, 1945, 'tier_6_science', 'science', ''],
  ['integrated-circuit', 'event', 'Integrated circuit demonstrated', 1958, 1958, 'tier_6_science', 'science', ''],
  ['arpanet', 'event', 'ARPANET first message', 1969, 1969, 'tier_6_science', 'science', ''],
  ['tcp-ip', 'event', 'TCP/IP protocol standard', 1983, 1983, 'tier_6_science', 'science', ''],
  ['linux-released', 'event', 'Linux kernel released', 1991, 1991, 'tier_6_science', 'science', 'Q388'],
  ['information-age', 'movement', 'Information age', 1970, 2026, 'tier_6_science', 'science', ''],

  // Artificial intelligence & machine learning
  ['turing-test', 'event', 'Turing’s “Computing Machinery” paper', 1950, 1950, 'tier_6_science', 'science', ''],
  ['dartmouth-ai', 'event', 'Dartmouth AI summer workshop', 1956, 1956, 'tier_6_science', 'science', ''],
  ['expert-systems-era', 'movement', 'Expert systems era', 1970, 1990, 'tier_6_science', 'science', ''],
  ['deep-blue', 'event', 'Deep Blue defeats Kasparov', 1997, 1997, 'tier_6_science', 'science', ''],
  ['imagenet-breakthrough', 'event', 'AlexNet wins ImageNet', 2012, 2012, 'tier_6_science', 'science', ''],
  ['alphago', 'event', 'AlphaGo defeats Lee Sedol', 2016, 2016, 'tier_6_science', 'science', ''],
  ['transformer-architecture', 'event', '“Attention Is All You Need” published', 2017, 2017, 'tier_6_science', 'science', ''],
  ['alphafold', 'event', 'AlphaFold solves protein folding', 2020, 2020, 'tier_6_science', 'science', ''],
  ['deepmind-founded', 'organization', 'DeepMind', 2010, 2026, 'tier_6_science', 'science', ''],
  ['gpt-3', 'event', 'GPT-3 released', 2020, 2020, 'tier_6_science', 'science', ''],
  ['chatgpt-launch', 'event', 'ChatGPT launched', 2022, 2022, 'tier_6_science', 'science', ''],
  ['llm-era', 'movement', 'Large language model era', 2017, 2026, 'tier_6_science', 'science', ''],

  // Cross-disciplinary & contemporary
  ['godel-incompleteness', 'event', 'Gödel incompleteness theorems', 1931, 1931, 'tier_6_science', 'science', ''],
  ['ipcc-founded', 'event', 'IPCC established', 1988, 1988, 'tier_6_science', 'science', ''],
  ['montreal-protocol', 'event', 'Montreal Protocol signed', 1987, 1987, 'tier_6_science', 'science', ''],
  ['human-genome-draft', 'event', 'Human Genome Project draft', 2001, 2001, 'tier_6_science', 'science', ''],
  ['large-hadron-collider', 'event', 'Large Hadron Collider operational', 2008, 2008, 'tier_6_science', 'science', ''],
  ['covid-genome', 'event', 'SARS-CoV-2 genome sequenced', 2020, 2020, 'tier_6_science', 'science', 'Q84263196d'],
]
