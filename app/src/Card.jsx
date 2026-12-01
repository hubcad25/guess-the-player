import StatsTable from './StatsTable'
import Trophy from './Trophy'
import { fmtDraft, fmtHeight, fmtPosition, fmtSeason, fmtWeight } from './format'

// Champs de la bio qu'on peut masquer (clé courte utilisée dans le lien de challenge).
export const FIELDS = [
  ['pos', 'Position'],
  ['shoots', 'Shoots'],
  ['height', 'Height'],
  ['weight', 'Weight'],
  ['born', 'Born'],
  ['draft', 'Draft'],
]

export function bioValues(player) {
  const born = [player.birthCity, player.birthStateProvince, player.birthCountry].filter(Boolean).join(', ')
  return {
    pos: fmtPosition(player.position),
    shoots: player.shootsCatches === 'L' ? 'Left' : 'Right',
    height: fmtHeight(player.heightCm, player.heightIn),
    weight: fmtWeight(player.weightKg, player.weightLb),
    born: `${player.birthDate ?? '—'} · ${born}`,
    draft: fmtDraft(player.draft),
  }
}

function Bio({ player, hidden, revealed, onUnlock }) {
  const values = bioValues(player)
  return (
    <dl className="bio">
      {FIELDS.map(([key, label]) => (
        <div key={key}>
          <dt>{key === 'shoots' && player.position === 'G' ? 'Catches' : label}</dt>
          <dd>
            {hidden.has(key) && !revealed ? (
              <button type="button" className="unlock" onClick={() => onUnlock(key)}>
                Unlock
              </button>
            ) : (
              values[key]
            )}
          </dd>
        </div>
      ))}
    </dl>
  )
}

function Identity({ player }) {
  const name = `${player.firstName} ${player.lastName}`
  const honours = [player.inHHOF && 'Hockey Hall of Fame', player.inTop100AllTime && 'NHL Top 100 All-Time'].filter(Boolean)
  return (
    <header className="identity">
      {player.headshot && <img className="headshot" src={player.headshot} alt={name} />}
      <div className="identity-text">
        <p className="kicker">
          {player.sweaterNumber ? `#${player.sweaterNumber} · ` : ''}
          {fmtPosition(player.position)}
          {honours.length > 0 && ` · ${honours.join(' · ')}`}
        </p>
        <h2 className="name">{name}</h2>
        {player.awards.length > 0 && (
          <ul className="awards">
            {player.awards.map((a) => (
              <li key={a.trophy}>
                <Trophy
                  name={a.trophy}
                  label={`${a.trophy} · ${a.seasons.map(fmtSeason).sort().join(', ')}`}
                  className="trophy-img"
                />
                <span>{a.trophy}</span>
                {a.seasons.length > 1 && <span className="count">×{a.seasons.length}</span>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </header>
  )
}

export default function Card({ player, revealed, hidden, onUnlock }) {
  return (
    <div className="card">
      <div className="face" key={revealed ? 'revealed' : 'mystery'}>
        {revealed ? (
          <Identity player={player} />
        ) : (
          <header className="card-head">
            <span className="mystery">Mystery Player</span>
          </header>
        )}
        <Bio player={player} hidden={hidden} revealed={revealed} onUnlock={onUnlock} />
        <StatsTable player={player} />
      </div>
    </div>
  )
}
