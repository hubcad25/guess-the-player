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

export function nhlTotals(rows, keys) {
  const sum = (type) => {
    const nhl = rows.filter((r) => r.league === 'NHL' && r[type])
    if (!nhl.length) return null
    return Object.fromEntries(keys.map((k) => [k, nhl.reduce((a, r) => a + (r[type][k] ?? 0), 0)]))
  }
  return { regular: sum('regular'), playoffs: sum('playoffs') }
}
