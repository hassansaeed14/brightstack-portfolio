import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { ensureUser } from './firebase.js'
import { ensureRestaurant, watchRestaurant, watchMenu, watchTodayOrders } from './data.js'

export function useHashRoute() {
  const read = () => (location.hash.replace(/^#/, '') || '/').split('/').filter(Boolean)
  const [parts, setParts] = useState(read)
  useEffect(() => {
    const on = () => { setParts(read()); window.scrollTo(0, 0) }
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  return parts
}

export const go = path => { location.hash = path }

export const orderUrl = (rid, table) =>
  `${location.origin}${location.pathname}#/order/${rid}/${table}`

// Signs the visitor in and opens (or creates) their own demo restaurant.
export function useOwner() {
  const [state, setState] = useState({ status: 'loading' })
  useEffect(() => {
    let stops = []
    let alive = true
    ensureUser()
      .then(async user => {
        await ensureRestaurant(user.uid)
        if (!alive) return
        const rid = user.uid
        setState(s => ({ ...s, status: 'ready', uid: user.uid, rid }))
        const fail = err => alive && setState(s => ({ ...s, status: 'error', error: err }))
        stops.push(watchRestaurant(rid, r => alive && setState(s => ({ ...s, restaurant: r })), fail))
        stops.push(watchMenu(rid, m => alive && setState(s => ({ ...s, menu: m })), fail))
        stops.push(watchTodayOrders(rid, o => alive && setState(s => ({ ...s, orders: o })), fail))
      })
      .catch(err => alive && setState({ status: 'error', error: err }))
    return () => { alive = false; stops.forEach(f => f()) }
  }, [])
  return state
}

export function Qr({ text, size = 180, label }) {
  const [svg, setSvg] = useState('')
  useEffect(() => {
    QRCode.toString(text, { type: 'svg', margin: 1, color: { dark: '#14213d', light: '#ffffff' } })
      .then(setSvg)
  }, [text])
  return (
    <div className="qr" style={{ width: size, height: size }} role="img" aria-label={label || 'QR code'}
      dangerouslySetInnerHTML={{ __html: svg }} />
  )
}

export function useNow(ms = 1000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms)
    return () => clearInterval(t)
  }, [ms])
  return now
}

export function ErrorNote({ error }) {
  const code = error?.code || ''
  let msg = 'Something went wrong while talking to the database. Reload the page to try again.'
  if (code.includes('permission-denied')) msg = 'The database refused this request. The demo\u2019s security rules may not be set up yet.'
  if (code.includes('operation-not-allowed') || code.includes('admin-restricted')) msg = 'Guest sign-in is turned off for this project, so the demo cannot open yet.'
  if (code.includes('network') || code.includes('unavailable')) msg = 'Can\u2019t reach the database. Check your connection and reload.'
  return (
    <div className="error-note" role="alert">
      <strong>The demo couldn’t load.</strong>
      <p>{msg}</p>
      {code && <code>{code}</code>}
    </div>
  )
}

export function Logo({ dark }) {
  return (
    <span className={'logo' + (dark ? ' logo-dark' : '')}>
      <svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true">
        <rect x="3" y="11" width="26" height="5" rx="2.5" fill="currentColor" />
        <rect x="7" y="16" width="3.4" height="11" rx="1.7" fill="currentColor" />
        <rect x="21.6" y="16" width="3.4" height="11" rx="1.7" fill="currentColor" />
        <circle cx="16" cy="6" r="3.4" fill="#f2a007" />
      </svg>
      Tably
    </span>
  )
}
