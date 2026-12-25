import { useEffect, useMemo, useRef, useState } from 'react'
import { ensureUser } from './firebase.js'
import {
  CATEGORIES, STATUS, STATUS_LABEL, money, photo, placeOrder, toDate,
  watchMenu, watchOrder, watchRestaurant,
} from './data.js'
import { ErrorNote, Logo, useNow } from './ui.jsx'

const storeKey = rid => `tably:orders:${rid}`
const loadIds = rid => { try { return JSON.parse(localStorage.getItem(storeKey(rid)) || '[]') } catch { return [] } }
const saveIds = (rid, ids) => { try { localStorage.setItem(storeKey(rid), JSON.stringify(ids.slice(-5))) } catch { /* private mode */ } }

export default function Customer({ rid, table }) {
  const [uid, setUid] = useState(null)
  const [rest, setRest] = useState(undefined)
  const [menu, setMenu] = useState(null)
  const [error, setError] = useState(null)
  const [cart, setCart] = useState({})
  const [sheet, setSheet] = useState(false)
  const [orderIds, setOrderIds] = useState(() => loadIds(rid))
  const [tracking, setTracking] = useState(() => loadIds(rid).at(-1) || null)
  const [cat, setCat] = useState(null)
  const tableNo = Math.max(1, Math.min(99, parseInt(table, 10) || 1))

  useEffect(() => {
    let stops = []
    ensureUser().then(u => {
      setUid(u.uid)
      stops.push(watchRestaurant(rid, setRest, setError))
      stops.push(watchMenu(rid, setMenu, setError))
    }).catch(setError)
    return () => stops.forEach(f => f())
  }, [rid])

  // Drop anything from the cart that the kitchen has just marked sold out.
  useEffect(() => {
    if (!menu) return
    setCart(c => {
      const next = {}
      for (const [id, q] of Object.entries(c)) {
        const m = menu.find(x => x.id === id)
        if (m && m.available) next[id] = q
      }
      return next
    })
  }, [menu])

  const lines = useMemo(() => (menu || [])
    .filter(m => cart[m.id])
    .map(m => ({ ...m, qty: cart[m.id] })), [menu, cart])
  const count = lines.reduce((s, l) => s + l.qty, 0)
  const total = lines.reduce((s, l) => s + l.qty * l.price, 0)
  const cur = rest?.currency || 'Rs'

  const cats = useMemo(() => {
    const used = new Set((menu || []).map(m => m.category))
    return [...CATEGORIES.filter(c => used.has(c)), ...[...used].filter(c => !CATEGORIES.includes(c))]
  }, [menu])

  const add = id => setCart(c => ({ ...c, [id]: Math.min(20, (c[id] || 0) + 1) }))
  const sub = id => setCart(c => {
    const n = (c[id] || 0) - 1
    const next = { ...c }
    if (n <= 0) delete next[id]; else next[id] = n
    return next
  })

  if (error) return <div className="cust"><ErrorNote error={error} /></div>
  if (rest === null) {
    return (
      <div className="cust cust-missing">
        <Logo />
        <h1>This table link doesn’t point to a restaurant.</h1>
        <p>Ask the staff for a new QR code, or open the demo to create your own restaurant.</p>
        <a className="btn btn-primary" href="#/">Open the Tably demo</a>
      </div>
    )
  }
  if (!rest || !menu || !uid) return <div className="cust"><div className="loading">Loading the menu…</div></div>

  if (tracking) {
    return (
      <Tracker rid={rid} oid={tracking} cur={cur} restName={rest.name} table={tableNo}
        others={orderIds.filter(id => id !== tracking)}
        onSwitch={setTracking}
        onBack={() => setTracking(null)} />
    )
  }

  return (
    <div className="cust">
      <header className="cust-head">
        <div>
          <p className="cust-table">Table {tableNo}</p>
          <h1>{rest.name}</h1>
        </div>
        {orderIds.length > 0 && (
          <button className="btn btn-ghost btn-sm" onClick={() => setTracking(orderIds.at(-1))}>My orders</button>
        )}
      </header>

      <nav className="chips" aria-label="Menu sections">
        {cats.map(c => (
          <a key={c} href={`#cat-${c}`} className={'chip' + (cat === c ? ' on' : '')}
            onClick={e => {
              e.preventDefault(); setCat(c)
              document.getElementById('cat-' + c)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }}>{c}</a>
        ))}
      </nav>

      {cats.map(c => (
        <section key={c} id={'cat-' + c} className="cust-sec">
          <h2>{c}</h2>
          <ul className="dishes">
            {menu.filter(m => m.category === c).map(m => (
              <li key={m.id} className={'dish' + (m.available ? '' : ' soldout')}>
                {m.img && <img src={photo(m.img, 240, 240)} alt="" loading="lazy" width="96" height="96" />}
                <div className="dish-body">
                  <h3>{m.name}</h3>
                  {m.desc && <p>{m.desc}</p>}
                  <div className="dish-foot">
                    <span className="price">{money(m.price, cur)}</span>
                    {!m.available ? <span className="tag-out">Sold out</span>
                      : cart[m.id] ? (
                        <span className="stepper">
                          <button onClick={() => sub(m.id)} aria-label={`One less ${m.name}`}>−</button>
                          <output aria-live="polite">{cart[m.id]}</output>
                          <button onClick={() => add(m.id)} aria-label={`One more ${m.name}`}>+</button>
                        </span>
                      ) : <button className="btn btn-add" onClick={() => add(m.id)}>Add</button>}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p className="cust-foot">Ordering by Tably · a BrightStack Co. demo</p>

      {count > 0 && !sheet && (
        <button className="cartbar" onClick={() => setSheet(true)}>
          <span>{count} {count === 1 ? 'item' : 'items'}</span>
          <strong>View order · {money(total, cur)}</strong>
        </button>
      )}

      {sheet && (
        <CartSheet lines={lines} total={total} cur={cur} table={tableNo}
          onAdd={add} onSub={sub} onClose={() => setSheet(false)}
          onSend={async ({ note, name }) => {
            const ref = await placeOrder(rid, { table: tableNo, lines, note, name, customerUid: uid })
            const ids = [...orderIds, ref.id]
            setOrderIds(ids); saveIds(rid, ids)
            setCart({}); setSheet(false); setTracking(ref.id)
          }} />
      )}
    </div>
  )
}

function CartSheet({ lines, total, cur, table, onAdd, onSub, onClose, onSend }) {
  const [note, setNote] = useState('')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const ref = useRef(null)
  useEffect(() => {
    ref.current?.focus()
    const k = e => e.key === 'Escape' && onClose()
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  }, [onClose])
  return (
    <div className="sheet-wrap" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title" tabIndex={-1} ref={ref}>
        <div className="sheet-head">
          <h2 id="sheet-title">Your order · Table {table}</h2>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>Close</button>
        </div>
        {lines.length === 0 ? <p className="muted">Your order is empty.</p> : (
          <ul className="lines">
            {lines.map(l => (
              <li key={l.id}>
                <span className="stepper">
                  <button onClick={() => onSub(l.id)} aria-label={`One less ${l.name}`}>−</button>
                  <output>{l.qty}</output>
                  <button onClick={() => onAdd(l.id)} aria-label={`One more ${l.name}`}>+</button>
                </span>
                <span className="line-name">{l.name}</span>
                <span className="line-amt">{money(l.qty * l.price, cur)}</span>
              </li>
            ))}
          </ul>
        )}
        <label className="field">
          <span>Note for the kitchen (optional)</span>
          <textarea rows="2" maxLength="200" value={note} onChange={e => setNote(e.target.value)} placeholder="e.g. less spicy, no onions" />
        </label>
        <label className="field">
          <span>Your name (optional)</span>
          <input maxLength="40" value={name} onChange={e => setName(e.target.value)} autoComplete="given-name" />
        </label>
        {err && <p className="form-err" role="alert">{err}</p>}
        <div className="sheet-total"><span>Total</span><strong>{money(total, cur)}</strong></div>
        <button className="btn btn-primary btn-block" disabled={busy || lines.length === 0}
          onClick={async () => {
            setBusy(true); setErr('')
            try { await onSend({ note, name }) } catch (e) {
              setErr(e?.code === 'permission-denied'
                ? 'The restaurant’s system refused the order. Please ask the staff.'
                : 'The order didn’t go through. Check your connection and try again.')
              setBusy(false)
            }
          }}>
          {busy ? 'Sending…' : 'Send to kitchen'}
        </button>
        <p className="muted small">You pay at the counter. This demo takes no payment.</p>
      </div>
    </div>
  )
}

function Tracker({ rid, oid, cur, restName, table, others, onSwitch, onBack }) {
  const [order, setOrder] = useState(undefined)
  const [error, setError] = useState(null)
  const now = useNow(1000)
  useEffect(() => watchOrder(rid, oid, setOrder, setError), [rid, oid])
  if (error) return <div className="cust"><ErrorNote error={error} /><button className="btn" onClick={onBack}>Back to the menu</button></div>
  if (order === undefined) return <div className="cust"><div className="loading">Loading your order…</div></div>
  if (order === null) {
    return (
      <div className="cust">
        <p className="muted">This order was cleared by the restaurant.</p>
        <button className="btn btn-primary" onClick={onBack}>Back to the menu</button>
      </div>
    )
  }
  const idx = STATUS.indexOf(order.status)
  const placed = toDate(order.createdAt)
  const mins = placed ? Math.max(0, Math.floor((now - placed) / 60000)) : 0
  const msg = {
    new: 'The kitchen has your order and will start it shortly.',
    cooking: 'Your food is being cooked right now.',
    ready: 'Your order is ready. It’s on its way to your table.',
    served: 'Enjoy your meal!',
  }[order.status]
  return (
    <div className="cust track">
      <header className="cust-head">
        <div>
          <p className="cust-table">Table {table} · {restName}</p>
          <h1>Order #{oid.slice(-4).toUpperCase()}</h1>
        </div>
      </header>
      <ol className="steps" aria-label="Order progress">
        {STATUS.map((s, i) => (
          <li key={s} className={i < idx ? 'done' : i === idx ? 'now' : ''} aria-current={i === idx ? 'step' : undefined}>
            <span className="dot" aria-hidden="true" />
            {STATUS_LABEL[s]}
          </li>
        ))}
      </ol>
      <p className="track-msg" aria-live="polite">{msg}</p>
      <p className="muted small">Placed {mins === 0 ? 'just now' : `${mins} min ago`}. This page updates by itself.</p>
      <ul className="lines lines-ro">
        {order.items.map(l => (
          <li key={l.id}><span className="qty">{l.qty}×</span><span className="line-name">{l.name}</span><span className="line-amt">{money(l.qty * l.price, cur)}</span></li>
        ))}
      </ul>
      {order.note && <p className="track-note">Note: {order.note}</p>}
      <div className="sheet-total"><span>Total</span><strong>{money(order.total, cur)}</strong></div>
      <button className="btn btn-primary btn-block" onClick={onBack}>Order something else</button>
      {others.length > 0 && (
        <p className="muted small">Earlier orders: {others.map(id => (
          <button key={id} className="linkish" onClick={() => onSwitch(id)}>#{id.slice(-4).toUpperCase()}</button>
        ))}</p>
      )}
    </div>
  )
}
