import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Card from './Card'
import { LEVELS } from './levels'

// Barème (SPEC.md) : vue globale d'un fan engagé, pas sa connaissance perso (biais CH, Québec).
// Rôle du joueur à son sommet × époque de la majeure partie de sa carrière.
const ERAS = ['Active', '2005-25', '1990-05', '1967-90', '< 1967']
const GRID = [
  ['Icon', 'Top 100, household name', 'EEEEE'],
  ['Star', 'Hall of Fame or major individual trophy (incl. Selke, Calder; not Byng, Jennings, Masterton, Clancy)', 'EMMMH'],
  ['Good', 'Top-6 F / top-4 D / starting G', 'MMMHI'],
  ['Average', 'Middle-six regular', 'HHHII'],
  ['Depth', '4th line, 7th D, backup G', 'HHIII'],
]
const CELL = { E: 'easy', M: 'medium', H: 'hard', I: 'impossible' }

function Rubric() {
  return (
    <table className="label-grid">
      <thead>
        <tr>
          <th />
          {ERAS.map((era) => (
            <th key={era}>{era}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {GRID.map(([role, hint, cells]) => (
          <tr key={role}>
            <th>
              {role} <span className="muted">{hint}</span>
            </th>
            {[...cells].map((c, i) => (
              <td key={i}>
                <span className={`level level-${CELL[c]}`}>{c}</span>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr>
          <td colSpan={6} className="muted">
            Under ~100 GP: Impossible. Prospect: top-10 pick Medium, other 1st round Hard, later Impossible.
          </td>
        </tr>
      </tfoot>
    </table>
  )
}

// ?set=review : lot de révision, la prédiction figée du modèle est mise en avant (Entrée = confirmer).
const SETS = {
  golden: { title: 'Golden dataset', players: 'players', labels: 'labels' },
  review: { title: 'Model review', players: 'review_players', labels: 'review', pred: 'review_pred' },
}

export default function LabelPage() {
  const [params] = useSearchParams()
  const set = SETS[params.get('set')] ?? SETS.golden
  const [golden, setGolden] = useState(null)
  const [pos, setPos] = useState(0)
  const [player, setPlayer] = useState(null)

  useEffect(() => {
    fetch('/__golden')
      .then((r) => r.json())
      .then((g) => {
        setGolden(g)
        const next = g[set.players].findIndex((id) => !g[set.labels][id])
        setPos(next === -1 ? g[set.players].length : next)
      })
  }, [set])

  const players = golden?.[set.players] ?? []
  const labels = golden?.[set.labels] ?? {}
  const pred = set.pred ? golden?.[set.pred] ?? {} : {}
  const id = players[pos]

  useEffect(() => {
    if (!id) return
    let cancelled = false
    fetch(`/data/players/${id}.json`)
      .then((r) => r.json())
      .then((p) => !cancelled && setPlayer(p))
    return () => {
      cancelled = true
    }
  }, [id])

  const label = (level) => {
    const next = { ...golden, [set.labels]: { ...labels, [id]: level } }
    setGolden(next)
    fetch('/__golden', { method: 'POST', body: JSON.stringify(next) })
    // Prochain joueur pas encore étiqueté (les 50 premiers sont mêlés aux nouveaux)
    const rest = players.findIndex((pid, i) => i > pos && !next[set.labels][pid])
    setPos(rest === -1 ? players.length : rest)
  }

  useEffect(() => {
    const onKey = (e) => {
      const level = e.key === 'Enter' ? pred[id] : LEVELS[Number(e.key) - 1]?.[0]
      if (!level || !id) return
      // Sinon Entrée « clique » aussi le bouton qui a le focus et étiquette le joueur suivant
      e.preventDefault()
      document.activeElement?.blur()
      label(level)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  if (!golden) return <p className="loading">Loading…</p>
  const done = Object.keys(labels).length
  const agree = Object.entries(labels).filter(([pid, l]) => pred[pid] === l).length

  return (
    <section className="page label-page">
      <h2 className="page-title">
        {set.title} · {done}/{players.length}
        {set.pred && done > 0 && ` · model right ${agree}/${done} (${Math.round((100 * agree) / done)} %)`}
      </h2>
      <p>
        {pos > 0 && <button onClick={() => setPos(pos - 1)}>← Previous</button>}{' '}
        {pos < players.length && labels[id] && <span className="muted">Current: {labels[id]}</span>}
      </p>
      {!id ? (
        <p>All done. Labels are in validation/golden.json.</p>
      ) : (
        <>
          <p className="label-buttons">
            {LEVELS.map(([key, name], i) => (
              <button key={key} className={`button${pred[id] === key ? ' predicted' : ''}`} onClick={() => label(key)}>
                {i + 1} · {name}
                {pred[id] === key && ' (model, Enter)'}
              </button>
            ))}
          </p>
          <Rubric />
          {player?.id === id ? <Card player={player} revealed hidden={new Set()} /> : <p className="loading">Loading…</p>}
        </>
      )}
    </section>
  )
}
