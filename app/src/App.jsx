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

  const submit = (e) => {
    e.preventDefault()
    if (!guess.trim() || result) return
    const answer = `${player.firstName} ${player.lastName}`
    if (norm(guess) === norm(answer)) {
      setResult('won')
      setShowBack(true)
      scrollTo({ top: 0, behavior: 'smooth' })
    } else {
      setMisses((m) => [...m, guess.trim()])
    }
    setGuess('')
  }

  const giveUp = () => {
    setResult('lost')
    setShowBack(true)
    scrollTo({ top: 0, behavior: 'smooth' })
  }

  const next = () => {
    setPlayerId(pickId(index, playerId))
    setMisses([])
    setResult(null)
    setShowBack(false)
    setGuess('')
    history.replaceState(null, '', location.pathname)
  }

  return (
    <main>
      <header className="site-head">
        <h1>Qui est-ce&nbsp;?</h1>
        <p>Une carrière, des stats, aucun nom. Trouve le joueur.</p>
      </header>

      {!player ? (
        <p className="loading">Chargement…</p>
      ) : (
        <>
          <Card player={player} revealed={showBack} />

          <section className="controls">
            {result ? (
              <div className="verdict">
                <p className={result}>
                  {result === 'won'
                    ? `Trouvé${misses.length ? ` après ${misses.length} essai${misses.length > 1 ? 's' : ''} raté${misses.length > 1 ? 's' : ''}` : ' du premier coup'}.`
                    : `C'était ${player.firstName} ${player.lastName}.`}
                </p>
                <div className="buttons">
                  <button type="button" className="ghost" onClick={() => setShowBack((b) => !b)}>
                    {showBack ? 'Voir la carrière' : 'Voir la carte'}
                  </button>
                  <button type="button" onClick={next}>Joueur suivant</button>
                </div>
              </div>
            ) : (
              <form onSubmit={submit}>
                <label htmlFor="guess">Ta réponse</label>
                <div className="row">
                  <GuessInput names={names} value={guess} onChange={setGuess} />
                  <button type="submit">Deviner</button>
                </div>
                <button type="button" className="link" onClick={giveUp}>Abandonner et révéler</button>
              </form>
            )}
            {misses.length > 0 && (
              <ul className="misses">
                {misses.map((m, i) => (
                  <li key={i}>{m}</li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </main>
  )
}
