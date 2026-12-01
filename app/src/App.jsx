import { useEffect, useMemo, useState } from 'react'
import Card from './Card'
import GuessInput, { norm } from './GuessInput'

function pickId(index, exclude) {
  const pool = index.filter((p) => p.id !== exclude)
  return pool[Math.floor(Math.random() * pool.length)].id
}

export default function App() {
  const [index, setIndex] = useState(null)
  const [playerId, setPlayerId] = useState(null)
  const [player, setPlayer] = useState(null)
  const [guess, setGuess] = useState('')
  const [misses, setMisses] = useState([])
  const [result, setResult] = useState(null) // null | 'won' | 'lost'
  const [showBack, setShowBack] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    fetch('/data/index.json')
      .then((r) => r.json())
      .then((ix) => {
        setIndex(ix)
        const fromUrl = Number(new URLSearchParams(location.search).get('p'))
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

  const reveal = (outcome) => {
    setResult(outcome)
    setShowBack(true)
    scrollTo({ top: 0, behavior: 'smooth' })
  }

  const submit = (e) => {
    e.preventDefault()
    if (!guess.trim() || result) return
    if (norm(guess) === norm(`${player.firstName} ${player.lastName}`)) reveal('won')
    else setMisses((m) => [...m, guess.trim()])
    setGuess('')
  }

  const next = () => {
    setPlayerId(pickId(index, playerId))
    setMisses([])
    setResult(null)
    setShowBack(false)
    setGuess('')
    setCopied(false)
    history.replaceState(null, '', location.pathname)
  }

  const challenge = async () => {
    await navigator.clipboard.writeText(`${location.origin}${location.pathname}?p=${player.id}`)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <main>
      <header className="site-head">
        <h1>Name That Player</h1>
        <p>One career, all the stats, no name.</p>
      </header>

      {!player ? (
        <p className="loading">Loading…</p>
      ) : (
        <div className="layout">
          <Card player={player} revealed={showBack} />

          <aside className="panel">
            {result ? (
              <div className="verdict">
                <p className={result}>
                  {result === 'won'
                    ? misses.length
                      ? `Got it after ${misses.length} ${misses.length > 1 ? 'misses' : 'miss'}`
                      : 'Got it on the first try'
                    : `It was ${player.firstName} ${player.lastName}`}
                </p>
                <div className="buttons">
                  <button type="button" onClick={next}>Next player</button>
                  <button type="button" className="ghost" onClick={() => setShowBack((b) => !b)}>
                    {showBack ? 'Show career' : 'Show card'}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={submit}>
                <label htmlFor="guess">Your guess</label>
                <div className="row">
                  <GuessInput names={names} value={guess} onChange={setGuess} />
                  <button type="submit">Guess</button>
                </div>
                <button type="button" className="link" onClick={() => reveal('lost')}>
                  Give up and reveal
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

            <button type="button" className="ghost challenge" onClick={challenge}>
              {copied ? 'Link copied' : 'Challenge a friend'}
            </button>
          </aside>
        </div>
      )}
    </main>
  )
}
