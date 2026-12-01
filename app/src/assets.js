import { createContext, useContext } from 'react'

// Logos d'équipe par saison et images des trophées, chargés une fois au démarrage.
export const AssetsContext = createContext({ logos: {}, trophies: {} })

export const useAssets = () => useContext(AssetsContext)

const getJson = (url) =>
  fetch(url)
    .then((r) => (r.ok ? r.json() : {}))
    .catch(() => ({}))

// Logos : données (branche `data`). Trophées : images détourées livrées avec l'app.
export const loadAssets = () =>
  Promise.all([getJson('/data/team_logos.json'), getJson('/trophies/trophies.json')]).then(([logos, trophies]) => ({
    logos,
    trophies,
  }))
