/**
 * Human lifespan: award laureates (new rows), designers, athletes.
 * Existing catalog people get metadata.award via AWARD_BY_SLUG in build-demo-catalog.mjs.
 */

const NOBEL_LAUREATES = [
  ['ernest-hemingway', 'person', 'Ernest Hemingway', 1899, 1961, 'tier_5_human', 'awards', 'Q23434', 'nobel'],
  ['mother-teresa', 'person', 'Mother Teresa', 1910, 1997, 'tier_5_human', 'awards', 'Q30547', 'nobel'],
  ['malala-yousafzai', 'person', 'Malala Yousafzai', 1997, 2026, 'tier_5_human', 'awards', 'Q32732', 'nobel'],
  ['toni-morrison', 'person', 'Toni Morrison', 1931, 2019, 'tier_5_human', 'awards', 'Q72334', 'nobel'],
  ['gabriel-garcia-marquez', 'person', 'Gabriel García Márquez', 1927, 2014, 'tier_5_human', 'awards', 'Q5878', 'nobel'],
  ['isaac-bashevis-singer', 'person', 'Isaac Bashevis Singer', 1902, 1991, 'tier_5_human', 'awards', 'Q44403', 'nobel'],
  ['james-watson', 'person', 'James Watson', 1928, 2026, 'tier_5_human', 'awards', 'Q83333', 'nobel'],
  ['francis-crick', 'person', 'Francis Crick', 1916, 2004, 'tier_5_human', 'awards', 'Q123280', 'nobel'],
  ['linus-pauling', 'person', 'Linus Pauling', 1901, 1994, 'tier_5_human', 'awards', 'Q43203', 'nobel'],
  ['richard-feynman', 'person', 'Richard Feynman', 1918, 1988, 'tier_5_human', 'awards', 'Q39246', 'nobel'],
  ['abdus-salam', 'person', 'Abdus Salam', 1926, 1996, 'tier_5_human', 'awards', 'Q181634', 'nobel'],
  ['wangari-maathai', 'person', 'Wangari Maathai', 1940, 2011, 'tier_5_human', 'awards', 'Q122434', 'nobel'],
  ['liu-xiaobo', 'person', 'Liu Xiaobo', 1955, 2017, 'tier_5_human', 'awards', 'Q32389', 'nobel'],
  ['doris-lessing', 'person', 'Doris Lessing', 1919, 2013, 'tier_5_human', 'awards', 'Q379850', 'nobel'],
  ['demis-hassabis', 'person', 'Demis Hassabis', 1976, 2026, 'tier_5_human', 'awards', 'Q3022141', 'nobel'],
  ['john-jumper', 'person', 'John Jumper', 1985, 2026, 'tier_5_human', 'awards', 'Q89620738', 'nobel'],
  ['david-baker-biochem', 'person', 'David Baker (biochemist)', 1962, 2026, 'tier_5_human', 'awards', 'Q946117', 'nobel'],
]

const PULITZER_AND_LITERATURE = [
  ['harper-lee', 'person', 'Harper Lee', 1926, 2016, 'tier_5_human', 'awards', 'Q182870', 'pulitzer'],
  ['john-updike', 'person', 'John Updike', 1932, 2009, 'tier_5_human', 'awards', 'Q105756', 'pulitzer'],
  ['maya-angelou', 'person', 'Maya Angelou', 1928, 2014, 'tier_5_human', 'awards', 'Q19526', 'pulitzer'],
  ['margaret-atwood', 'person', 'Margaret Atwood', 1939, 2026, 'tier_5_human', 'awards', 'Q131333', 'pulitzer'],
  ['colson-whitehead', 'person', 'Colson Whitehead', 1969, 2026, 'tier_5_human', 'awards', 'Q5147993', 'pulitzer'],
  ['richard-powers', 'person', 'Richard Powers', 1957, 2026, 'tier_5_human', 'awards', 'Q720026', 'pulitzer'],
  ['david-mccullough', 'person', 'David McCullough', 1933, 2022, 'tier_5_human', 'awards', 'Q1173551', 'pulitzer'],
]

const DESIGNERS = [
  ['dieter-rams', 'person', 'Dieter Rams', 1932, 2026, 'tier_5_human', 'culture', 'Q61046', 'design'],
  ['jonathan-ive', 'person', 'Jony Ive', 1967, 2026, 'tier_5_human', 'culture', 'Q335927', 'design'],
  ['charles-eames', 'person', 'Charles Eames', 1907, 1978, 'tier_5_human', 'culture', 'Q457881', 'design'],
  ['ray-eames', 'person', 'Ray Eames', 1912, 1988, 'tier_5_human', 'culture', 'Q463919', 'design'],
  ['paul-rand', 'person', 'Paul Rand', 1914, 1996, 'tier_5_human', 'culture', 'Q434682', 'design'],
  ['massimo-vignelli', 'person', 'Massimo Vignelli', 1931, 2014, 'tier_5_human', 'culture', 'Q678410', 'design'],
  ['zaha-hadid', 'person', 'Zaha Hadid', 1950, 2016, 'tier_5_human', 'culture', 'Q172144', 'design'],
  ['le-corbusier', 'person', 'Le Corbusier', 1887, 1965, 'tier_5_human', 'culture', 'Q4724', 'design'],
  ['coco-chanel', 'person', 'Coco Chanel', 1883, 1971, 'tier_5_human', 'culture', 'Q45661', 'design'],
  ['virgil-abloh', 'person', 'Virgil Abloh', 1980, 2021, 'tier_5_human', 'culture', 'Q16223599', 'design'],
  ['karl-lagerfeld', 'person', 'Karl Lagerfeld', 1933, 2019, 'tier_5_human', 'culture', 'Q76716', 'design'],
]

const SPORTS = [
  ['pele', 'person', 'Pelé', 1940, 2022, 'tier_5_human', 'sports', 'Q12897', 'football'],
  ['diego-maradona', 'person', 'Diego Maradona', 1960, 2020, 'tier_5_human', 'sports', 'Q3735', 'football'],
  ['lionel-messi', 'person', 'Lionel Messi', 1987, 2026, 'tier_5_human', 'sports', 'Q615', 'football'],
  ['cristiano-ronaldo', 'person', 'Cristiano Ronaldo', 1985, 2026, 'tier_5_human', 'sports', 'Q11571', 'football'],
  ['megan-rapinoe', 'person', 'Megan Rapinoe', 1985, 2026, 'tier_5_human', 'sports', 'Q230502', 'football'],
  ['michael-jordan', 'person', 'Michael Jordan', 1963, 2026, 'tier_5_human', 'sports', 'Q41421', 'basketball'],
  ['lebron-james', 'person', 'LeBron James', 1984, 2026, 'tier_5_human', 'sports', 'Q36159', 'basketball'],
  ['muhammad-ali', 'person', 'Muhammad Ali', 1942, 2016, 'tier_5_human', 'sports', 'Q36107', 'boxing'],
  ['mike-tyson', 'person', 'Mike Tyson', 1966, 2026, 'tier_5_human', 'sports', 'Q9501', 'boxing'],
  ['bobby-fischer', 'person', 'Bobby Fischer', 1943, 2008, 'tier_5_human', 'sports', 'Q44220', 'chess'],
  ['garry-kasparov', 'person', 'Garry Kasparov', 1963, 2026, 'tier_5_human', 'sports', 'Q28614', 'chess'],
  ['magnus-carlsen', 'person', 'Magnus Carlsen', 1990, 2026, 'tier_5_human', 'sports', 'Q313466', 'chess'],
  ['serena-williams', 'person', 'Serena Williams', 1981, 2026, 'tier_5_human', 'sports', 'Q11459', 'tennis'],
  ['roger-federer', 'person', 'Roger Federer', 1981, 2026, 'tier_5_human', 'sports', 'Q1426', 'tennis'],
  ['usain-bolt', 'person', 'Usain Bolt', 1986, 2026, 'tier_5_human', 'sports', 'Q1189', 'tennis'],
  ['simone-biles', 'person', 'Simone Biles', 1997, 2026, 'tier_5_human', 'sports', 'Q18002770', 'tennis'],
]

export const PEOPLE_AWARDS_SPORTS_CATALOG = [
  ...NOBEL_LAUREATES,
  ...PULITZER_AND_LITERATURE,
  ...DESIGNERS,
  ...SPORTS,
]
