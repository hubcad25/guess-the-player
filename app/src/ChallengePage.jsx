import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { FIELDS } from './Card'
import { encodeChallenge } from './challengeCode'
import PlayerSearch, { playerMeta } from './PlayerSearch'

// Page « Challenge » : chercher un joueur, choisir ce qu'on cache, copier le lien.
// `?player=<id>` présélectionne le joueur (depuis sa page).
export default function ChallengePage({ index }) {
  const [params] = useSearchParams()
  const [picked, setPicked] = useState(() => index.find((p) => p.id === Number(params.get('player'))) ?? null)
  const [hiddenFields, setHiddenFields] = useState(new Set())
  const [copied, setCopied] = useState(false)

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
          <PlayerSearch id="challenge-search" index={index} onPick={setPicked} autoFocus />
        </>
      ) : (
        <>
          <p className="picked">
            {picked.name} <span className="meta">{playerMeta(picked)}</span>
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
