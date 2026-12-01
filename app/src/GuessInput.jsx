import { useMemo, useState } from 'react'

export const norm = (s) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

const MAX = 8

export default function GuessInput({ names, value, onChange, onSubmit }) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)

  const matches = useMemo(() => {
    const q = norm(value)
    if (q.length < 2) return []
    const starts = []
    const contains = []
    for (const n of names) {
      const nn = norm(n)
      if (nn.split(' ').some((w) => w.startsWith(q)) || nn.startsWith(q)) starts.push(n)
      else if (nn.includes(q)) contains.push(n)
      if (starts.length >= MAX) break
    }
    return [...starts, ...contains].slice(0, MAX)
  }, [names, value])

  const choose = (n) => {
    onChange(n)
    setOpen(false)
    setActive(-1)
  }

  const onKeyDown = (e) => {
    if (!open || !matches.length) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((a) => (a + 1) % matches.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => (a <= 0 ? matches.length - 1 : a - 1))
    } else if (e.key === 'Enter' && active >= 0) {
      e.preventDefault()
      choose(matches[active])
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <div className="guess">
      <input
        id="guess"
        value={value}
        onChange={(e) => {
          onChange(e.target.value)
          setOpen(true)
          setActive(-1)
        }}
        onKeyDown={onKeyDown}
        onBlur={() => setOpen(false)}
        placeholder="Prénom Nom"
        autoComplete="off"
        role="combobox"
        aria-expanded={open && matches.length > 0}
        aria-controls="guess-list"
      />
      {open && matches.length > 0 && (
        <ul id="guess-list" className="suggestions" role="listbox">
          {matches.map((n, i) => (
            <li
              key={n}
              role="option"
              aria-selected={i === active}
              className={i === active ? 'active' : ''}
              onMouseDown={(e) => {
                e.preventDefault()
                choose(n)
              }}
            >
              {n}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
