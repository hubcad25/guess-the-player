// Niveaux affichés à la place du score de difficulté (mêmes seuils que pipeline/daily.py).
export const LEVELS = [
  ['easy', 'Easy', 0, 17],
  ['medium', 'Medium', 17, 50],
  ['hard', 'Hard', 50, 84],
  ['impossible', 'Impossible', 84, 101],
]

export const levelOf = (score) => LEVELS.find(([, , lo, hi]) => score >= lo && score < hi)
