import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Game from './Game'
import { decodeChallenge } from './challengeCode'

function pickId(index, exclude) {
  const pool = index.filter((p) => p.id !== exclude)
  return pool[Math.floor(Math.random() * pool.length)].id
}

export function PlayPage({ index }) {
  const [playerId, setPlayerId] = useState(() => pickId(index))
  return (
    <Game key={playerId} index={index} playerId={playerId} onNext={() => setPlayerId(pickId(index, playerId))} />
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
        <Link to="/play">Play a random player</Link>
      </section>
    )

  return (
    <Game
      key={code}
      index={index}
      playerId={challenge.id}
      initialHidden={challenge.hidden}
      onNext={() => navigate('/play')}
      nextLabel="Play random players"
    />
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
