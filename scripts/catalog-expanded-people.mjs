/**
 * High-density people & office-holder rows (merged by build-demo-catalog.mjs).
 * [slug, entity_type, title, time_start, time_end, lod_tier, category, wikidata_id, facet?]
 */

/** US presidents — presidential term (inauguration → last day in office). */
const US_PRESIDENTS = [
  ['us-pres-washington', 'person', 'George Washington (US president)', 1789, 1797, 'tier_5_human', 'office', 'Q23', 'us-president'],
  ['us-pres-adams-j', 'person', 'John Adams (US president)', 1797, 1801, 'tier_5_human', 'office', 'Q11806', 'us-president'],
  ['us-pres-jefferson', 'person', 'Thomas Jefferson (US president)', 1801, 1809, 'tier_5_human', 'office', 'Q11812', 'us-president'],
  ['us-pres-madison', 'person', 'James Madison (US president)', 1809, 1817, 'tier_5_human', 'office', 'Q11805', 'us-president'],
  ['us-pres-monroe', 'person', 'James Monroe (US president)', 1817, 1825, 'tier_5_human', 'office', 'Q11815', 'us-president'],
  ['us-pres-jq-adams', 'person', 'John Quincy Adams (US president)', 1825, 1829, 'tier_5_human', 'office', 'Q11816', 'us-president'],
  ['us-pres-jackson', 'person', 'Andrew Jackson (US president)', 1829, 1837, 'tier_5_human', 'office', 'Q118', 'us-president'],
  ['us-pres-van-buren', 'person', 'Martin Van Buren (US president)', 1837, 1841, 'tier_5_human', 'office', 'Q11820', 'us-president'],
  ['us-pres-harrison-w', 'person', 'William Henry Harrison (US president)', 1841, 1841, 'tier_5_human', 'office', 'Q35687', 'us-president'],
  ['us-pres-tyler', 'person', 'John Tyler (US president)', 1841, 1845, 'tier_5_human', 'office', 'Q4397', 'us-president'],
  ['us-pres-polk', 'person', 'James K. Polk (US president)', 1845, 1849, 'tier_5_human', 'office', 'Q11891', 'us-president'],
  ['us-pres-taylor', 'person', 'Zachary Taylor (US president)', 1849, 1850, 'tier_5_human', 'office', 'Q35691', 'us-president'],
  ['us-pres-fillmore', 'person', 'Millard Fillmore (US president)', 1850, 1853, 'tier_5_human', 'office', 'Q11668', 'us-president'],
  ['us-pres-pierce', 'person', 'Franklin Pierce (US president)', 1853, 1857, 'tier_5_human', 'office', 'Q276030', 'us-president'],
  ['us-pres-buchanan', 'person', 'James Buchanan (US president)', 1857, 1861, 'tier_5_human', 'office', 'Q35686', 'us-president'],
  ['us-pres-lincoln', 'person', 'Abraham Lincoln (US president)', 1861, 1865, 'tier_5_human', 'office', 'Q91', 'us-president'],
  ['us-pres-johnson-a', 'person', 'Andrew Johnson (US president)', 1865, 1869, 'tier_5_human', 'office', 'Q27655', 'us-president'],
  ['us-pres-grant', 'person', 'Ulysses S. Grant (US president)', 1869, 1877, 'tier_5_human', 'office', 'Q34836', 'us-president'],
  ['us-pres-hayes', 'person', 'Rutherford B. Hayes (US president)', 1877, 1881, 'tier_5_human', 'office', 'Q35686b', 'us-president'],
  ['us-pres-garfield', 'person', 'James A. Garfield (US president)', 1881, 1881, 'tier_5_human', 'office', 'Q35688', 'us-president'],
  ['us-pres-arthur', 'person', 'Chester A. Arthur (US president)', 1881, 1885, 'tier_5_human', 'office', 'Q35689', 'us-president'],
  ['us-pres-cleveland-1', 'person', 'Grover Cleveland (US president, 1st)', 1885, 1889, 'tier_5_human', 'office', 'Q35690', 'us-president'],
  ['us-pres-harrison-b', 'person', 'Benjamin Harrison (US president)', 1889, 1893, 'tier_5_human', 'office', 'Q35692', 'us-president'],
  ['us-pres-cleveland-2', 'person', 'Grover Cleveland (US president, 2nd)', 1893, 1897, 'tier_5_human', 'office', 'Q35690b', 'us-president'],
  ['us-pres-mckinley', 'person', 'William McKinley (US president)', 1897, 1901, 'tier_5_human', 'office', 'Q35693', 'us-president'],
  ['us-pres-teddy-roosevelt', 'person', 'Theodore Roosevelt (US president)', 1901, 1909, 'tier_5_human', 'office', 'Q33563', 'us-president'],
  ['us-pres-taft', 'person', 'William Howard Taft (US president)', 1909, 1913, 'tier_5_human', 'office', 'Q35695', 'us-president'],
  ['us-pres-wilson', 'person', 'Woodrow Wilson (US president)', 1913, 1921, 'tier_5_human', 'office', 'Q34266', 'us-president'],
  ['us-pres-harding', 'person', 'Warren G. Harding (US president)', 1921, 1923, 'tier_5_human', 'office', 'Q35696', 'us-president'],
  ['us-pres-coolidge', 'person', 'Calvin Coolidge (US president)', 1923, 1929, 'tier_5_human', 'office', 'Q35697', 'us-president'],
  ['us-pres-hoover', 'person', 'Herbert Hoover (US president)', 1929, 1933, 'tier_5_human', 'office', 'Q35698', 'us-president'],
  ['us-pres-fdr', 'person', 'Franklin D. Roosevelt (US president)', 1933, 1945, 'tier_5_human', 'office', 'Q8007', 'us-president'],
  ['us-pres-truman', 'person', 'Harry S. Truman (US president)', 1945, 1953, 'tier_5_human', 'office', 'Q11613', 'us-president'],
  ['us-pres-eisenhower', 'person', 'Dwight D. Eisenhower (US president)', 1953, 1961, 'tier_5_human', 'office', 'Q9916', 'us-president'],
  ['us-pres-kennedy', 'person', 'John F. Kennedy (US president)', 1961, 1963, 'tier_5_human', 'office', 'Q9696', 'us-president'],
  ['us-pres-lbj', 'person', 'Lyndon B. Johnson (US president)', 1963, 1969, 'tier_5_human', 'office', 'Q18836', 'us-president'],
  ['us-pres-nixon', 'person', 'Richard Nixon (US president)', 1969, 1974, 'tier_5_human', 'office', 'Q9588', 'us-president'],
  ['us-pres-ford', 'person', 'Gerald Ford (US president)', 1974, 1977, 'tier_5_human', 'office', 'Q9582', 'us-president'],
  ['us-pres-carter', 'person', 'Jimmy Carter (US president)', 1977, 1981, 'tier_5_human', 'office', 'Q29524', 'us-president'],
  ['us-pres-reagan', 'person', 'Ronald Reagan (US president)', 1981, 1989, 'tier_5_human', 'office', 'Q9960', 'us-president'],
  ['us-pres-bush-41', 'person', 'George H. W. Bush (US president)', 1989, 1993, 'tier_5_human', 'office', 'Q23505', 'us-president'],
  ['us-pres-clinton', 'person', 'Bill Clinton (US president)', 1993, 2001, 'tier_5_human', 'office', 'Q1124', 'us-president'],
  ['us-pres-bush-43', 'person', 'George W. Bush (US president)', 2001, 2009, 'tier_5_human', 'office', 'Q207', 'us-president'],
  ['us-pres-obama', 'person', 'Barack Obama (US president)', 2009, 2017, 'tier_5_human', 'office', 'Q76', 'us-president'],
  ['us-pres-trump', 'person', 'Donald Trump (US president)', 2017, 2021, 'tier_5_human', 'office', 'Q22686', 'us-president'],
  ['us-pres-biden', 'person', 'Joe Biden (US president)', 2021, 2026, 'tier_5_human', 'office', 'Q6279', 'us-president'],
]

/** German Chancellors — term in office (Bundeskanzler / Reichskanzler where noted). */
const DE_CHANCELLORS = [
  ['de-chancellor-bismarck', 'person', 'Otto von Bismarck (Chancellor)', 1871, 1890, 'tier_5_human', 'office', 'Q8442', 'de-chancellor'],
  ['de-chancellor-adenauer', 'person', 'Konrad Adenauer (Chancellor)', 1949, 1963, 'tier_5_human', 'office', 'Q4127', 'de-chancellor'],
  ['de-chancellor-erhard', 'person', 'Ludwig Erhard (Chancellor)', 1963, 1966, 'tier_5_human', 'office', 'Q156084', 'de-chancellor'],
  ['de-chancellor-kiesinger', 'person', 'Kurt Georg Kiesinger (Chancellor)', 1966, 1969, 'tier_5_human', 'office', 'Q152105', 'de-chancellor'],
  ['de-chancellor-brandt', 'person', 'Willy Brandt (Chancellor)', 1969, 1974, 'tier_5_human', 'office', 'Q4430', 'de-chancellor'],
  ['de-chancellor-schmidt', 'person', 'Helmut Schmidt (Chancellor)', 1974, 1982, 'tier_5_human', 'office', 'Q2545', 'de-chancellor'],
  ['de-chancellor-kohl', 'person', 'Helmut Kohl (Chancellor)', 1982, 1998, 'tier_5_human', 'office', 'Q57447', 'de-chancellor'],
  ['de-chancellor-schroeder', 'person', 'Gerhard Schröder (Chancellor)', 1998, 2005, 'tier_5_human', 'office', 'Q1722442', 'de-chancellor'],
  ['de-chancellor-merkel', 'person', 'Angela Merkel (Chancellor)', 2005, 2021, 'tier_5_human', 'office', 'Q567', 'de-chancellor'],
  ['de-chancellor-scholz', 'person', 'Olaf Scholz (Chancellor)', 2021, 2026, 'tier_5_human', 'office', 'Q61053', 'de-chancellor'],
]

/** UK Prime Ministers (sample of modern era; expand via same pattern). */
const UK_PMS = [
  ['uk-pm-churchill', 'person', 'Winston Churchill (PM)', 1940, 1945, 'tier_5_human', 'office', 'Q8102', 'uk-pm'],
  ['uk-pm-churchill-2', 'person', 'Winston Churchill (PM, 2nd)', 1951, 1955, 'tier_5_human', 'office', 'Q8102b', 'uk-pm'],
  ['uk-pm-thatcher', 'person', 'Margaret Thatcher (PM)', 1979, 1990, 'tier_5_human', 'office', 'Q132524', 'uk-pm'],
  ['uk-pm-blair', 'person', 'Tony Blair (PM)', 1997, 2007, 'tier_5_human', 'office', 'Q9545', 'uk-pm'],
  ['uk-pm-cameron', 'person', 'David Cameron (PM)', 2010, 2016, 'tier_5_human', 'office', 'Q192', 'uk-pm'],
  ['uk-pm-may', 'person', 'Theresa May (PM)', 2016, 2019, 'tier_5_human', 'office', 'Q264766', 'uk-pm'],
  ['uk-pm-johnson', 'person', 'Boris Johnson (PM)', 2019, 2022, 'tier_5_human', 'office', 'Q180589', 'uk-pm'],
  ['uk-pm-sunak', 'person', 'Rishi Sunak (PM)', 2022, 2024, 'tier_5_human', 'office', 'Q19843099', 'uk-pm'],
  ['uk-pm-starmer', 'person', 'Keir Starmer (PM)', 2024, 2026, 'tier_5_human', 'office', 'Q2061397', 'uk-pm'],
]

const TECH_BUSINESS = [
  ['gates', 'person', 'Bill Gates', 1955, 2026, 'tier_5_human', 'economics', 'Q5284', 'americas'],
  ['musk', 'person', 'Elon Musk', 1971, 2026, 'tier_5_human', 'economics', 'Q317521', 'americas'],
  ['jobs', 'person', 'Steve Jobs', 1955, 2011, 'tier_5_human', 'economics', 'Q19837', 'americas'],
  ['bezos', 'person', 'Jeff Bezos', 1964, 2026, 'tier_5_human', 'economics', 'Q312556', 'americas'],
  ['zuckerberg', 'person', 'Mark Zuckerberg', 1984, 2026, 'tier_5_human', 'economics', 'Q36215', 'americas'],
  ['berners-lee', 'person', 'Tim Berners-Lee', 1955, 2026, 'tier_5_human', 'economics', 'Q80', 'europe'],
  ['oppenheimer', 'person', 'J. Robert Oppenheimer', 1904, 1967, 'tier_5_human', 'person', 'Q132537', 'americas'],
  ['wozniak', 'person', 'Steve Wozniak', 1950, 2026, 'tier_5_human', 'economics', 'Q483352', 'americas'],
  ['buffett', 'person', 'Warren Buffett', 1930, 2026, 'tier_5_human', 'economics', 'Q47213', 'americas'],
  ['oprah', 'person', 'Oprah Winfrey', 1954, 2026, 'tier_5_human', 'culture', 'Q55800', 'americas'],
]

const FILM_TV = [
  ['james-dean', 'person', 'James Dean', 1931, 1955, 'tier_5_human', 'culture', 'Q310423', 'film'],
  ['brad-pitt', 'person', 'Brad Pitt', 1963, 2026, 'tier_5_human', 'culture', 'Q35332', 'film'],
  ['marilyn-monroe', 'person', 'Marilyn Monroe', 1926, 1962, 'tier_5_human', 'culture', 'Q4615', 'film'],
  ['meryl-streep', 'person', 'Meryl Streep', 1949, 2026, 'tier_5_human', 'culture', 'Q41594', 'film'],
  ['tom-hanks', 'person', 'Tom Hanks', 1956, 2026, 'tier_5_human', 'culture', 'Q2263', 'film'],
  ['audrey-hepburn', 'person', 'Audrey Hepburn', 1929, 1993, 'tier_5_human', 'culture', 'Q42786', 'film'],
  ['charlie-chaplin', 'person', 'Charlie Chaplin', 1889, 1977, 'tier_5_human', 'culture', 'Q882', 'film'],
  ['hitchcock', 'person', 'Alfred Hitchcock', 1899, 1980, 'tier_5_human', 'culture', 'Q9314', 'film'],
  ['scorsese', 'person', 'Martin Scorsese', 1942, 2026, 'tier_5_human', 'culture', 'Q41148', 'film'],
  ['tarantino', 'person', 'Quentin Tarantino', 1963, 2026, 'tier_5_human', 'culture', 'Q3772', 'film'],
  ['denzel-washington', 'person', 'Denzel Washington', 1954, 2026, 'tier_5_human', 'culture', 'Q42101', 'film'],
  ['leonardo-dicaprio', 'person', 'Leonardo DiCaprio', 1974, 2026, 'tier_5_human', 'culture', 'Q38111', 'film'],
]

const MUSICIANS = [
  ['hendrix', 'person', 'Jimi Hendrix', 1942, 1970, 'tier_5_human', 'culture', 'Q5928', 'music'],
  ['elvis', 'person', 'Elvis Presley', 1935, 1977, 'tier_5_human', 'culture', 'Q303', 'music'],
  ['beatles-lennon', 'person', 'John Lennon', 1940, 1980, 'tier_5_human', 'culture', 'Q1203', 'music'],
  ['beatles-mccartney', 'person', 'Paul McCartney', 1942, 2026, 'tier_5_human', 'culture', 'Q2599', 'music'],
  ['bob-dylan', 'person', 'Bob Dylan', 1941, 2026, 'tier_5_human', 'culture', 'Q392', 'music'],
  ['madonna', 'person', 'Madonna', 1958, 2026, 'tier_5_human', 'culture', 'Q1744', 'music'],
  ['prince', 'person', 'Prince', 1958, 2016, 'tier_5_human', 'culture', 'Q7542', 'music'],
  ['beyonce', 'person', 'Beyoncé', 1981, 2026, 'tier_5_human', 'culture', 'Q36153', 'music'],
  ['taylor-swift', 'person', 'Taylor Swift', 1989, 2026, 'tier_5_human', 'culture', 'Q26876', 'music'],
  ['freddie-mercury', 'person', 'Freddie Mercury', 1946, 1991, 'tier_5_human', 'culture', 'Q15869', 'music'],
  ['david-bowie', 'person', 'David Bowie', 1947, 2016, 'tier_5_human', 'culture', 'Q5383', 'music'],
  ['michael-jackson', 'person', 'Michael Jackson', 1958, 2009, 'tier_5_human', 'culture', 'Q2831', 'music'],
  ['frank-sinatra', 'person', 'Frank Sinatra', 1915, 1998, 'tier_5_human', 'culture', 'Q40912', 'music'],
  ['aretha-franklin', 'person', 'Aretha Franklin', 1942, 2018, 'tier_5_human', 'culture', 'Q1256', 'music'],
]

const CONTEMPORARY_POLITICS = [
  ['putin', 'person', 'Vladimir Putin', 1952, 2026, 'tier_5_human', 'politics', 'Q7747', 'europe'],
  ['xi-jinping', 'person', 'Xi Jinping', 1953, 2026, 'tier_5_human', 'politics', 'Q15031', 'asia'],
  ['zelenskyy', 'person', 'Volodymyr Zelenskyy', 1978, 2026, 'tier_5_human', 'politics', 'Q3874799', 'europe'],
  ['macron', 'person', 'Emmanuel Macron', 1977, 2026, 'tier_5_human', 'politics', 'Q3052772', 'europe'],
  ['trudeau', 'person', 'Justin Trudeau', 1971, 2026, 'tier_5_human', 'politics', 'Q309', 'americas'],
  ['modi', 'person', 'Narendra Modi', 1950, 2026, 'tier_5_human', 'politics', 'Q1058', 'asia'],
]

export const EXPANDED_PEOPLE_CATALOG = [
  ...US_PRESIDENTS,
  ...DE_CHANCELLORS,
  ...UK_PMS,
  ...TECH_BUSINESS,
  ...FILM_TV,
  ...MUSICIANS,
  ...CONTEMPORARY_POLITICS,
]
