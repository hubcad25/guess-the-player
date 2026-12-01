import { useMemo, useState } from 'react'
import { FIELDS } from './Card'
import { fmtSeason } from './format'
import { norm } from './GuessInput'

const MAX = 8

const years = (p) =>
  p.firstSeason ? `${fmtSeason(p.firstSeason).slice(0, 4)}–${fmtSeason(p.lastSeason).slice(0, 4)}` : ''

// Créer un challenge : chercher un joueur par son nom, choisir ce que l'ami voit, copier le lien.
export default function ChallengeBox({ index }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(-1)
  const [picked, setPicked] = useState(null)
  const [visible, setVisible] = useState(new Set())
  const [copied, setCopied] = useState(false)

  const matches = useMemo(() => {
    const q = norm(query)
    if (q.length < 2) return []
    return index.filter((p) => norm(p.name).includes(q)).slice(0, MAX)
  }, [index, query])

  const onKeyDown = (e) => {
    if (!matches.length) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((a) => (a + 1) % matches.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => (a <= 0 ? matches.length - 1 : a - 1))
    } else if (e.key === 'Enter' && active >= 0) {
      e.preventDefault()
      setPicked(matches[active])
    }
  }

  const toggle = (key) =>
    setVisible((v) => {
      const next = new Set(v)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })

  const close = () => {
    setOpen(false)
    setQuery('')
    setPicked(null)
    setVisible(new Set())
  }

  const copy = async () => {
    const shown = FIELDS.map(([k]) => k).filter((k) => visible.has(k))
    const url = `${location.origin}${location.pathname}?p=${picked.id}${shown.length ? `&open=${shown.join(',')}` : ''}`
    await navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (!open)
    return (
      <button type="button" className="ghost challenge" onClick={() => setOpen(true)}>
        Challenge a friend
      </button>
    )

  return (
    <div className="challenge-box">
      {!picked ? (
        <>
          <label htmlFor="challenge-search" className="challenge-title">Pick a player</label>
          <input
            id="challenge-search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setActive(-1)
            }}
            onKeyDown={onKeyDown}
            placeholder="Search by name"
            autoComplete="off"
            autoFocus
          />
          {matches.length > 0 && (
            <ul className="challenge-results">
              {matches.map((p, i) => (
                <li key={p.id}>
                  <button type="button" className={i === active ? 'active' : ''} onClick={() => setPicked(p)}>
                    <span>{p.name}</span>
                    <span className="meta">{p.position} · {years(p)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      ) : (
        <>
          <p className="challenge-title">
            {picked.name} <span className="meta">{picked.position} · {years(picked)}</span>
          </p>
          <p className="challenge-sub">Already unlocked for your friend</p>
          <div className="challenge-fields">
            {FIELDS.map(([key, label]) => (
              <label key={key}>
                <input type="checkbox" checked={visible.has(key)} onChange={() => toggle(key)} />
                {label}
              </label>
            ))}
          </div>
          <div className="buttons">
            <button type="button" onClick={copy}>{copied ? 'Copied' : 'Copy link'}</button>
            <button type="button" className="ghost" onClick={() => setPicked(null)}>Back</button>
          </div>
        </>
      )}
      <button type="button" className="link" onClick={close}>Cancel</button>
    </div>
  )
}
