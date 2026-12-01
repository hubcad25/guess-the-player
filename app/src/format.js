export const fmtSeason = (s) => {
  const y = String(s)
  return `${y.slice(0, 4)}-${y.slice(6, 8)}`
}

export const fmtHeight = (cm, inches) =>
  cm ? `${Math.floor(inches / 12)}'${inches % 12}" · ${cm} cm` : '—'

export const fmtWeight = (kg, lb) => (kg ? `${lb} lb · ${kg} kg` : '—')

const ordinal = (n) => {
  const s = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return n + (s[(v - 20) % 10] || s[v] || s[0])
}

export const fmtDraft = (d) =>
  d ? `${d.year} · ${d.teamAbbrev} · ${ordinal(d.round)} round, ${ordinal(d.overallPick)} overall` : 'Undrafted'

export const fmtNum = (v, digits) => {
  if (v === undefined || v === null) return ''
  if (digits) return v.toFixed(digits).replace(/^0\./, '.')
  return v
}

const POSITIONS = { C: 'Center', L: 'Left Wing', R: 'Right Wing', D: 'Defense', G: 'Goalie' }
export const fmtPosition = (p) => POSITIONS[p] ?? p

// Tournois internationaux : retirés de l'affichage (ils révèlent le pays).
const INTERNATIONAL = new Set([
  '4 Nations', 'Can-Cup', 'EHT', 'EJC-A', 'Hlinka Gretzky Cup', 'International', 'Ivan Hlinka Memorial',
  'Nat-Tm', 'OG', 'OGQ', 'Oly-Q', 'Olympics', 'U-17', 'U-18', 'W-Cup', 'WC', 'WC-A', 'WC-B', 'WC-Q',
  'WCup', 'WEC-A', 'WEC-B', 'WHC-17', 'WJ18-A', 'WJ18-B', 'WJC-18', 'WJC-20', 'WJC-A', 'WJC-B',
])

// Fusionne saison régulière et séries sur une même ligne (saison + ligue + équipe).
export function seasonRows(seasons) {
  const rows = []
  const byKey = new Map()
  for (const s of seasons) {
    if (INTERNATIONAL.has(s.league)) continue
    const key = `${s.season}|${s.league}|${s.team}`
    let row = byKey.get(key)
    if (!row) {
      row = { season: s.season, league: s.league, team: s.team, regular: null, playoffs: null }
      byKey.set(key, row)
      rows.push(row)
    }
    row[s.gameType] = s
  }
  return rows
}

const minutes = (toi) => {
  const [m, s] = String(toi ?? '').split(':').map(Number)
  return m + (s || 0) / 60
}

// Somme des stats ; pour les gardiens, moyenne et % d'arrêts recalculés si les données brutes existent.
const sumStats = (list, keys) => {
  if (!list.length) return null
  const total = Object.fromEntries(keys.map((k) => [k, list.reduce((a, s) => a + (s[k] ?? 0), 0)]))
  if (list.every((s) => s.goalsAgainst !== undefined && s.shotsAgainst && s.timeOnIce)) {
    const ga = list.reduce((a, s) => a + s.goalsAgainst, 0)
    const sa = list.reduce((a, s) => a + s.shotsAgainst, 0)
    const min = list.reduce((a, s) => a + minutes(s.timeOnIce), 0)
    total.goalsAgainstAvg = min ? (ga * 60) / min : undefined
    total.savePctg = 1 - ga / sa
  }
  return total
}

// Lignes affichées : les équipes d'une même saison et d'une même ligue sont regroupées,
// suivies d'une ligne de total quand il y en a plusieurs (joueur échangé en cours de saison).
export function displayRows(rows, keys) {
  const out = []
  let i = 0
  while (i < rows.length) {
    const season = rows[i].season
    const same = []
    while (i < rows.length && rows[i].season === season) same.push(rows[i++])
    const leagues = [...new Set(same.map((r) => r.league))]
    for (const league of leagues) {
      const group = same.filter((r) => r.league === league)
      group.forEach((row, j) => out.push({ kind: 'row', row, first: j === 0, multi: group.length > 1, span: group.length + 1 }))
      if (group.length > 1)
        out.push({
          kind: 'total',
          row: {
            season,
            league,
            team: `Total · ${group.length} teams`,
            regular: sumStats(group.map((r) => r.regular).filter(Boolean), keys),
            playoffs: sumStats(group.map((r) => r.playoffs).filter(Boolean), keys),
          },
        })
    }
  }
  return out
}

export function nhlTotals(rows, keys) {
  const sum = (type) => {
    const nhl = rows.filter((r) => r.league === 'NHL' && r[type])
    if (!nhl.length) return null
    return Object.fromEntries(keys.map((k) => [k, nhl.reduce((a, r) => a + (r[type][k] ?? 0), 0)]))
  }
  return { regular: sum('regular'), playoffs: sum('playoffs') }
}
