import { useAssets } from './assets'
import { fmtNum, fmtSeason, nhlTotals, seasonRows } from './format'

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

// Trophées par ligne : sur la dernière ligne LNH de la saison où ils ont été gagnés.
function trophiesByRow(rows, awards) {
  const lastNhl = new Map()
  rows.forEach((r, i) => r.league === 'NHL' && lastNhl.set(r.season, i))
  const byRow = new Map()
  for (const a of awards)
    for (const season of a.seasons) {
      const i = lastNhl.get(season)
      if (i !== undefined) byRow.set(i, [...(byRow.get(i) ?? []), a.trophy])
    }
  return byRow
}

export default function StatsTable({ player, revealed }) {
  const { logos, trophies } = useAssets()
  const goalie = player.position === 'G'
  const regCols = goalie ? GOALIE : [...SKATER, ...SKATER_EXTRA]
  const poCols = goalie ? GOALIE : SKATER
  const rows = seasonRows(player.seasons)
  const sumKeys = goalie ? ['gamesPlayed', 'wins', 'losses', 'shutouts'] : ['gamesPlayed', 'goals', 'assists', 'points', 'pim', 'plusMinus']
  const totals = nhlTotals(rows, sumKeys)
  const rowTrophies = revealed ? trophiesByRow(rows, player.awards) : new Map()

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
          {rows.map((r, i) => (
            <tr key={i} className={r.league === 'NHL' ? 'nhl' : 'other'}>
              <td className="left">{fmtSeason(r.season)}</td>
              <td className="left team">
                <span className="team-cell">
                  {r.league === 'NHL' && logos[r.season]?.[r.team] ? (
                    <img className="logo" src={logos[r.season][r.team]} alt="" loading="lazy" />
                  ) : (
                    <span className="logo" />
                  )}
                  {r.team}
                  {rowTrophies.get(i)?.map((t) => (
                    <img key={t} className="trophy-icon" src={trophies[t]} alt={t} title={t} loading="lazy" />
                  ))}
                </span>
              </td>
              <td className="left">{r.league}</td>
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
    </div>
  )
}
