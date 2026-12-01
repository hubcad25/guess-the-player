import { createContext, useContext } from 'react'

// Logos d'équipe par saison et images des trophées, chargés une fois au démarrage.
export const AssetsContext = createContext({ logos: {}, trophies: {} })

export const useAssets = () => useContext(AssetsContext)

export const loadAssets = () =>
  Promise.all(
    ['team_logos', 'trophies'].map((name) =>
      fetch(`/data/${name}.json`)
        .then((r) => (r.ok ? r.json() : {}))
        .catch(() => ({})),
    ),
  ).then(([logos, trophies]) => ({ logos, trophies }))
