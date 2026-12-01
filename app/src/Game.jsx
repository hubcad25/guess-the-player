import { useEffect, useMemo, useState } from 'react'
import Card, { FIELDS } from './Card'
import GuessInput, { norm } from './GuessInput'

export const allHidden = () => new Set(FIELDS.map(([k]) => k))

const count = (n, one, many) => `${n} ${n === 1 ? one : many}`

// Une partie : deviner un joueur. `onNext` absent = pas de bouton « Next player ».
// `saved` + `onSave` : reprendre une partie (essais, déblocages, résultat) après un rafraîchissement.
// `children` : contenu ajouté au bas du panneau.
export default function Game({ index, playerId, initialHidden, onNext, nextLabel = 'Next player', saved, onSave, children }) {
  const [player, setPlayer] = useState(null)
  const [guess, setGuess] = useState('')
  const [misses, setMisses] = useState(saved?.misses ?? [])
  const [result, setResult] = useState(saved?.result ?? null) // null | 'won' | 'lost'
  const [hidden, setHidden] = useState(() => (saved ? new Set(saved.hidden) : (initialHidden ?? allHidden())))
  const [unlocks, setUnlocks] = useState(saved?.unlocks ?? 0)

  useEffect(() => {
    onSave?.({ misses, result, unlocks, hidden: [...hidden] })
  }, [misses, result, unlocks, hidden]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let cancelled = false
    fetch(`/data/players/${playerId}.json`)
      .then((r) => r.json())
      .then((p) => !cancelled && setPlayer(p))
    return () => {
      cancelled = true
    }
  }, [playerId])

  const names = useMemo(() => [...new Set(index.map((p) => p.name))].sort(), [index])

  if (!player) return <p className="loading">Loading…</p>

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

  return (
    <div className={`layout${result ? ' done' : ''}`}>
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
            {onNext && (
              <button type="button" onClick={onNext}>
                {nextLabel}
              </button>
            )}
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
        {children}
      </aside>
    </div>
  )
}
