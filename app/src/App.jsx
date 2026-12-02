import { useEffect, useState } from 'react'
import { BrowserRouter, Navigate, NavLink, Route, Routes, useNavigate } from 'react-router-dom'
import { AssetsContext, loadAssets } from './assets'
import ChallengePage from './ChallengePage'
import LabelPage from './LabelPage'
import { ChallengePlayPage, ComingSoon, DailyPage, PlayerPage } from './pages'
import PlayerSearch from './PlayerSearch'

const NAV = [
  ['/', 'Daily'],
  ['/challenge', 'Challenge'],
  ['/profile', 'Profile'],
]

function HeaderSearch({ index }) {
  const navigate = useNavigate()
  return (
    <div className="header-search">
      <PlayerSearch index={index} onPick={(p) => navigate(`/player/${p.id}`)} placeholder="Search a player" />
    </div>
  )
}

export default function App() {
  const [index, setIndex] = useState(null)
  const [assets, setAssets] = useState({ logos: {}, trophies: {}, leagues: {} })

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
          <NavLink to="/" className="brand">Name That Player</NavLink>
          <nav>
            {NAV.map(([to, label]) => (
              <NavLink key={to} to={to} end>
                {label}
              </NavLink>
            ))}
          </nav>
          {index && <HeaderSearch index={index} />}
        </header>

        <main>
          {!index ? (
            <p className="loading">Loading…</p>
          ) : (
            <Routes>
              <Route path="/" element={<DailyPage index={index} />} />
              <Route path="/c/:code" element={<ChallengePlayPage index={index} />} />
              <Route path="/challenge" element={<ChallengePage index={index} />} />
              <Route path="/player/:id" element={<PlayerPage index={index} />} />
              {import.meta.env.DEV && <Route path="/label" element={<LabelPage />} />}
              <Route path="/daily" element={<Navigate to="/" replace />} />
              <Route
                path="/profile"
                element={<ComingSoon title="Profile">Your teams and the seasons you followed, to tune the difficulty.</ComingSoon>}
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          )}
        </main>

        <footer className="site-foot">
          Stats and logos: NHL. Stanley Cup photo: Alexey Chernyadyev, edited by J.delanoy,{' '}
          <a href="https://commons.wikimedia.org/wiki/File:Stanley_Cup_no_background.png">CC BY 3.0</a>.
        </footer>
      </BrowserRouter>
    </AssetsContext.Provider>
  )
}
