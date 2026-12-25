import { useMemo, useState } from 'react'
import {
  CATEGORIES, STATUS_LABEL, addMenuItem, clearTodayOrders, deleteMenuItem, money, photo,
  toDate, updateMenuItem, updateRestaurant,
} from './data.js'
import { Qr, orderUrl } from './ui.jsx'

const TABS = [['insights', 'Today'], ['menu', 'Menu'], ['tables', 'Tables & QR codes'], ['settings', 'Settings']]

export default function Admin({ owner, tab = 'insights' }) {
  const current = TABS.some(t => t[0] === tab) ? tab : 'insights'
  return (
    <div className="admin">
      <nav className="tabs" aria-label="Owner sections">
        {TABS.map(([k, label]) => (
          <a key={k} href={`#/admin/${k}`} className={'tab' + (current === k ? ' on' : '')} aria-current={current === k ? 'page' : undefined}>{label}</a>
        ))}
      </nav>
      {current === 'insights' && <Insights owner={owner} />}
      {current === 'menu' && <MenuEditor owner={owner} />}
      {current === 'tables' && <Tables owner={owner} />}
      {current === 'settings' && <Settings owner={owner} />}
    </div>
  )
}

function Insights({ owner }) {
  const { orders = [], restaurant } = owner
  const cur = restaurant?.currency || 'Rs'
  const stats = useMemo(() => {
    const revenue = orders.reduce((s, o) => s + (o.total || 0), 0)
    const times = orders
      .map(o => [toDate(o.createdAt), toDate(o.readyAt)])
      .filter(([a, b]) => a && b)
      .map(([a, b]) => (b - a) / 60000)
    const avgPrep = times.length ? times.reduce((s, x) => s + x, 0) / times.length : null
    const dishes = {}
    orders.forEach(o => o.items.forEach(l => {
      dishes[l.name] = dishes[l.name] || { qty: 0, revenue: 0 }
      dishes[l.name].qty += l.qty; dishes[l.name].revenue += l.qty * l.price
    }))
    const top = Object.entries(dishes).sort((a, b) => b[1].qty - a[1].qty).slice(0, 6)
    const hours = {}
    orders.forEach(o => { const d = toDate(o.createdAt); if (d) hours[d.getHours()] = (hours[d.getHours()] || 0) + (o.total || 0) })
    const nowH = new Date().getHours()
    const firstH = Math.min(nowH, ...Object.keys(hours).map(Number), 12)
    const range = []
    for (let h = Math.max(0, Math.min(firstH, nowH - 7)); h <= nowH; h++) range.push([h, hours[h] || 0])
    const tables = new Set(orders.map(o => o.table)).size
    return { revenue, count: orders.length, avg: orders.length ? revenue / orders.length : 0, avgPrep, top, range, tables, times: times.length }
  }, [orders])

  const maxH = Math.max(1, ...stats.range.map(r => r[1]))
  const maxQ = Math.max(1, ...stats.top.map(t => t[1].qty))
  const hourLabel = h => `${((h + 11) % 12) + 1}${h < 12 ? 'am' : 'pm'}`

  return (
    <div className="ins">
      <div className="kpis">
        <div className="kpi"><span>Sales today</span><strong>{money(stats.revenue, cur)}</strong></div>
        <div className="kpi"><span>Orders</span><strong>{stats.count}</strong><small>from {stats.tables} {stats.tables === 1 ? 'table' : 'tables'}</small></div>
        <div className="kpi"><span>Average order</span><strong>{money(stats.avg, cur)}</strong></div>
        <div className="kpi"><span>Average kitchen time</span>
          <strong>{stats.avgPrep == null ? '—' : `${stats.avgPrep < 1 ? '<1' : Math.round(stats.avgPrep)} min`}</strong>
          <small>{stats.times ? `order placed → ready, ${stats.times} orders` : 'appears once orders are marked ready'}</small>
        </div>
      </div>

      {stats.count === 0 ? (
        <div className="empty-card">
          <h2>No orders yet today</h2>
          <p>Open the kitchen and press “Simulate a rush”, or scan a table’s QR code with your phone and order. The numbers here update live.</p>
          <a className="btn btn-primary" href="#/kitchen">Open the kitchen</a>
        </div>
      ) : (
        <div className="ins-grid">
          <section className="card">
            <h2>Sales by hour</h2>
            <svg className="hours" viewBox={`0 0 ${stats.range.length * 44} 170`} role="img"
              aria-label={stats.range.map(([h, v]) => `${hourLabel(h)}: ${money(v, cur)}`).join(', ')}>
              {stats.range.map(([h, v], i) => {
                const bh = Math.round((v / maxH) * 120)
                return (
                  <g key={h} transform={`translate(${i * 44 + 6},0)`}>
                    <rect x="0" y={140 - bh} width="32" height={Math.max(bh, v ? 2 : 0)} rx="4" className={v ? 'bar' : 'bar-0'} />
                    {v > 0 && <text x="16" y={134 - bh} textAnchor="middle" className="bar-val">{v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v}</text>}
                    <text x="16" y="160" textAnchor="middle" className="bar-lbl">{hourLabel(h)}</text>
                  </g>
                )
              })}
            </svg>
          </section>
          <section className="card">
            <h2>Best sellers</h2>
            <ul className="sellers">
              {stats.top.map(([name, d]) => (
                <li key={name}>
                  <span className="sel-name">{name}</span>
                  <span className="sel-bar"><i style={{ width: `${(d.qty / maxQ) * 100}%` }} /></span>
                  <span className="sel-qty">{d.qty} sold</span>
                </li>
              ))}
            </ul>
          </section>
          <section className="card card-wide">
            <h2>Today’s orders</h2>
            <div className="table-scroll">
              <table className="orders">
                <thead><tr><th>Time</th><th>Order</th><th>Table</th><th>Items</th><th>Status</th><th className="num">Total</th></tr></thead>
                <tbody>
                  {[...orders].reverse().slice(0, 25).map(o => {
                    const d = toDate(o.createdAt)
                    return (
                      <tr key={o.id}>
                        <td>{d ? d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '—'}</td>
                        <td className="mono">#{o.id.slice(-4).toUpperCase()}</td>
                        <td>{o.table}</td>
                        <td>{o.items.map(l => `${l.qty}× ${l.name}`).join(', ')}</td>
                        <td><span className={'pill pill-' + o.status}>{STATUS_LABEL[o.status]}</span></td>
                        <td className="num">{money(o.total, cur)}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}

function MenuEditor({ owner }) {
  const { rid, menu = [], restaurant } = owner
  const cur = restaurant?.currency || 'Rs'
  const [form, setForm] = useState({ name: '', price: '', category: CATEGORIES[0], desc: '' })
  const [msg, setMsg] = useState('')
  const cats = [...new Set([...CATEGORIES, ...menu.map(m => m.category)])]

  const save = async (id, patch) => {
    try { await updateMenuItem(rid, id, patch); setMsg('Saved. Customers see it straight away.') }
    catch { setMsg('That change didn’t save. Try again.') }
  }

  return (
    <div className="menu-ed">
      <p className="lead">Changes here reach every customer’s phone instantly. Mark a dish sold out and it greys out on open menus, and leaves any cart it was in.</p>
      {msg && <p className="toast" role="status">{msg}</p>}
      {cats.filter(c => menu.some(m => m.category === c)).map(c => (
        <section key={c} className="card">
          <h2>{c}</h2>
          <ul className="ed-list">
            {menu.filter(m => m.category === c).map(m => (
              <li key={m.id} className={m.available ? '' : 'off'}>
                {m.img ? <img src={photo(m.img, 120, 120)} alt="" width="48" height="48" loading="lazy" /> : <span className="noimg" aria-hidden="true" />}
                <span className="ed-name">{m.name}</span>
                <label className="ed-price">
                  <span className="sr">Price of {m.name}</span>
                  <span aria-hidden="true">{cur}</span>
                  <input type="number" min="0" step="10" defaultValue={m.price}
                    onBlur={e => { const v = Math.round(Number(e.target.value)); if (v >= 0 && v !== m.price) save(m.id, { price: v }) }} />
                </label>
                <label className="switch">
                  <input type="checkbox" checked={!!m.available} onChange={e => save(m.id, { available: e.target.checked })} />
                  <span>{m.available ? 'Available' : 'Sold out'}</span>
                </label>
                <button className="btn btn-ghost btn-sm danger" onClick={() => {
                  if (confirm(`Remove ${m.name} from the menu?`)) deleteMenuItem(rid, m.id)
                }}>Remove</button>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <section className="card">
        <h2>Add a dish</h2>
        <form className="add-form" onSubmit={async e => {
          e.preventDefault()
          const price = Math.round(Number(form.price))
          if (!form.name.trim() || !(price > 0)) { setMsg('Give the dish a name and a price.'); return }
          await addMenuItem(rid, { name: form.name.trim().slice(0, 60), desc: form.desc.trim().slice(0, 140), price, category: form.category, available: true, sort: menu.length, img: '' })
          setForm({ name: '', price: '', category: form.category, desc: '' })
          setMsg(`${form.name.trim()} added.`)
        }}>
          <label className="field"><span>Name</span><input value={form.name} maxLength="60" onChange={e => setForm({ ...form, name: e.target.value })} required /></label>
          <label className="field"><span>Price ({cur})</span><input type="number" min="1" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} required /></label>
          <label className="field"><span>Section</span>
            <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
              {CATEGORIES.map(c => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label className="field field-wide"><span>Description (optional)</span><input value={form.desc} maxLength="140" onChange={e => setForm({ ...form, desc: e.target.value })} /></label>
          <button className="btn btn-primary">Add dish</button>
        </form>
      </section>
    </div>
  )
}

function Tables({ owner }) {
  const { rid, restaurant } = owner
  const n = restaurant?.tables || 12
  return (
    <div className="tables">
      <div className="tables-head no-print">
        <p className="lead">Each table gets its own QR code. A customer scans it, and their order arrives on the kitchen screen marked with that table number. Print these and stick one on each table.</p>
        <div className="tables-actions">
          <label className="field field-inline">
            <span>Tables</span>
            <input type="number" min="1" max="40" defaultValue={n}
              onBlur={e => { const v = Math.max(1, Math.min(40, Math.round(Number(e.target.value)) || n)); if (v !== n) updateRestaurant(rid, { tables: v }) }} />
          </label>
          <button className="btn btn-primary" onClick={() => print()}>Print QR codes</button>
        </div>
      </div>
      <div className="qr-grid">
        {Array.from({ length: n }, (_, i) => i + 1).map(t => (
          <figure key={t} className="qr-card">
            <Qr text={orderUrl(rid, t)} size={150} label={`QR code for table ${t}`} />
            <figcaption>
              <strong>Table {t}</strong>
              <span>{restaurant?.name}</span>
              <a className="no-print" href={`#/order/${rid}/${t}`} target="_blank" rel="noopener">Open menu</a>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  )
}

function Settings({ owner }) {
  const { rid, restaurant } = owner
  const [name, setName] = useState(restaurant?.name || '')
  const [msg, setMsg] = useState('')
  return (
    <div className="settings">
      <section className="card">
        <h2>Restaurant</h2>
        <form onSubmit={async e => {
          e.preventDefault()
          if (!name.trim()) return
          await updateRestaurant(rid, { name: name.trim().slice(0, 50) })
          setMsg('Name saved. It now shows on every menu and QR code.')
        }}>
          <label className="field"><span>Name customers see</span><input value={name} maxLength="50" onChange={e => setName(e.target.value)} /></label>
          <button className="btn btn-primary">Save name</button>
        </form>
        {msg && <p className="toast" role="status">{msg}</p>}
      </section>
      <section className="card">
        <h2>Start the day again</h2>
        <p>Deletes today’s orders from the kitchen and the sales numbers. The menu stays as it is.</p>
        <button className="btn btn-ghost danger" onClick={async () => {
          if (!confirm('Delete all of today’s orders? This can’t be undone.')) return
          await clearTodayOrders(rid); setMsg('Today’s orders deleted.')
        }}>Delete today’s orders</button>
      </section>
    </div>
  )
}
