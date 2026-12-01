import { FIELDS } from './Card'

// Encode un challenge (ID joueur + champs masqués) en code court non lisible.
// Ce n'est pas de la sécurité : ça empêche seulement de modifier le lien à la main.
const KEY = 0x5a3c9e1d
const KEYS = FIELDS.map(([k]) => k)

const checksum = (s) => ([...s].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 36).toString(36)

export function encodeChallenge(id, hidden) {
  const mask = KEYS.reduce((m, k, i) => (hidden.has(k) ? m | (1 << i) : m), 0)
  const body = ((id * 64 + mask) ^ KEY).toString(36)
  return body + checksum(body)
}

export function decodeChallenge(code) {
  const body = code.slice(0, -1)
  if (!body || checksum(body) !== code.slice(-1)) return null
  const n = parseInt(body, 36) ^ KEY
  if (!(n > 0)) return null
  const mask = n % 64
  return { id: Math.floor(n / 64), hidden: new Set(KEYS.filter((_, i) => mask & (1 << i))) }
}
