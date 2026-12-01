import { createContext, useContext } from 'react'

// Logos d'équipe par saison, images des trophées et table des ligues, chargés une fois au démarrage.
export const AssetsContext = createContext({ logos: {}, trophies: {}, leagues: {} })

export const useAssets = () => useContext(AssetsContext)

const getJson = (url) =>
  fetch(url)
    .then((r) => (r.ok ? r.json() : {}))
    .catch(() => ({}))

// Logos et ligues : données (branche `data`). Trophées : images détourées livrées avec l'app.
export const loadAssets = () =>
  Promise.all([
    getJson('/data/team_logos.json'),
    getJson('/trophies/trophies.json'),
    getJson('/data/leagues.json'),
  ]).then(([logos, trophies, leagues]) => ({ logos, trophies, leagues }))
