import { useState } from 'react'
import { useAssets } from './assets'
import { FAMILIES, leagueFamily } from './leagues'
import Trophy from './Trophy'
import { displayRows, fmtNum, fmtSeason, nhlTotals, seasonRows } from './format'

const SKATER = [
  ['gamesPlayed', 'GP'],
  ['goals', 'G'],
  ['assists', 'A'],
  ['points', 'PTS'],
  ['pim', 'PIM'],
]
const SKATER_EXTRA = [['plusMinus', '+/-']]

const GOALIE = [
  ['gamesPlayed', 'GP'],
  ['wins', 'W'],
  ['losses', 'L'],
  ['goalsAgainstAvg', 'GAA', 2],
  ['savePctg', 'SV%', 3],
  ['shutouts', 'SO'],
]

function Cells({ stats, cols }) {
  return cols.map(([k, , digits]) => (
    <td key={k} className="num">
      {stats ? fmtNum(stats[k], digits) : ''}
    </td>
  ))
}

// Trophées par ligne : sur la dernière ligne LNH (ou le total LNH) de la saison où ils ont été gagnés.
function trophiesByRow(lines, awards) {
  const lastNhl = new Map()
  lines.forEach((l, i) => l.row.league === 'NHL' && lastNhl.set(l.row.season, i))
  const byRow = new Map()
  for (const a of awards)
    for (const season of a.seasons) {
      const i = lastNhl.get(season)
      if (i !== undefined) byRow.set(i, [...(byRow.get(i) ?? []), a.trophy])
    }
  return byRow
}

// Âge au 15 septembre de la saison : sous 16 ans, c'est du hockey mineur (bantam, peewee, midget…).
const YOUTH_AGE = 16
const ageAt = (birthDate, season) => {
  if (!birthDate) return null
  const start = new Date(`${Math.floor(season / 10000)}-09-15`)
  return (start - new Date(birthDate)) / (365.25 * 24 * 3600 * 1000)
}

export default function StatsTable({ player }) {
  const [showYouth, setShowYouth] = useState(false)
  const { logos, leagues } = useAssets()
  const family = (r) => leagueFamily(leagues, r.league, r.season)
  const goalie = player.position === 'G'
  const regCols = goalie ? GOALIE : [...SKATER, ...SKATER_EXTRA]
  const poCols = goalie ? GOALIE : SKATER
  const allRows = seasonRows(player.seasons)
  const isYouth = (r) => r.league !== 'NHL' && ageAt(player.birthDate, r.season) < YOUTH_AGE
  const youthCount = new Set(allRows.filter(isYouth).map((r) => r.season)).size
  const rows = showYouth ? allRows : allRows.filter((r) => !isYouth(r))
  const sumKeys = goalie ? ['gamesPlayed', 'wins', 'losses', 'shutouts'] : ['gamesPlayed', 'goals', 'assists', 'points', 'pim', 'plusMinus']
  const totals = nhlTotals(rows, sumKeys)
  const lines = displayRows(rows, sumKeys)
  const rowTrophies = trophiesByRow(lines, player.awards)

  return (
    <div className="table-wrap">
      <table className="stats">
        <thead>
          <tr className="group">
            <th colSpan={3}></th>
            <th colSpan={regCols.length}>Regular Season</th>
            <th colSpan={poCols.length} className="po-start">Playoffs</th>
          </tr>
          <tr>
            <th className="left">Season</th>
            <th className="left">Team</th>
            <th className="left">League</th>
            {regCols.map(([k, label]) => (
              <th key={k}>{label}</th>
            ))}
            {poCols.map(([k, label], i) => (
              <th key={k} className={i === 0 ? 'po-start' : ''}>{label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {lines.map(({ kind, row: r, first, multi, span }, i) => (
            <tr
              key={i}
              className={[r.league === 'NHL' ? 'nhl' : 'other', kind === 'total' && 'subtotal', kind === 'cup' && 'cup']
                .filter(Boolean)
                .join(' ')}
            >
              {!multi ? (
                <td className="left">{kind === 'row' ? fmtSeason(r.season) : ''}</td>
              ) : (
                first && (
                  <td className="left season-merged" rowSpan={span}>
                    {fmtSeason(r.season)}
                  </td>
                )
              )}
              <td className="left team">
                <span className="team-cell">
                  {kind === 'row' && r.league === 'NHL' && logos[r.season]?.[r.team] ? (
                    <img className="logo" src={`/data/logos/${logos[r.season][r.team]}.svg`} alt="" loading="lazy" />
                  ) : (
                    <span className="logo" />
                  )}
                  <span className="team-name" title={r.team}>
                    {r.team}
                  </span>
                  {rowTrophies.get(i)?.map((t) => (
                    <Trophy key={t} name={t} label={`${t} · ${fmtSeason(r.season)}`} className="trophy-icon" />
                  ))}
                </span>
              </td>
              <td className="left">
                {kind === 'row' && (
                  <span className={`league lg-${family(r)}`} title={FAMILIES[family(r)]}>
                    {r.league}
                  </span>
                )}
              </td>
              <Cells stats={r.regular} cols={regCols} />
              {poCols.map(([k, , digits], j) => (
                <td key={k} className={`num${j === 0 ? ' po-start' : ''}`}>
                  {r.playoffs ? fmtNum(r.playoffs[k], digits) : ''}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        {totals.regular && (
          <tfoot>
            <tr>
              <td className="left" colSpan={3}>NHL Totals</td>
              {regCols.map(([k]) => (
                <td key={k} className="num">{totals.regular[k] ?? ''}</td>
              ))}
              {poCols.map(([k], j) => (
                <td key={k} className={`num${j === 0 ? ' po-start' : ''}`}>
                  {totals.playoffs?.[k] ?? ''}
                </td>
              ))}
            </tr>
          </tfoot>
        )}
      </table>
      {youthCount > 0 && (
        <button type="button" className="link youth-toggle" onClick={() => setShowYouth((v) => !v)}>
          {showYouth ? 'Hide youth hockey' : `Show youth hockey (${youthCount} ${youthCount > 1 ? 'seasons' : 'season'})`}
        </button>
      )}
    </div>
  )
}
