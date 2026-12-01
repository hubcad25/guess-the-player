// Niveaux affichés à la place du score de difficulté (mêmes seuils que pipeline/daily.py).
export const LEVELS = [
  ['easy', 'Easy', 0, 25],
  ['medium', 'Medium', 25, 55],
  ['hard', 'Hard', 55, 85],
  ['impossible', 'Impossible', 85, 101],
]

export const levelOf = (score) => LEVELS.find(([, , lo, hi]) => score >= lo && score < hi)
