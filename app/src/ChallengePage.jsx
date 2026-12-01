import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { bioValues, FIELDS } from './Card'
import { encodeChallenge } from './challengeCode'
import Difficulty from './Difficulty'
import PlayerSearch, { playerMeta } from './PlayerSearch'

// Page « Challenge » : chercher un joueur, choisir ce qu'on cache, copier le lien.
// `?player=<id>` présélectionne le joueur (depuis sa page).
export default function ChallengePage({ index }) {
  const [params] = useSearchParams()
  const [picked, setPicked] = useState(() => index.find((p) => p.id === Number(params.get('player'))) ?? null)
  const [hiddenFields, setHiddenFields] = useState(new Set())
  const [copied, setCopied] = useState(false)
  const [details, setDetails] = useState(null)

  useEffect(() => {
    if (!picked) return
    let cancelled = false
    fetch(`/data/players/${picked.id}.json`)
      .then((r) => r.json())
      .then((p) => !cancelled && setDetails(bioValues(p)))
    return () => {
      cancelled = true
    }
  }, [picked])

  const setAll = (hide) => {
    setHiddenFields(hide ? new Set(FIELDS.map(([k]) => k)) : new Set())
    setCopied(false)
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

  // L'API presse-papier n'existe qu'en HTTPS (ou localhost) : repli sur l'ancienne méthode sinon.
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link)
    } catch {
      const field = document.createElement('textarea')
      field.value = link
      field.setAttribute('readonly', '')
      field.style.position = 'fixed'
      field.style.opacity = '0'
      document.body.appendChild(field)
      field.select()
      document.execCommand('copy')
      field.remove()
    }
    setCopied(true)
  }

  return (
    <section className="page challenge-page">
      <h2 className="page-title">Challenge a friend</h2>

      {!picked ? (
        <>
          <label htmlFor="challenge-search" className="field-label">Pick a player</label>
          <PlayerSearch id="challenge-search" index={index} onPick={setPicked} autoFocus />
        </>
      ) : (
        <>
          <p className="picked">
            {picked.name} <span className="meta">{playerMeta(picked)}</span>
          </p>
          <p className="difficulty-line">
            <Difficulty value={picked.difficulty} />
          </p>

          <div className="field-label-row">
            <p className="field-label">What your friend sees</p>
            <span className="bulk">
              <button type="button" className="link" onClick={() => setAll(false)}>
                Show all
              </button>
              <button type="button" className="link" onClick={() => setAll(true)}>
                Hide all
              </button>
            </span>
          </div>
          <p className="muted hint">Tap a field to hide it. Hidden fields can still be unlocked during the game.</p>
          <div className="field-toggles">
            {FIELDS.map(([key, label]) => {
              const hidden = hiddenFields.has(key)
              return (
                <button
                  key={key}
                  type="button"
                  className={`field-toggle${hidden ? ' is-hidden' : ''}`}
                  aria-pressed={hidden}
                  onClick={() => toggle(key)}
                >
                  <span className="ft-label">{label}</span>
                  <span className="ft-value">{hidden ? 'Hidden' : (details?.[key] ?? '…')}</span>
                </button>
              )
            })}
          </div>

          <p className="field-label">Link</p>
          <div className="row">
            <input readOnly value={link} onFocus={(e) => e.target.select()} />
            <button type="button" onClick={copy}>{copied ? 'Copied' : 'Copy'}</button>
          </div>

          <button
            type="button"
            className="link"
            onClick={() => {
              setPicked(null)
              setDetails(null)
            }}
          >
            Pick another player
          </button>
        </>
      )}
    </section>
  )
}
