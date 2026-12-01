export const fmtSeason = (s) => {
  const y = String(s)
  return `${y.slice(0, 4)}-${y.slice(6, 8)}`
}

export const fmtDate = (d) => (d ? d : '—')

export const fmtHeight = (cm, inches) =>
  cm ? `${Math.floor(inches / 12)}'${inches % 12}" · ${cm} cm` : '—'

export const fmtWeight = (kg, lb) => (kg ? `${lb} lb · ${kg} kg` : '—')

const ORD = (n) => (n === 1 ? '1re' : `${n}e`)

export const fmtDraft = (d) =>
  d ? `${d.year} · ${d.teamAbbrev} · ${ORD(d.round)} ronde, ${d.overallPick}e au total` : 'Jamais repêché'

export const fmtNum = (v, digits) => {
  if (v === undefined || v === null) return ''
  if (digits) return v.toFixed(digits).replace(/^0\./, '.')
  return v
}

const POSITIONS = { C: 'Centre', L: 'Ailier gauche', R: 'Ailier droit', D: 'Défenseur', G: 'Gardien' }
export const fmtPosition = (p) => POSITIONS[p] ?? p

// Fusionne saison régulière et séries sur une même ligne (saison + ligue + équipe).
export function seasonRows(seasons) {
  const rows = []
  const byKey = new Map()
  for (const s of seasons) {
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
