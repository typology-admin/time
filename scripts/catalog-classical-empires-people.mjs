/**
 * People of the Roman Empire, Han dynasty, and Ottoman Empire.
 * [slug, entity_type, title, time_start, time_end, lod_tier, category, wikidata_id, facet?]
 */

export const CLASSICAL_EMPIRES_PEOPLE_CATALOG = [
  // ── Roman Republic / Empire (writers, generals, statesmen) ──
  ['cicero', 'person', 'Cicero', -106, -43, 'tier_5_human', 'politics', 'Q1541', 'europe'],
  ['virgil', 'person', 'Virgil', -70, -19, 'tier_5_human', 'culture', 'Q1398', 'classical-rome'],
  ['ovid', 'person', 'Ovid', -43, 17, 'tier_5_human', 'culture', 'Q7198', 'classical-rome'],
  ['seneca-younger', 'person', 'Seneca', -4, 65, 'tier_5_human', 'culture', 'Q2054', 'classical-rome'],
  ['livy', 'person', 'Livy', -59, 17, 'tier_5_human', 'culture', 'Q2039', 'classical-rome'],
  ['tacitus', 'person', 'Tacitus', 56, 120, 'tier_5_human', 'culture', 'Q2161', 'classical-rome'],
  ['pliny-elder', 'person', 'Pliny the Elder', 23, 79, 'tier_5_human', 'culture', 'Q82778', 'classical-rome'],
  ['pompey', 'person', 'Pompey', -106, -48, 'tier_5_human', 'politics', 'Q212966', 'europe'],
  ['mark-antony', 'person', 'Mark Antony', -83, -30, 'tier_5_human', 'politics', 'Q51673', 'europe'],
  ['plutarch', 'person', 'Plutarch', 46, 120, 'tier_5_human', 'culture', 'Q41523', 'classical-rome'],
  ['scipio-africanus', 'person', 'Scipio Africanus', -236, -183, 'tier_5_human', 'politics', 'Q2253', 'europe'],
  ['spartacus', 'person', 'Spartacus', -111, -71, 'tier_5_human', 'politics', 'Q19969250', 'europe'],
  ['horace', 'person', 'Horace', -65, -8, 'tier_5_human', 'culture', 'Q6197', 'classical-rome'],
  ['catullus', 'person', 'Catullus', -84, -54, 'tier_5_human', 'culture', 'Q7192', 'classical-rome'],
  ['juvenal', 'person', 'Juvenal', 55, 127, 'tier_5_human', 'culture', 'Q7235', 'classical-rome'],
  ['galen', 'person', 'Galen', 129, 216, 'tier_5_human', 'science', 'Q8778', 'europe'],
  ['ptolemy', 'person', 'Ptolemy', 100, 170, 'tier_5_human', 'science', 'Q34943', 'africa'],
  ['epictetus', 'person', 'Epictetus', 50, 135, 'tier_5_human', 'culture', 'Q48235', 'classical-rome'],

  // ── Han dynasty (rulers, historians, explorers) ──
  ['liu-bang', 'person', 'Emperor Gaozu of Han', -256, -195, 'tier_5_human', 'office', 'Q7210', 'han-dynasty'],
  ['han-wudi', 'person', 'Emperor Wu of Han', -156, -87, 'tier_5_human', 'office', 'Q7225', 'han-dynasty'],
  ['guangwu', 'person', 'Emperor Guangwu of Han', 5, 57, 'tier_5_human', 'office', 'Q7268', 'han-dynasty'],
  ['wang-mang', 'person', 'Wang Mang', 45, 23, 'tier_5_human', 'office', 'Q7250', 'han-dynasty'],
  ['zhang-qian', 'person', 'Zhang Qian', -164, -113, 'tier_5_human', 'politics', 'Q197276', 'asia'],
  ['sima-qian', 'person', 'Sima Qian', -145, -86, 'tier_5_human', 'culture', 'Q9372', 'classical-han'],
  ['ban-zhao', 'person', 'Ban Zhao', 49, 120, 'tier_5_human', 'culture', 'Q177081', 'classical-han'],
  ['ban-gu', 'person', 'Ban Gu', 32, 92, 'tier_5_human', 'culture', 'Q439681', 'classical-han'],
  ['zhang-heng', 'person', 'Zhang Heng', 78, 139, 'tier_5_human', 'science', 'Q312356', 'asia'],
  ['dong-zhongshu', 'person', 'Dong Zhongshu', -179, -104, 'tier_5_human', 'culture', 'Q715263', 'classical-han'],

  // ── Ottoman Empire (sultans, builders, admirals) ──
  ['osman-i', 'person', 'Osman I', 1258, 1326, 'tier_5_human', 'office', 'Q83100', 'ottoman-sultanate'],
  ['orhan-i', 'person', 'Orhan', 1281, 1362, 'tier_5_human', 'office', 'Q83104', 'ottoman-sultanate'],
  ['murad-i', 'person', 'Murad I', 1326, 1389, 'tier_5_human', 'office', 'Q46409', 'ottoman-sultanate'],
  ['bayezid-i', 'person', 'Bayezid I', 1360, 1403, 'tier_5_human', 'office', 'Q464091', 'ottoman-sultanate'],
  ['mehmed-i', 'person', 'Mehmed I', 1389, 1421, 'tier_5_human', 'office', 'Q464096', 'ottoman-sultanate'],
  ['murad-ii', 'person', 'Murad II', 1404, 1451, 'tier_5_human', 'office', 'Q464065', 'ottoman-sultanate'],
  ['mehmed-ii', 'person', 'Mehmed II', 1432, 1481, 'tier_5_human', 'office', 'Q34503', 'ottoman-sultanate'],
  ['bayezid-ii', 'person', 'Bayezid II', 1447, 1512, 'tier_5_human', 'office', 'Q371441', 'ottoman-sultanate'],
  ['selim-i', 'person', 'Selim I', 1470, 1520, 'tier_5_human', 'office', 'Q494660', 'ottoman-sultanate'],
  ['suleiman', 'person', 'Suleiman the Magnificent', 1494, 1566, 'tier_5_human', 'office', 'Q8474', 'ottoman-sultanate'],
  ['selim-ii', 'person', 'Selim II', 1524, 1574, 'tier_5_human', 'office', 'Q161872', 'ottoman-sultanate'],
  ['hurrem-sultan', 'person', 'Hurrem Sultan', 1502, 1558, 'tier_5_human', 'politics', 'Q232052', 'africa'],
  ['mimar-sinan', 'person', 'Mimar Sinan', 1489, 1588, 'tier_5_human', 'culture', 'Q211735', 'classical-ottoman'],
  ['barbarossa', 'person', 'Hayreddin Barbarossa', 1466, 1546, 'tier_5_human', 'politics', 'Q318664', 'africa'],
  ['mahmud-ii', 'person', 'Mahmud II', 1785, 1839, 'tier_5_human', 'office', 'Q174527', 'ottoman-sultanate'],
  ['abdulhamid-ii', 'person', 'Abdul Hamid II', 1842, 1918, 'tier_5_human', 'office', 'Q176727', 'ottoman-sultanate'],
  ['evliya-celebi', 'person', 'Evliya Çelebi', 1611, 1682, 'tier_5_human', 'culture', 'Q356644', 'classical-ottoman'],
]
