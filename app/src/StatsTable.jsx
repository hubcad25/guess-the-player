import { fmtNum, fmtSeason, nhlTotals, seasonRows } from './format'

const SKATER = [
  ['gamesPlayed', 'PJ'],
  ['goals', 'B'],
  ['assists', 'A'],
  ['points', 'PTS'],
  ['pim', 'PUN'],
]
const SKATER_EXTRA = [['plusMinus', '+/-']]

const GOALIE = [
  ['gamesPlayed', 'PJ'],
  ['wins', 'V'],
  ['losses', 'D'],
  ['goalsAgainstAvg', 'MOY', 2],
  ['savePctg', '%ARR', 3],
  ['shutouts', 'BL'],
]

function Cells({ stats, cols }) {
  return cols.map(([k, , digits]) => (
    <td key={k} className="num">
      {stats ? fmtNum(stats[k], digits) : ''}
    </td>
  ))
}

export default function StatsTable({ player }) {
  const goalie = player.position === 'G'
  const regCols = goalie ? GOALIE : [...SKATER, ...SKATER_EXTRA]
  const poCols = goalie ? GOALIE : SKATER
  const rows = seasonRows(player.seasons)
  const sumKeys = goalie ? ['gamesPlayed', 'wins', 'losses', 'shutouts'] : ['gamesPlayed', 'goals', 'assists', 'points', 'pim', 'plusMinus']
  const totals = nhlTotals(rows, sumKeys)

  return (
    <div className="table-wrap">
      <table className="stats">
        <thead>
          <tr className="group">
            <th colSpan={3}></th>
            <th colSpan={regCols.length}>Saison régulière</th>
            <th colSpan={poCols.length} className="po-start">Séries</th>
          </tr>
          <tr>
            <th className="left">Saison</th>
            <th className="left">Équipe</th>
            <th className="left">Ligue</th>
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
              <td className="left team">{r.team}</td>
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
              <td className="left" colSpan={3}>Totaux LNH</td>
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
