// Familles de ligues : la table vient du pipeline (pipeline/leagues.csv → data/leagues.json).

export const FAMILIES = {
  nhl: 'NHL',
  major: 'Major pro',
  ahl: 'AHL',
  europe: 'European pro',
  chl: 'Canadian major junior',
  ncaa: 'NCAA',
  other: 'Other',
}

// Famille d'un sigle brut ; les sigles ambigus (WHL, WCHL…) dépendent de l'année de début de saison.
export function leagueFamily(table, league, season) {
  const year = Math.floor(season / 10000)
  for (const [start, end, family] of table[league] ?? [])
    if ((start === null || year >= start) && (end === null || year <= end)) return family
  return 'other'
}
