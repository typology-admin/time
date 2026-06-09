/**
 * Figures and eras linked to major anchors (branch expansion / relations).
 * [slug, entity_type, title, time_start, time_end, lod_tier, category, wikidata_id, facet?]
 */

export const RELATIONS_CONTEXT_CATALOG = [
  // Jesus (trad.) — twelve apostles (+ Paul), family, Roman rulers
  ['peter-apostle', 'person', 'Peter (apostle)', -1, 64, 'tier_5_human', 'person', 'Q33923'],
  ['andrew-apostle', 'person', 'Andrew the Apostle', -5, 60, 'tier_5_human', 'person', 'Q43399'],
  ['james-zebedee', 'person', 'James (son of Zebedee)', -5, 44, 'tier_5_human', 'person', 'Q43999'],
  ['john-apostle', 'person', 'John the Apostle', 6, 100, 'tier_5_human', 'person', 'Q44015'],
  ['philip-apostle', 'person', 'Philip the Apostle', -5, 80, 'tier_5_human', 'person', 'Q43675'],
  ['bartholomew-apostle', 'person', 'Bartholomew the Apostle', -5, 70, 'tier_5_human', 'person', 'Q43982'],
  ['matthew-apostle', 'person', 'Matthew the Apostle', -5, 90, 'tier_5_human', 'person', 'Q43600'],
  ['thomas-apostle', 'person', 'Thomas the Apostle', -5, 72, 'tier_5_human', 'person', 'Q43669'],
  ['james-alphaeus', 'person', 'James (son of Alphaeus)', -5, 62, 'tier_5_human', 'person', 'Q44020'],
  ['thaddaeus-apostle', 'person', 'Thaddaeus the Apostle', -5, 65, 'tier_5_human', 'person', 'Q43945'],
  ['simon-zealot', 'person', 'Simon the Zealot', -5, 65, 'tier_5_human', 'person', 'Q12871'],
  ['judas-iscariot', 'person', 'Judas Iscariot', -5, 33, 'tier_5_human', 'person', 'Q81018'],
  ['paul-apostle', 'person', 'Paul the Apostle', 5, 64, 'tier_5_human', 'person', 'Q9200'],
  ['mary-mother', 'person', 'Mary (mother of Jesus)', -20, 40, 'tier_5_human', 'person', 'Q345'],
  ['joseph-father', 'person', 'Joseph (father of Jesus)', -50, 20, 'tier_5_human', 'person', 'Q128812'],
  ['john-baptist', 'person', 'John the Baptist', -6, 28, 'tier_5_human', 'person', 'Q40662'],
  ['tiberius', 'person', 'Tiberius', -42, 37, 'tier_5_human', 'politics', 'Q1407'],
  ['pontius-pilate', 'person', 'Pontius Pilate', -12, 39, 'tier_5_human', 'politics', 'Q16163'],
  ['herod-great', 'person', 'Herod the Great', -72, -4, 'tier_5_human', 'politics', 'Q37142'],
  // Muhammad — Rashidun era context
  ['abu-bakr', 'person', 'Abu Bakr', 573, 634, 'tier_5_human', 'person', 'Q571'],
  ['umar', 'person', 'Umar ibn al-Khattab', 584, 644, 'tier_5_human', 'person', 'Q8443'],
  ['byzantine-early', 'era', 'Early Byzantine Empire', 330, 610, 'tier_3_era', 'history', 'Q12544', 'medieval'],
]
