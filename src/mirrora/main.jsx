import { createRoot } from 'react-dom/client'
import { useEffect, useState } from 'react'
import '@fontsource-variable/instrument-sans'
import '@fontsource/jetbrains-mono/400.css'
import '@fontsource/jetbrains-mono/600.css'
import './styles.css'
import { SECTIONS, BUILD_STEP, sectionById } from './routes.js'
import Overview from './pages/Overview.jsx'
import Upcoming from './pages/Upcoming.jsx'
import Profiles from './pages/Profiles.jsx'
import Populations from './pages/Populations.jsx'
import Runs from './pages/Runs.jsx'
import Experiments from './pages/Experiments.jsx'
import Analytics from './pages/Analytics.jsx'
import Reports from './pages/Reports.jsx'
import { runSession } from './engine.js'
import { TASKS } from './tasks.js'

// Lets automated tests drive the engine against test pages.
window.mirroraEngine = { runSession, TASKS }

function useRoute() {
  const read = () => location.hash.replace(/^#\/?/, '')
  const [id, setId] = useState(read)
  useEffect(() => {
    const on = () => { setId(read()); document.getElementById('main')?.focus({ preventScroll: true }); scrollTo(0, 0) }
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  return id
}

export function Mark({ size = 28 }) {
  // Two halves of a circle facing each other: the user, and their synthetic reflection.
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="mark">
      <path d="M15 4a12 12 0 0 0 0 24Z" fill="currentColor" />
      <path d="M17 4a12 12 0 0 1 0 24" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="3 2.4" />
    </svg>
  )
}

function App() {
  const route = useRoute()
  const [id = 'overview', ...parts] = route.split('/').filter(Boolean)
  const section = sectionById(id)
  const [navOpen, setNavOpen] = useState(false)
  useEffect(() => { document.title = `${section.label} · MIRRORA` ; setNavOpen(false) }, [section])

  return (
    <div className="app">
      <a className="skip" href="#main">Skip to content</a>
      <aside className={'side' + (navOpen ? ' open' : '')}>
        <div className="brand">
          <Mark />
          <div>
            <span className="brand-name">MIRRORA</span>
            <span className="brand-sub">Synthetic user research</span>
          </div>
          <button className="nav-toggle" aria-expanded={navOpen} aria-controls="nav" onClick={() => setNavOpen(o => !o)}>
            {navOpen ? 'Close' : 'Menu'}
          </button>
        </div>
        <nav id="nav" aria-label="MIRRORA sections">
          <ul>
            {SECTIONS.map(s => {
              const ready = s.step <= BUILD_STEP
              return (
                <li key={s.id}>
                  <a href={`#/${s.id}`} className={s.id === section.id ? 'on' : ''} aria-current={s.id === section.id ? 'page' : undefined}>
                    <span>{s.label}</span>
                    {!ready && <span className="soon" title={`Arrives in build step ${s.step}`}>Step {s.step}</span>}
                  </a>
                </li>
              )
            })}
          </ul>
        </nav>
        <div className="side-foot">
          <p>A BrightStack Co. project</p>
          <a href="../index.html">Back to portfolio</a>
        </div>
      </aside>
      <main id="main" tabIndex={-1}>
        {section.id === 'overview' ? <Overview />
          : section.id === 'profiles' ? <Profiles parts={parts} />
          : section.id === 'populations' ? <Populations parts={parts} />
          : section.id === 'runs' ? <Runs parts={parts} />
          : section.id === 'experiments' ? <Experiments parts={parts} />
          : section.id === 'analytics' ? <Analytics />
          : section.id === 'reports' ? <Reports parts={parts} />
          : <Upcoming section={section} />}
      </main>
    </div>
  )
}

createRoot(document.getElementById('root')).render(<App />)
