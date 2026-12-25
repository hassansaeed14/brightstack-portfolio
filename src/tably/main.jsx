import { createRoot } from 'react-dom/client'
import './styles.css'
import Customer from './Customer.jsx'
import Kitchen from './Kitchen.jsx'
import Admin from './Admin.jsx'
import Home from './Home.jsx'
import { ErrorNote, Logo, useHashRoute, useOwner } from './ui.jsx'

function OwnerShell({ view, tab }) {
  const owner = useOwner()
  const nav = [['', 'Overview'], ['kitchen', 'Kitchen'], ['admin', 'Owner']]
  return (
    <div className={'shell' + (view === 'kitchen' ? ' shell-dark' : '')}>
      <header className="top">
        <a href="#/" className="top-logo" aria-label="Tably overview"><Logo dark={view !== 'kitchen'} /></a>
        <nav aria-label="Tably">
          {nav.map(([k, label]) => (
            <a key={k} href={`#/${k}`} className={view === k ? 'on' : ''} aria-current={view === k ? 'page' : undefined}>{label}</a>
          ))}
        </nav>
        <span className="top-name">{owner.restaurant?.name}</span>
        <a className="top-back" href="../index.html">BrightStack portfolio</a>
      </header>
      <main id="main">
        {owner.status === 'error' ? <ErrorNote error={owner.error} />
          : owner.status !== 'ready' || !owner.restaurant ? <div className="loading">Opening your restaurant…</div>
          : view === 'kitchen' ? <Kitchen owner={owner} />
          : view === 'admin' ? <Admin owner={owner} tab={tab} />
          : <Home owner={owner} />}
      </main>
    </div>
  )
}

function App() {
  const parts = useHashRoute()
  const [first, a, b] = parts
  if (first === 'order' && a) return <Customer key={a + b} rid={a} table={b} />
  if (first === 'kitchen') return <OwnerShell view="kitchen" />
  if (first === 'admin') return <OwnerShell view="admin" tab={a} />
  return <OwnerShell view="" />
}

createRoot(document.getElementById('root')).render(<App />)
