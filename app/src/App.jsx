import { useEffect, useMemo, useState } from 'react'
import Card, { FIELDS } from './Card'
import ChallengeBox from './ChallengeBox'
import GuessInput, { norm } from './GuessInput'

function pickId(index, exclude) {
  const pool = index.filter((p) => p.id !== exclude)
  return pool[Math.floor(Math.random() * pool.length)].id
}

const params = new URLSearchParams(location.search)
const allHidden = () => new Set(FIELDS.map(([k]) => k))
// Lien de challenge : `open=` liste les champs laissés visibles par l'ami.
const openFromUrl = (params.get('open') ?? '').split(',')
const initialHidden = () => new Set([...allHidden()].filter((k) => !openFromUrl.includes(k)))

const count = (n, one, many) => `${n} ${n === 1 ? one : many}`

export default function App() {
  const [index, setIndex] = useState(null)
  const [playerId, setPlayerId] = useState(null)
  const [player, setPlayer] = useState(null)
  const [guess, setGuess] = useState('')
  const [misses, setMisses] = useState([])
  const [result, setResult] = useState(null) // null | 'won' | 'lost'
  const [hidden, setHidden] = useState(initialHidden)
  const [unlocks, setUnlocks] = useState(0)

  useEffect(() => {
    fetch('/data/index.json')
      .then((r) => r.json())
      .then((ix) => {
        setIndex(ix)
        const fromUrl = Number(params.get('p'))
        setPlayerId(ix.some((p) => p.id === fromUrl) ? fromUrl : pickId(ix))
      })
  }, [])

  useEffect(() => {
    if (!playerId) return
    setPlayer(null)
    fetch(`/data/players/${playerId}.json`)
      .then((r) => r.json())
      .then(setPlayer)
  }, [playerId])

  const names = useMemo(() => (index ? [...new Set(index.map((p) => p.name))].sort() : []), [index])

  const finish = (outcome) => {
    setResult(outcome)
    scrollTo({ top: 0, behavior: 'smooth' })
  }

  const submit = (e) => {
    e.preventDefault()
    if (!guess.trim() || result) return
    if (norm(guess) === norm(`${player.firstName} ${player.lastName}`)) finish('won')
    else setMisses((m) => [...m, guess.trim()])
    setGuess('')
  }

  const unlock = (key) => {
    setHidden((h) => new Set([...h].filter((k) => k !== key)))
    setUnlocks((u) => u + 1)
  }

  const next = () => {
    setPlayerId(pickId(index, playerId))
    setMisses([])
    setResult(null)
    setUnlocks(0)
    setHidden(allHidden())
    setGuess('')
    history.replaceState(null, '', location.pathname)
  }

  return (
    <main>
      <header className="site-head">
        <h1>Name That Player</h1>
      </header>

      {!player ? (
        <p className="loading">Loading…</p>
      ) : (
        <div className="layout">
          <Card player={player} revealed={!!result} hidden={hidden} onUnlock={unlock} />

          <aside className="panel">
            {result ? (
              <div className="verdict">
                <p className={result}>
                  {result === 'won' ? 'Correct' : 'Missed'}
                  <span className="score">
                    {count(misses.length + (result === 'won' ? 1 : 0), 'guess', 'guesses')}
                    {unlocks > 0 && ` · ${count(unlocks, 'unlock', 'unlocks')}`}
                  </span>
                </p>
                <button type="button" onClick={next}>Next player</button>
              </div>
            ) : (
              <form onSubmit={submit}>
                <label htmlFor="guess">Your guess</label>
                <div className="row">
                  <GuessInput names={names} value={guess} onChange={setGuess} />
                  <button type="submit">Guess</button>
                </div>
                <button type="button" className="link" onClick={() => finish('lost')}>
                  Give up
                </button>
              </form>
            )}

            {misses.length > 0 && (
              <ul className="misses">
                {misses.map((m, i) => (
                  <li key={i}>{m}</li>
                ))}
              </ul>
            )}

            <ChallengeBox key={player.id} playerId={player.id} />
          </aside>
        </div>
      )}
    </main>
  )
}
