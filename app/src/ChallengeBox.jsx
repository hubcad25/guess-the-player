import { useState } from 'react'
import { FIELDS } from './Card'

export default function ChallengeBox({ playerId }) {
  const [open, setOpen] = useState(false)
  const [visible, setVisible] = useState(new Set())
  const [copied, setCopied] = useState(false)

  const toggle = (key) =>
    setVisible((v) => {
      const next = new Set(v)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })

  const copy = async () => {
    const shown = FIELDS.map(([k]) => k).filter((k) => visible.has(k))
    const url = `${location.origin}${location.pathname}?p=${playerId}${shown.length ? `&open=${shown.join(',')}` : ''}`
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
      <p className="challenge-title">Show your friend</p>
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
        <button type="button" className="ghost" onClick={() => setOpen(false)}>Cancel</button>
      </div>
    </div>
  )
}
