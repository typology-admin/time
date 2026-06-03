/**
 * Hardcoded ingest from https://www.futuretimeline.net/
 * (21st–22nd century predictions, far future, beyond — paraphrased titles, decade/year spans)
 * Re-run: npm run seed:generate
 */

/** [slug, entity_type, title, time_start, time_end, lod_tier, category, wikidata_id] */
function ft(slug, entityType, title, start, end, tier, category) {
  return [slug, entityType, title, start, end, tier, category, `FT:${slug}`]
}

/** Point event in a single year */
function y(slug, title, year, tier = 'tier_5_human', category = 'future') {
  return ft(slug, 'prediction', title, year, year, tier, category)
}

/** Span within a decade (tier_4 cultural / tech trends) */
function decade(slug, title, start, end, category = 'future') {
  return ft(slug, 'prediction', title, start, end, 'tier_4_cultural', category)
}

/** Long era / century band */
function era(slug, title, start, end, category = 'future') {
  return ft(slug, 'era', title, start, end, 'tier_3_era', category)
}

export const FUTURE_TIMELINE_CATALOG = [
  // —— Site structure / era bands ——
  era('ft-21c', '21st century — climate & technological upheaval (Future Timeline)', 2000, 2099, 'future:era'),
  era('ft-22c', '22nd century — transhumanism & space colonisation (Future Timeline)', 2100, 2199, 'future:era'),
  era('ft-far', 'Far future — post-biological humanity in the Galaxy (Future Timeline)', 2200, 2999, 'future:cosmology'),
  era('ft-beyond-10k', 'Beyond 10,000 AD — fate of the Universe (Future Timeline)', 10000, 50000, 'future:cosmology'),
  era('ft-beyond-1m', 'Beyond 1 million AD (Future Timeline)', 1000000, 5000000, 'future:cosmology'),

  // —— 2020s (futuretimeline.net/21stcentury/2020-2029.htm) ——
  y('ft-2020-malaria', 'Progress towards malaria elimination', 2020, 'tier_3_era', 'future:health'),
  y('ft-2020-ps5', 'PlayStation 5 launched', 2020, 'tier_4_cultural', 'future:tech'),
  y('ft-2020-jwst', 'James Webb Space Telescope launched', 2021, 'tier_4_cultural', 'future:space'),
  y('ft-2021-perseverance', 'NASA Perseverance rover lands on Mars', 2021, 'tier_4_cultural', 'future:space'),
  y('ft-2021-tokyo-olympics', 'Tokyo hosts the Olympic Games', 2021, 'tier_3_era', 'future:society'),
  y('ft-2022-exascale', 'First exascale computer deployed', 2022, 'tier_4_cultural', 'future:tech'),
  y('ft-2022-crossrail', 'Crossrail opens in London', 2022, 'tier_3_era', 'future:infrastructure'),
  y('ft-2022-beijing-winter', 'Beijing hosts the Winter Olympics', 2022, 'tier_3_era', 'future:society'),
  y('ft-2022-qatar-wc', 'Qatar hosts the FIFA World Cup', 2022, 'tier_3_era', 'future:society'),
  y('ft-2023-gpt4', 'OpenAI releases GPT-4', 2023, 'tier_4_cultural', 'future:ai'),
  y('ft-2023-chandrayaan3', "India's Chandrayaan-3 lands near lunar south pole", 2023, 'tier_4_cultural', 'future:space'),
  y('ft-2023-quantum-1k', 'IBM debuts 1,000+ qubit quantum processor', 2023, 'tier_4_cultural', 'future:tech'),
  y('ft-2024-eclipse-na', 'Total solar eclipse across North America', 2024, 'tier_5_human', 'future:science'),
  y('ft-2024-paris-olympics', 'Paris hosts the Summer Olympic Games', 2024, 'tier_3_era', 'future:society'),
  y('ft-2024-solar-probe', "First probe flies into the Sun's outer atmosphere", 2024, 'tier_4_cultural', 'future:space'),
  y('ft-2025-unemployment-ai', 'Technological unemployment rising rapidly', 2025, 'tier_3_era', 'future:ai'),
  y('ft-2025-tv-internet', 'All television becoming Internet-based', 2025, 'tier_4_cultural', 'future:tech'),
  y('ft-2025-ev-bans', 'Many cities ban fossil fuel-powered vehicles', 2025, 'tier_3_era', 'future:climate'),
  y('ft-2025-rubin', 'First light for Vera C. Rubin Observatory', 2025, 'tier_4_cultural', 'future:space'),
  y('ft-2026-orion', "First crewed flight of NASA's Orion spacecraft", 2026, 'tier_4_cultural', 'future:space'),
  y('ft-2026-gta6', 'Grand Theft Auto VI launched', 2026, 'tier_4_cultural', 'future:tech'),
  y('ft-2026-quantum-10k', 'Quantum computer with 10,000+ qubits', 2026, 'tier_4_cultural', 'future:tech'),
  y('ft-2027-plato', 'PLATO exoplanet observatory operational', 2027, 'tier_4_cultural', 'future:space'),
  y('ft-2027-maglev-japan', 'Tokyo and Nagoya connected by high-speed maglev', 2027, 'tier_3_era', 'future:infrastructure'),
  y('ft-2027-roman-telescope', 'Nancy Grace Roman Space Telescope launched', 2027, 'tier_4_cultural', 'future:space'),
  y('ft-2028-mrna-cancer', 'mRNA vaccines for cancer and heart disease', 2028, 'tier_4_cultural', 'future:health'),
  y('ft-2028-orbital-reef', 'Orbital Reef space station operational', 2028, 'tier_4_cultural', 'future:space'),
  y('ft-2029-china-economy', "China's economy surpasses that of the U.S.", 2029, 'tier_3_era', 'future:economy'),
  y('ft-2029-lunar-gateway', 'Completion of Lunar Gateway', 2029, 'tier_4_cultural', 'future:space'),
  y('ft-2029-artemis-iv', 'Artemis IV returns astronauts to lunar surface', 2029, 'tier_4_cultural', 'future:space'),
  y('ft-2029-eelt', 'European Extremely Large Telescope operational', 2029, 'tier_4_cultural', 'future:space'),
  y('ft-2029-quantum-1m', 'Quantum computer with 1 million qubits', 2029, 'tier_4_cultural', 'future:tech'),
  decade('ft-2020s-climate', 'America–China tensions in Asia-Pacific', 2020, 2029, 'future:politics'),
  decade('ft-2020s-longevity', 'Progress with longevity extension', 2020, 2029, 'future:health'),

  // —— 2030s ——
  y('ft-2030-europa', "NASA Europa Clipper searches for life", 2030, 'tier_4_cultural', 'future:space'),
  y('ft-2030-6g', '6G standard released', 2030, 'tier_4_cultural', 'future:tech'),
  y('ft-2030-wc', 'FIFA World Cup 2030', 2030, 'tier_3_era', 'future:society'),
  y('ft-2030-metaverse', 'Metaverse reaches $5 trillion in size', 2030, 'tier_4_cultural', 'future:tech'),
  y('ft-2031-juice', 'Jupiter Icy Moons Explorer (JUICE) at Jupiter', 2031, 'tier_4_cultural', 'future:space'),
  y('ft-2032-iss-deorbit', 'International Space Station deorbited', 2032, 'tier_4_cultural', 'future:space'),
  y('ft-2032-brisbane-olympics', 'Brisbane hosts Summer Olympic Games', 2032, 'tier_3_era', 'future:society'),
  y('ft-2033-mars-sample', 'First samples from Mars returned to Earth', 2033, 'tier_4_cultural', 'future:space'),
  y('ft-2033-starlink-42k', "Starlink 42,000-satellite constellation complete", 2033, 'tier_4_cultural', 'future:space'),
  y('ft-2034-iter', 'ITER fusion reactor research operation begins', 2034, 'tier_4_cultural', 'future:energy'),
  y('ft-2034-dragonfly', "NASA Dragonfly lands on Titan", 2034, 'tier_4_cultural', 'future:space'),
  y('ft-2034-lisa', 'Laser Interferometer Space Antenna (LISA) launched', 2034, 'tier_4_cultural', 'future:science'),
  y('ft-2035-lunar-base', 'First permanent lunar base established', 2035, 'tier_4_cultural', 'future:space'),
  y('ft-2035-life-beyond-earth', 'First definitive evidence of life beyond Earth', 2035, 'tier_3_era', 'future:science'),
  y('ft-2036-einstein-telescope', 'Einstein Telescope operational', 2036, 'tier_4_cultural', 'future:science'),
  y('ft-2037-zettascale', 'Supercomputers reach zettascale', 2037, 'tier_4_cultural', 'future:tech'),
  y('ft-2038-ev-100', 'EV market share approaching 100% in most countries', 2038, 'tier_3_era', 'future:climate'),
  y('ft-2039-pop-9b', 'Global population reaches 9 billion', 2039, 'tier_3_era', 'future:society'),
  y('ft-2039-1p5c', 'Global warming hits 1.5°C', 2039, 'tier_3_era', 'future:climate'),
  y('ft-2039-arctic-icefree', 'Arctic Ocean ice-free during summer', 2039, 'tier_3_era', 'future:climate'),
  decade('ft-2030s-ai-trillion', 'Generative AI trillion-dollar market', 2030, 2039, 'future:ai'),
  decade('ft-2030s-ocean-mapped', 'Entire ocean floor mapped', 2030, 2039, 'future:science'),
  decade('ft-2030s-bangkok-flood', 'Much of Bangkok abandoned due to flooding', 2030, 2039, 'future:climate'),
  decade('ft-2030s-robot-billion', 'One billion service robots worldwide', 2030, 2039, 'future:ai'),

  // —— 2040s ——
  y('ft-2040-fusion-near', 'Fusion power nearing commercial availability', 2040, 'tier_4_cultural', 'future:energy'),
  y('ft-2040-virtual-telepathy', 'Virtual telepathy dominates personal communications', 2040, 'tier_4_cultural', 'future:tech'),
  y('ft-2041-l3-cars', 'Level 3+ autonomous cars majority of new sales', 2041, 'tier_4_cultural', 'future:tech'),
  y('ft-2042-habitable-worlds', 'Habitable Worlds Observatory launched', 2042, 'tier_4_cultural', 'future:space'),
  y('ft-2043-3d-organs', '3D bioprinting of human organs', 2043, 'tier_4_cultural', 'future:health'),
  y('ft-2044-ai-inflection', 'Inflection point for human–AI interactions', 2044, 'tier_4_cultural', 'future:ai'),
  y('ft-2045-vertical-farm', '10% of crop production from vertical farming', 2045, 'tier_3_era', 'future:climate'),
  y('ft-2046-extinctions', 'Major extinctions of animal and plant life', 2046, 'tier_3_era', 'future:climate'),
  y('ft-2047-carbon-price', 'Carbon pricing ubiquitous worldwide', 2047, 'tier_3_era', 'future:climate'),
  y('ft-2048-2c', 'Global warming reaches 2°C', 2048, 'tier_3_era', 'future:climate'),
  y('ft-2049-belt-road', "Completion of China's Belt and Road Initiative", 2049, 'tier_3_era', 'future:economy'),
  decade('ft-2040s-africa-ev', 'Africa transitions to 100% electric car sales', 2040, 2049, 'future:climate'),
  decade('ft-2040s-transglobal', 'Transglobal highway and rail network emerges', 2040, 2049, 'future:infrastructure'),

  // —— 2050s ——
  y('ft-2050-net-zero-mixed', 'Net zero progress mixed globally', 2050, 'tier_3_era', 'future:climate'),
  y('ft-2050-amazon-30', 'Amazon rainforest lost 30% of original tree cover', 2050, 'tier_3_era', 'future:climate'),
  y('ft-2050-us-400m', 'U.S. population reaches 400 million', 2050, 'tier_3_era', 'future:society'),
  y('ft-2052-designer-babies', 'Genetically engineered designer babies for the rich', 2052, 'tier_4_cultural', 'future:biotech'),
  y('ft-2054-bionic-eyes', 'Bionic eyes perfected', 2054, 'tier_4_cultural', 'future:health'),
  y('ft-2055-space-leap', 'Spaceflight takes a leap forward', 2055, 'tier_4_cultural', 'future:space'),
  y('ft-2056-amoc', 'Collapse of Atlantic meridional overturning circulation', 2056, 'tier_3_era', 'future:climate'),
  y('ft-2057-enceladus', 'ESA lands probe on Enceladus', 2057, 'tier_4_cultural', 'future:space'),
  y('ft-2058-oil-end', 'End of the oil age', 2058, 'tier_3_era', 'future:energy'),
  y('ft-2059-mars-presence', 'Mars has permanent human presence', 2059, 'tier_4_cultural', 'future:space'),
  decade('ft-2050s-supergrids', 'Continent-wide supergrids supply much of world energy', 2050, 2059, 'future:energy'),
  decade('ft-2050s-democracy', 'Vast majority of countries have achieved democracy', 2050, 2059, 'future:politics'),

  // —— 2060s–2090s (selected) ——
  decade('ft-2060s', 'Heavy cargo deployments to lunar surface', 2060, 2069, 'future:space'),
  decade('ft-2070s', 'International Lunar Research Station long-term ops', 2070, 2079, 'future:space'),
  y('ft-2080-trillionaire', "World's first trillionaire", 2080, 'tier_3_era', 'future:economy'),
  decade('ft-2090s-transhuman-sports', 'Transhuman sports competitors', 2090, 2099, 'future:society'),

  // —— 22nd century (futuretimeline.net/22ndcentury) ——
  y('ft-2100-ai-amplify', 'Human intelligence vastly amplified by AI', 2100, 'tier_4_cultural', 'future:ai'),
  y('ft-2100-africa-centre', 'Africa a major urban and political centre', 2100, 'tier_3_era', 'future:society'),
  y('ft-2100-floating-cities', 'Nomadic floating cities roam the oceans', 2100, 'tier_4_cultural', 'future:climate'),
  y('ft-2100-mars-terraform', 'Terraforming of Mars underway', 2100, 'tier_4_cultural', 'future:space'),
  y('ft-2110-capital-punishment', 'Capital punishment ending globally', 2110, 'tier_3_era', 'future:society'),
  y('ft-2120-mind-upload', 'Mind uploading enters mainstream society', 2120, 'tier_4_cultural', 'future:ai'),
  y('ft-2130-antimatter-space', 'Antimatter triggers new era of space exploration', 2130, 'tier_4_cultural', 'future:space'),
  era('ft-2150-2199', 'Eco-technic societies & accelerated space colonisation', 2150, 2199, 'future:era'),

  // —— Far future & beyond ——
  era('ft-23c-solar', 'Solar System transformed by artilect sphere of influence', 2200, 2299, 'future:cosmology'),
  y('ft-2200-artilects', 'Artilects dominate Earth; issues resolved in minutes', 2200, 'tier_1_galactic', 'future:ai'),
  y('ft-2200-virtual-immortality', 'Reverse-engineered brains; digital immortality common', 2200, 'tier_4_cultural', 'future:ai'),
  y('ft-2250-mars-cities', 'Mars home to many cities; Venus terraforming underway', 2250, 'tier_4_cultural', 'future:space'),
  y('ft-2300-alpha-centauri', 'Permanent settlers in neighbouring star systems', 2300, 'tier_1_galactic', 'future:space'),
  era('ft-2300-2999', 'Post-biological humanity spreads through Galaxy', 2300, 2999, 'future:cosmology'),
  era('ft-3000-9999', 'Dead worlds transformed into computational substrates', 3000, 9999, 'future:cosmology'),
  y('ft-10000-plus', 'Universe timeline — ultimate fate explored', 10000, 20000, 'tier_1_galactic', 'future:cosmology'),
  y('ft-1m-plus', 'Beyond one million AD', 1000000, 2000000, 'tier_1_galactic', 'future:cosmology'),
]
