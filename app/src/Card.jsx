import StatsTable from './StatsTable'
import { fmtDraft, fmtHeight, fmtPosition, fmtSeason, fmtWeight } from './format'

function Bio({ player }) {
  const born = [player.birthCity, player.birthStateProvince, player.birthCountry].filter(Boolean).join(', ')
  const items = [
    ['Position', fmtPosition(player.position)],
    [player.position === 'G' ? 'Catches' : 'Shoots', player.shootsCatches === 'L' ? 'Left' : 'Right'],
    ['Height', fmtHeight(player.heightCm, player.heightIn)],
    ['Weight', fmtWeight(player.weightKg, player.weightLb)],
    ['Born', `${player.birthDate ?? '—'} · ${born}`],
    ['Draft', fmtDraft(player.draft)],
  ]
  return (
    <dl className="bio">
      {items.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  )
}

function Back({ player }) {
  const name = `${player.firstName} ${player.lastName}`
  return (
    <div className="back-inner">
      {player.headshot && <img className="headshot" src={player.headshot} alt={name} />}
      <div>
        <p className="kicker">
          {player.sweaterNumber ? `#${player.sweaterNumber} · ` : ''}
          {fmtPosition(player.position)}
        </p>
        <h2 className="name">{name}</h2>
        {(player.inHHOF || player.inTop100AllTime) && (
          <p className="honours">
            {[player.inHHOF && 'Hockey Hall of Fame', player.inTop100AllTime && 'NHL Top 100 All-Time']
              .filter(Boolean)
              .join(' · ')}
          </p>
        )}
        {player.awards.length > 0 && (
          <ul className="awards">
            {player.awards.map((a) => (
              <li key={a.trophy}>
                <span>{a.trophy}</span>
                <span className="mono">{a.seasons.map(fmtSeason).sort().join(', ')}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

export default function Card({ player, revealed }) {
  return (
    <div className="card">
      {revealed ? (
        <div className="face back" key="back">
          <Back player={player} />
        </div>
      ) : (
        <div className="face front" key="front">
          <header className="card-head">
            <span className="mystery">Mystery Player</span>
          </header>
          <Bio player={player} />
          <StatsTable player={player} />
        </div>
      )}
    </div>
  )
}
