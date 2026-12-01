import { useMemo, useState } from 'react'
import { fmtSeason } from './format'
import { norm } from './GuessInput'

const MAX = 10

const years = (p) =>
  p.firstSeason ? `${fmtSeason(p.firstSeason).slice(0, 4)}–${fmtSeason(p.lastSeason).slice(0, 4)}` : ''

export const playerMeta = (p) => `${p.position} · ${years(p)} · ${p.nhlGP} GP`

export const difficultyLabel = (p) => (p.difficulty === undefined ? '' : `Difficulty ${p.difficulty}/100`)

// Recherche d'un joueur par nom, navigable au clavier.
export default function PlayerSearch({ index, onPick, placeholder = 'Search by name', autoFocus, id }) {
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(-1)
  const [open, setOpen] = useState(false)

  const matches = useMemo(() => {
    const q = norm(query)
    if (q.length < 2) return []
    return index.filter((p) => norm(p.name).includes(q)).slice(0, MAX)
  }, [index, query])

  const pick = (p) => {
    setQuery('')
    setActive(-1)
    setOpen(false)
    onPick(p)
  }

  const onKeyDown = (e) => {
    if (e.key === 'Escape') return setOpen(false)
    if (!matches.length) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((a) => (a + 1) % matches.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => (a <= 0 ? matches.length - 1 : a - 1))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      pick(matches[Math.max(active, 0)])
    }
  }

  return (
    <div className="search">
      <input
        id={id}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value)
          setActive(-1)
          setOpen(true)
        }}
        onKeyDown={onKeyDown}
        onBlur={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        placeholder={placeholder}
        autoComplete="off"
        autoFocus={autoFocus}
      />
      {open && matches.length > 0 && (
        <ul className="challenge-results">
          {matches.map((p, i) => (
            <li key={p.id}>
              <button
                type="button"
                className={i === active ? 'active' : ''}
                onMouseDown={(e) => {
                  e.preventDefault()
                  pick(p)
                }}
              >
                <span>{p.name}</span>
                <span className="meta">{playerMeta(p)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
