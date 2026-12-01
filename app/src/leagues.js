// Familles de ligues, pour donner une couleur à chaque niveau de jeu.
// Première version par règles ; la table de normalisation complète viendra après le scrape (voir SPEC).

export const FAMILIES = {
  nhl: 'NHL',
  major: 'Major pro',
  minor: 'Minor pro',
  junior: 'Major junior',
  college: 'College',
  europe: 'Europe',
  other: 'Junior / amateur',
}

const SETS = {
  major: ['WHA', 'NHA', 'PCHA'],
  minor: [
    'AHL', 'IHL', 'ECHL', 'CHL', 'IAHL', 'CPHL', 'EPHL', 'UHL', 'EHL', 'EAHL', 'PCHL', 'Can-Am', 'Can-Pro', 'SPHL',
    'LNAH', 'ColHL', 'NAPro', 'AHA',
  ],
  junior: ['OHL', 'QMJHL', 'OHA-Jr.', 'OMJHL', 'WCJHL', 'M-Cup', 'Memorial Cup', 'QJHL'],
  college: ['NCAA', 'WCHA', 'CCHA', 'ECAC', 'H-East', 'Hockey East', 'CIS', 'USports', 'Big Ten', 'NCHC', 'CHA', 'Atlantic'],
  europe: [
    'KHL', 'Rus-KHL', 'Russia', 'Russia-2', 'Russia-3', 'USSR', 'USSR-2', 'Soviet', 'VHL', 'SHL', 'Sweden', 'Sweden-2',
    'Allsvenskan', 'HockeyAllsvenskan', 'Liiga', 'Finland', 'Finland-2', 'Mestis', 'DEL', 'Germany', 'Germany2',
    'German-2', 'W.German', 'Swiss', 'Swiss-2', 'NL', 'NLA', 'NLB', 'Czech', 'Czechia', 'CzRep', 'CzRep-2', 'Czech-2',
    'Czechia2', 'Slovakia', 'Austria', 'EBEL', 'ICEHL', 'Alpenliga', 'Italy', 'France', 'Norway', 'Denmark', 'Britain',
    'EIHL', 'Champions HL', 'EuroHL', 'Spengler Cup', 'Latvia', 'Belarus', 'Kazakhstan', 'Slovenia', 'Poland',
  ],
}
const BY_LEAGUE = new Map(Object.entries(SETS).flatMap(([family, list]) => list.map((l) => [l, family])))

export function leagueFamily(league, season) {
  if (league === 'NHL') return 'nhl'
  const year = Math.floor(season / 10000)
  // Même sigle, ligues différentes selon l'époque
  if (league === 'WHL') return year < 1967 ? 'minor' : 'junior'
  if (league === 'WCHL') return year < 1927 ? 'major' : year >= 1993 ? 'minor' : 'junior'
  if (league === 'NAHL') return year < 1980 ? 'minor' : 'other'
  if (league === 'AHA' && year >= 2024) return 'college'
  return BY_LEAGUE.get(league) ?? 'other'
}
