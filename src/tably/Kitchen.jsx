import { useEffect, useRef, useState } from 'react'
import { setOrderStatus, simulateRush, toDate } from './data.js'
import { useNow } from './ui.jsx'

const COLS = [
  { key: 'new', title: 'New', next: 'cooking', action: 'Start cooking' },
  { key: 'cooking', title: 'Cooking', next: 'ready', action: 'Mark ready' },
  { key: 'ready', title: 'Ready to serve', next: 'served', action: 'Served' },
]

function chime() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)()
    ;[880, 1175].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain()
      o.frequency.value = f; o.type = 'sine'
      g.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.18)
      g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + i * 0.18 + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.18 + 0.3)
      o.connect(g).connect(ctx.destination)
      o.start(ctx.currentTime + i * 0.18); o.stop(ctx.currentTime + i * 0.18 + 0.32)
    })
    setTimeout(() => ctx.close(), 1000)
  } catch { /* no audio */ }
}

export default function Kitchen({ owner }) {
  const { rid, uid, orders = [], menu = [], restaurant } = owner
  const now = useNow(1000)
  const [sound, setSound] = useState(false)
  const [busy, setBusy] = useState(null)
  const [rushing, setRushing] = useState(false)
  const [fresh, setFresh] = useState(() => new Set())
  const seen = useRef(null)

  // Chime and highlight when a new order lands.
  useEffect(() => {
    const ids = new Set(orders.filter(o => o.status === 'new').map(o => o.id))
    if (seen.current) {
      const added = [...ids].filter(id => !seen.current.has(id))
      if (added.length) {
        if (sound) chime()
        setFresh(f => new Set([...f, ...added]))
        setTimeout(() => setFresh(f => { const n = new Set(f); added.forEach(a => n.delete(a)); return n }), 4000)
      }
    }
    seen.current = ids
  }, [orders, sound])

  const live = orders.filter(o => o.status !== 'served')
  const served = orders.length - live.length

  const move = async (o, next) => {
    setBusy(o.id)
    try { await setOrderStatus(rid, o.id, next) } finally { setBusy(null) }
  }

  return (
    <div className="kds">
      <div className="kds-bar">
        <h1>Kitchen</h1>
        <p className="kds-stats">
          <span><b>{live.length}</b> open</span>
          <span><b>{served}</b> served today</span>
        </p>
        <div className="kds-actions">
          <button className={'btn btn-dark' + (sound ? ' on' : '')} aria-pressed={sound}
            onClick={() => { setSound(s => !s); if (!sound) chime() }}>
            {sound ? 'Sound on' : 'Sound off'}
          </button>
          <button className="btn btn-saffron" disabled={rushing || !menu.length}
            onClick={async () => { setRushing(true); try { await simulateRush(rid, menu, restaurant?.tables || 12, uid) } finally { setRushing(false) } }}>
            {rushing ? 'Sending orders…' : 'Simulate a rush'}
          </button>
        </div>
      </div>

      <div className="kds-cols">
        {COLS.map(col => {
          const list = live.filter(o => o.status === col.key)
          return (
            <section key={col.key} className={'kds-col col-' + col.key} aria-label={`${col.title}: ${list.length}`}>
              <h2>{col.title} <span className="count">{list.length}</span></h2>
              {list.length === 0 && (
                <p className="kds-empty">
                  {col.key === 'new' ? 'No new orders. Scan a table QR code with your phone, or press “Simulate a rush”.' : 'Nothing here.'}
                </p>
              )}
              {list.map(o => {
                const t = toDate(o.createdAt)
                const mins = t ? Math.max(0, Math.floor((now - t) / 60000)) : 0
                const secs = t ? Math.max(0, Math.floor((now - t) / 1000) % 60) : 0
                const late = col.key !== 'ready' && mins >= 20 ? 'late' : col.key !== 'ready' && mins >= 10 ? 'warn' : ''
                return (
                  <article key={o.id} className={'ticket ' + late + (fresh.has(o.id) ? ' fresh' : '')}>
                    <header>
                      <span className="t-table">T{o.table}</span>
                      <span className="t-id">#{o.id.slice(-4).toUpperCase()}{o.name ? ` · ${o.name}` : ''}</span>
                      <time className="t-time" title="Time since the order was placed">{mins}:{String(secs).padStart(2, '0')}</time>
                    </header>
                    <ul>
                      {o.items.map((l, i) => <li key={i}><b>{l.qty}</b> {l.name}</li>)}
                    </ul>
                    {o.note && <p className="t-note">{o.note}</p>}
                    <button className="btn btn-block t-btn" disabled={busy === o.id} onClick={() => move(o, col.next)}>
                      {col.action}
                    </button>
                  </article>
                )
              })}
            </section>
          )
        })}
      </div>
    </div>
  )
}
