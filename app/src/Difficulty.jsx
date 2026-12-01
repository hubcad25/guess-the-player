// Pastille de difficulté + rappel de l'échelle.
export default function Difficulty({ value }) {
  if (value === undefined) return null
  return (
    <span className="difficulty-wrap">
      <span className="difficulty">Difficulty {value}/100</span>
      <span className="difficulty-scale">0 = superstar, 100 = good luck</span>
    </span>
  )
}
