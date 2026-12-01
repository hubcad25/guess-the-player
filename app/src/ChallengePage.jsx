import { useMemo, useState } from 'react'
import { FIELDS } from './Card'
import { encodeChallenge } from './challengeCode'
import { fmtSeason } from './format'
import { norm } from './GuessInput'

const MAX = 10

const years = (p) =>
  p.firstSeason ? `${fmtSeason(p.firstSeason).slice(0, 4)}–${fmtSeason(p.lastSeason).slice(0, 4)}` : ''

const meta = (p) => `${p.position} · ${years(p)} · ${p.nhlGP} GP`

// Page « Challenge » : chercher un joueur, choisir ce qu'on cache, copier le lien.
export default function ChallengePage({ index }) {
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(-1)
  const [picked, setPicked] = useState(null)
  const [hiddenFields, setHiddenFields] = useState(new Set())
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

  const toggle = (key) => {
    setHiddenFields((v) => {
      const next = new Set(v)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
    setCopied(false)
  }

  const link = picked && `${location.origin}/c/${encodeChallenge(picked.id, hiddenFields)}`

  const copy = async () => {
    await navigator.clipboard.writeText(link)
    setCopied(true)
  }

  return (
    <section className="page challenge-page">
      <h2 className="page-title">Challenge a friend</h2>

      {!picked ? (
        <>
          <label htmlFor="challenge-search" className="field-label">Pick a player</label>
          <div className="search">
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
                      <span className="meta">{meta(p)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      ) : (
        <>
          <p className="picked">
            {picked.name} <span className="meta">{meta(picked)}</span>
          </p>

          <p className="field-label">Hide from your friend</p>
          <div className="challenge-fields">
            {FIELDS.map(([key, label]) => (
              <label key={key}>
                <input type="checkbox" checked={hiddenFields.has(key)} onChange={() => toggle(key)} />
                {label}
              </label>
            ))}
          </div>

          <p className="field-label">Link</p>
          <div className="row">
            <input readOnly value={link} onFocus={(e) => e.target.select()} />
            <button type="button" onClick={copy}>{copied ? 'Copied' : 'Copy'}</button>
          </div>

          <button type="button" className="link" onClick={() => setPicked(null)}>
            Pick another player
          </button>
        </>
      )}
    </section>
  )
}
