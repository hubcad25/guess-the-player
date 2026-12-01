import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import Card from './Card'
import Difficulty from './Difficulty'
import { LEVELS } from './levels'
import Game from './Game'
import { decodeChallenge } from './challengeCode'

// Jour du Daily : heure de l'Est (public hockey nord-américain), même date pour tout le monde.
const todayKey = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto' }).format(new Date())

const hoursLeft = () => {
  const h = Number(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Toronto', hour: 'numeric', hourCycle: 'h23' }).format(new Date()))
  return 24 - h
}

const storage = {
  get: (k) => {
    try {
      return JSON.parse(localStorage.getItem(k))
    } catch {
      return null
    }
  },
  set: (k, v) => {
    try {
      localStorage.setItem(k, JSON.stringify(v))
    } catch {
      // navigation privée : la partie n'est simplement pas gardée
    }
  },
}

export function DailyPage({ index }) {
  const [calendar, setCalendar] = useState(null)
  const [params, setParams] = useSearchParams()
  const day = todayKey()
  const [, refresh] = useState(0)

  useEffect(() => {
    fetch('/data/daily.json')
      .then((r) => (r.ok ? r.json() : {}))
      .then(setCalendar)
      .catch(() => setCalendar({}))
  }, [])

  if (!calendar) return <p className="loading">Loading…</p>
  const players = calendar[day]
  if (!players) return <ComingSoon title="Daily">No players scheduled today.</ComingSoon>

  // La clé inclut le joueur : une partie gardée ne s'applique jamais à un autre joueur.
  const keyOf = (level) => `daily:${day}:${players[level]}`
  const resultOf = (level) => storage.get(keyOf(level))?.result
  const firstOpen = LEVELS.find(([k]) => !resultOf(k))?.[0] ?? 'easy'
  const level = players[params.get('level')] ? params.get('level') : firstOpen
  const number = Object.keys(calendar).sort().indexOf(day) + 1
  const weekday = new Date(`${day}T12:00:00`).toLocaleDateString('en-US', { weekday: 'long' })
  const allDone = LEVELS.every(([k]) => resultOf(k))

  return (
    <>
      <p className="daily-head">
        Daily #{number} · {weekday}
      </p>
      <nav className="level-tabs">
        {LEVELS.map(([k, label]) => (
          <button
            key={k}
            type="button"
            className={`level-tab level-${k}${k === level ? ' active' : ''}`}
            onClick={() => setParams({ level: k })}
          >
            {label}
            {resultOf(k) && <span className={`tab-result ${resultOf(k)}`}>{resultOf(k) === 'won' ? 'Got it' : 'Missed'}</span>}
          </button>
        ))}
      </nav>
      <Game
        key={level}
        index={index}
        playerId={players[level]}
        saved={storage.get(keyOf(level))}
        onSave={(s) => {
          storage.set(keyOf(level), s)
          refresh((n) => n + 1)
        }}
      >
        {allDone && <p className="muted daily-next">New players in {hoursLeft()} h.</p>}
      </Game>
    </>
  )
}

export function ChallengePlayPage({ index }) {
  const { code } = useParams()
  const navigate = useNavigate()
  const challenge = decodeChallenge(code)

  if (!challenge || !index.some((p) => p.id === challenge.id))
    return (
      <section className="page">
        <h2 className="page-title">Invalid challenge</h2>
        <p>This link doesn't point to a player. Ask your friend to send it again.</p>
        <Link to="/">Play today's daily</Link>
      </section>
    )

  return (
    <Game
      key={code}
      index={index}
      playerId={challenge.id}
      initialHidden={challenge.hidden}
      onNext={() => navigate('/')}
      nextLabel="Play today's daily"
    />
  )
}

// Fiche complète d'un joueur (trouvé par la recherche), nom visible.
export function PlayerPage({ index }) {
  const { id } = useParams()
  const difficulty = index.find((p) => p.id === Number(id))?.difficulty
  const [player, setPlayer] = useState(null)

  useEffect(() => {
    let cancelled = false
    fetch(`/data/players/${id}.json`)
      .then((r) => (r.ok ? r.json() : false))
      .then((p) => !cancelled && setPlayer(p))
    return () => {
      cancelled = true
    }
  }, [id])

  if (player === null) return <p className="loading">Loading…</p>
  if (!player) return <ComingSoon title="Player not found">No player with this ID.</ComingSoon>

  return (
    <div className="player-page">
      <p className="difficulty-line page-difficulty">
        <Difficulty value={difficulty} />
      </p>
      <Card player={player} revealed hidden={new Set()} />
      <Link className="button" to={`/challenge?player=${player.id}`}>
        Challenge a friend with this player
      </Link>
    </div>
  )
}

export function ComingSoon({ title, children }) {
  return (
    <section className="page">
      <h2 className="page-title">{title}</h2>
      <p>{children}</p>
      <p className="muted">Coming soon.</p>
    </section>
  )
}
