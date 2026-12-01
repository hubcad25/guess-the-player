import { levelOf } from './levels'

// Niveau du joueur (Easy, Medium, Hard, Impossible) à partir de son score de difficulté.
export default function Difficulty({ value }) {
  if (value === undefined) return null
  const [key, label] = levelOf(value)
  return (
    <span className="difficulty-tag">
      Difficulty <span className={`level level-${key}`}>{label}</span>
    </span>
  )
}
