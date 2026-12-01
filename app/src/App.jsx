import { useEffect, useState } from 'react'
import { BrowserRouter, Navigate, NavLink, Route, Routes } from 'react-router-dom'
import { AssetsContext, loadAssets } from './assets'
import ChallengePage from './ChallengePage'
import { ChallengePlayPage, ComingSoon, PlayPage } from './pages'

const NAV = [
  ['/play', 'Play'],
  ['/daily', 'Daily'],
  ['/challenge', 'Challenge'],
  ['/profile', 'Profile'],
]

export default function App() {
  const [index, setIndex] = useState(null)
  const [assets, setAssets] = useState({ logos: {}, trophies: {} })

  useEffect(() => {
    fetch('/data/index.json')
      .then((r) => r.json())
      .then(setIndex)
    loadAssets().then(setAssets)
  }, [])

  return (
    <AssetsContext.Provider value={assets}>
      <BrowserRouter>
        <header className="site-head">
          <NavLink to="/play" className="brand">Name That Player</NavLink>
          <nav>
            {NAV.map(([to, label]) => (
              <NavLink key={to} to={to}>
                {label}
              </NavLink>
            ))}
          </nav>
        </header>

        <main>
          {!index ? (
            <p className="loading">Loading…</p>
          ) : (
            <Routes>
              <Route path="/" element={<Navigate to="/play" replace />} />
              <Route path="/play" element={<PlayPage index={index} />} />
              <Route path="/c/:code" element={<ChallengePlayPage index={index} />} />
              <Route path="/challenge" element={<ChallengePage index={index} />} />
              <Route
                path="/daily"
                element={<ComingSoon title="Daily">Same player for everyone, every day. Compare your score with other players.</ComingSoon>}
              />
              <Route
                path="/profile"
                element={<ComingSoon title="Profile">Your teams and the seasons you followed, to tune the difficulty.</ComingSoon>}
              />
              <Route path="*" element={<Navigate to="/play" replace />} />
            </Routes>
          )}
        </main>
      </BrowserRouter>
    </AssetsContext.Provider>
  )
}
