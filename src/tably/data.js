import {
  doc, getDoc, setDoc, collection, writeBatch, addDoc, updateDoc, deleteDoc,
  serverTimestamp, query, where, orderBy, onSnapshot, Timestamp, getDocs,
} from 'firebase/firestore'
import { db } from './firebase.js'

export const photo = (id, w = 640, h = 480) =>
  `https://images.unsplash.com/photo-${id}?w=${w}&h=${h}&fit=crop&q=70&auto=format`

export const CATEGORIES = ['Karahi & BBQ', 'Rice & Bread', 'Burgers & Wings', 'Pasta', 'Sides', 'Desserts', 'Drinks']

// The demo restaurant every visitor starts with. Prices in rupees.
export const SEED_MENU = [
  { name: 'Chicken karahi', desc: 'Tomato, green chilli and ginger, cooked in the wok. Half kg.', price: 1450, category: 'Karahi & BBQ', img: '1631292784640-2b24be784d5d', prep: 18 },
  { name: 'Mutton karahi', desc: 'Slow-cooked bone-in mutton, black pepper finish. Half kg.', price: 2350, category: 'Karahi & BBQ', img: '1545247181-516773cae754', prep: 25 },
  { name: 'Chicken tikka', desc: 'Charcoal-grilled leg piece with mint chutney.', price: 520, category: 'Karahi & BBQ', img: '1599487488170-d11ec9c172f0', prep: 14 },
  { name: 'Seekh kebab, 4 pcs', desc: 'Minced beef, coriander and green chilli off the grill.', price: 680, category: 'Karahi & BBQ', img: '1603496987351-f84a3ba5ec85', prep: 12 },
  { name: 'Chicken biryani', desc: 'Long-grain rice layered with spiced chicken and fried onion.', price: 620, category: 'Rice & Bread', img: '1719239885399-f87d992e0f18', prep: 8 },
  { name: 'Garlic naan', desc: 'From the tandoor, brushed with garlic butter.', price: 120, category: 'Rice & Bread', img: '1697155406014-04dc649b0953', prep: 5 },
  { name: 'Smash burger', desc: 'Double beef patty, cheese, pickles and house sauce.', price: 750, category: 'Burgers & Wings', img: '1607013251379-e6eecfffe234', prep: 10 },
  { name: 'Crispy chicken burger', desc: 'Buttermilk fried fillet, slaw and chipotle mayo.', price: 650, category: 'Burgers & Wings', img: '1655895176036-bf1a11326e5c', prep: 10 },
  { name: 'Hot wings, 8 pcs', desc: 'Tossed in our chilli-honey glaze.', price: 690, category: 'Burgers & Wings', img: '1567620832903-9fc6debc209f', prep: 12 },
  { name: 'Chicken alfredo', desc: 'Fettuccine, parmesan cream sauce and grilled chicken.', price: 1050, category: 'Pasta', img: '1645112411341-6c4fd023714a', prep: 14 },
  { name: 'Loaded fries', desc: 'Cheese sauce, jalapeños and crispy chicken bits.', price: 480, category: 'Sides', img: '1518013431117-eb1465fa5752', prep: 6 },
  { name: 'Chocolate lava cake', desc: 'Warm centre, vanilla ice cream on the side.', price: 550, category: 'Desserts', img: '1517244683847-7456b63c5969', prep: 8 },
  { name: 'Mint margarita', desc: 'Fresh mint, lemon and crushed ice.', price: 320, category: 'Drinks', img: '1619581073186-5b4ae1b0caad', prep: 3 },
  { name: 'Cold coffee', desc: 'Blended with ice cream.', price: 420, category: 'Drinks', img: '1594971475674-6a97f8fe8c2b', prep: 3 },
]

export const STATUS = ['new', 'cooking', 'ready', 'served']
export const STATUS_LABEL = { new: 'Received', cooking: 'Cooking', ready: 'Ready', served: 'Served' }

const restRef = rid => doc(db, 'restaurants', rid)
const menuCol = rid => collection(db, 'restaurants', rid, 'menu')
const ordersCol = rid => collection(db, 'restaurants', rid, 'orders')

export function startOfToday() {
  const d = new Date(); d.setHours(0, 0, 0, 0); return d
}

// Creates the visitor's own demo restaurant the first time they open the dashboard.
export async function ensureRestaurant(uid) {
  const snap = await getDoc(restRef(uid))
  if (snap.exists()) return snap.data()
  const data = { name: 'Saffron Street Kitchen', tables: 12, currency: 'Rs', ownerUid: uid, createdAt: serverTimestamp() }
  await setDoc(restRef(uid), data)
  const batch = writeBatch(db)
  SEED_MENU.forEach((item, i) => {
    batch.set(doc(menuCol(uid)), { ...item, available: true, sort: i })
  })
  await batch.commit()
  return data
}

export const watchRestaurant = (rid, cb, onErr) =>
  onSnapshot(restRef(rid), s => cb(s.exists() ? { id: s.id, ...s.data() } : null), onErr)

export const updateRestaurant = (rid, patch) => updateDoc(restRef(rid), patch)

export const watchMenu = (rid, cb, onErr) =>
  onSnapshot(menuCol(rid), s => {
    const items = s.docs.map(d => ({ id: d.id, ...d.data() }))
    items.sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0))
    cb(items)
  }, onErr)

export const addMenuItem = (rid, item) => addDoc(menuCol(rid), item)
export const updateMenuItem = (rid, id, patch) => updateDoc(doc(menuCol(rid), id), patch)
export const deleteMenuItem = (rid, id) => deleteDoc(doc(menuCol(rid), id))

export function placeOrder(rid, { table, lines, note, customerUid, name }) {
  const items = lines.map(l => ({ id: l.id, name: l.name, price: l.price, qty: l.qty }))
  const total = items.reduce((s, l) => s + l.price * l.qty, 0)
  return addDoc(ordersCol(rid), {
    table, items, total, note: (note || '').slice(0, 200), name: (name || '').slice(0, 40),
    status: 'new', customerUid, createdAt: serverTimestamp(),
  })
}

export const watchOrder = (rid, oid, cb, onErr) =>
  onSnapshot(doc(ordersCol(rid), oid), s => cb(s.exists() ? { id: s.id, ...s.data() } : null), onErr)

// Today's orders, newest last. Used by the kitchen board and the owner's insights.
export const watchTodayOrders = (rid, cb, onErr) =>
  onSnapshot(
    query(ordersCol(rid), where('createdAt', '>=', Timestamp.fromDate(startOfToday())), orderBy('createdAt', 'asc')),
    { includeMetadataChanges: false },
    s => cb(s.docs.map(d => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) }))),
    onErr,
  )

const STAMP = { cooking: 'cookingAt', ready: 'readyAt', served: 'servedAt' }
export const setOrderStatus = (rid, oid, status) =>
  updateDoc(doc(ordersCol(rid), oid), { status, [STAMP[status]]: serverTimestamp() })

export async function clearTodayOrders(rid) {
  const s = await getDocs(query(ordersCol(rid), where('createdAt', '>=', Timestamp.fromDate(startOfToday()))))
  const batch = writeBatch(db)
  s.docs.forEach(d => batch.delete(d.ref))
  await batch.commit()
}

// "Simulate a rush": a few orders from random tables so the board fills up
// without needing a second phone.
export async function simulateRush(rid, menu, tables, uid, count = 4) {
  const avail = menu.filter(m => m.available)
  const names = ['Ayesha', 'Bilal', 'Sara', 'Usman', 'Hira', 'Zain', 'Maryam', 'Omar']
  const notes = ['', '', 'Less spicy please', '', 'No onions', 'Please bring it all together', '']
  for (let i = 0; i < count; i++) {
    const n = 1 + Math.floor(Math.random() * 3)
    const picked = [...avail].sort(() => Math.random() - 0.5).slice(0, n)
    const lines = picked.map(p => ({ ...p, qty: 1 + Math.floor(Math.random() * 2) }))
    await placeOrder(rid, {
      table: 1 + Math.floor(Math.random() * tables),
      lines,
      note: notes[Math.floor(Math.random() * notes.length)],
      name: names[Math.floor(Math.random() * names.length)],
      customerUid: uid,
    })
  }
}

export const money = (n, cur = 'Rs') => `${cur} ${Math.round(n).toLocaleString('en-PK')}`
export const toDate = t => (t?.toDate ? t.toDate() : t instanceof Date ? t : null)
