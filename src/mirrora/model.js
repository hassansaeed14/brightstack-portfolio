// Synthetic user model. Every parameter here is a simulation setting that the browser engine
// (build step 3) reads to decide how a synthetic user acts. None of them is a measurement of a real person.

export const PARAMS = [
  { key: 'experience', label: 'Experience', type: 'choice', options: ['beginner', 'intermediate', 'advanced'],
    help: 'Beginners read labels before acting and take longer to find things. Advanced users go straight for search and shortcuts.' },
  { key: 'device', label: 'Device', type: 'choice', options: ['desktop', 'mobile'],
    help: 'Mobile users browse at phone width, so menus may be collapsed and buttons stack.' },
  { key: 'navigation', label: 'How they find things', type: 'choice', options: ['search', 'menus', 'scan'],
    help: 'Search: look for a search box first. Menus: use navigation and section links. Scan: scroll the page and read.' },
  { key: 'decision', label: 'How they choose', type: 'choice', options: ['first-match', 'compare', 'cheapest'],
    help: 'First match: take the first item that fits the task. Compare: look at several before choosing. Cheapest: pick the lowest price that fits.' },
  { key: 'patience', label: 'Patience', type: 'range', min: 1, max: 10,
    help: 'How many actions they will try without getting closer to the goal before they give up.' },
  { key: 'readsDetail', label: 'Reads details', type: 'range', min: 0, max: 10,
    help: 'How often they open or read descriptions, notes and fine print before acting.' },
  { key: 'priceSensitivity', label: 'Price sensitivity', type: 'range', min: 0, max: 10,
    help: 'How much price affects their choice when several items fit the task.' },
  { key: 'goalFocus', label: 'Goal focus', type: 'range', min: 0, max: 10,
    help: 'High: stick to the task. Low: wander and explore other parts of the site first.' },
  { key: 'retries', label: 'Retries after an error', type: 'range', min: 0, max: 5,
    help: 'How many times they repeat an action that did nothing (a dead button, a failed form) before trying something else.' },
  { key: 'access', label: 'Accessibility needs', type: 'choice', options: ['none', 'keyboard-only', 'low-vision', 'reduced-motion'],
    help: 'Keyboard only: no mouse, Tab and Enter. Low vision: page zoomed to 200%. Reduced motion: animations turned off.' },
]

const P = (o) => ({ experience: 'intermediate', device: 'desktop', navigation: 'menus', decision: 'first-match', patience: 6, readsDetail: 5, priceSensitivity: 5, goalFocus: 7, retries: 2, access: 'none', ...o })

export const TEMPLATES = [
  { id: 't-first-time', name: 'First-time visitor', note: 'Has never seen the site. Reads labels, uses menus, moderately patient.',
    params: P({ experience: 'beginner', navigation: 'menus', readsDetail: 7, patience: 6, goalFocus: 6 }) },
  { id: 't-experienced', name: 'Experienced user', note: 'Knows sites like this. Searches first and moves fast.',
    params: P({ experience: 'advanced', navigation: 'search', readsDetail: 2, patience: 7, goalFocus: 9 }) },
  { id: 't-impatient', name: 'Impatient shopper', note: 'Gives up quickly if the next step isn’t obvious.',
    params: P({ patience: 2, readsDetail: 1, retries: 0, goalFocus: 9 }) },
  { id: 't-price', name: 'Price-conscious customer', note: 'Compares prices and picks the cheapest option that fits.',
    params: P({ decision: 'cheapest', priceSensitivity: 10, readsDetail: 6 }) },
  { id: 't-researcher', name: 'Detail-oriented researcher', note: 'Reads everything and compares before deciding.',
    params: P({ decision: 'compare', readsDetail: 10, patience: 9, goalFocus: 6, navigation: 'scan' }) },
  { id: 't-security', name: 'Security-conscious visitor', note: 'Reads terms and notes, hesitates before entering details.',
    params: P({ readsDetail: 9, patience: 5, retries: 1 }) },
  { id: 't-mobile', name: 'Mobile-first user', note: 'On a phone, scrolls rather than using menus.',
    params: P({ device: 'mobile', navigation: 'scan', patience: 5, readsDetail: 3 }) },
  { id: 't-access', name: 'Keyboard-only user', note: 'Uses Tab and Enter only. Finds anything a mouse-only control blocks.',
    params: P({ access: 'keyboard-only', patience: 7, readsDetail: 5 }) },
  { id: 't-goal', name: 'Goal-oriented user', note: 'Knows exactly what they want and takes the shortest path.',
    params: P({ experience: 'advanced', navigation: 'search', goalFocus: 10, readsDetail: 1 }) },
  { id: 't-explorer', name: 'Exploratory user', note: 'Browses around before getting to the task.',
    params: P({ navigation: 'scan', goalFocus: 2, patience: 8, readsDetail: 6, decision: 'compare' }) },
]

// Clamp and fill a parameter set so stored or edited data is always valid.
export function cleanParams(p = {}) {
  const out = {}
  for (const d of PARAMS) {
    const v = p[d.key]
    if (d.type === 'choice') out[d.key] = d.options.includes(v) ? v : TEMPLATES[0].params[d.key]
    else {
      const n = Math.round(Number(v))
      out[d.key] = Number.isFinite(n) ? Math.min(d.max, Math.max(d.min, n)) : TEMPLATES[0].params[d.key]
    }
  }
  return out
}

// Seeded random numbers (mulberry32), so the same population settings always generate the same users.
export function rng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Split `size` users across the mix by largest remainder, so counts always add up to size.
export function allocate(size, mix) {
  const total = mix.reduce((s, m) => s + m.weight, 0)
  if (!total) return mix.map(m => ({ ...m, count: 0 }))
  const raw = mix.map(m => ({ ...m, exact: (m.weight / total) * size }))
  raw.forEach(r => { r.count = Math.floor(r.exact) })
  let left = size - raw.reduce((s, r) => s + r.count, 0)
  ;[...raw].sort((a, b) => (b.exact - b.count) - (a.exact - a.count)).forEach(r => { if (left > 0) { r.count++; left-- } })
  return raw.map(({ exact, ...r }) => r)
}

// Members of a population: each one starts from its profile and gets a small seeded variation
// (±1 on the 0–10 settings), so a population isn't twenty identical copies.
export function generateMembers(population, profiles) {
  const rand = rng(population.seed)
  const members = []
  let n = 0
  for (const part of allocate(population.size, population.mix)) {
    const prof = profiles.find(p => p.id === part.profileId)
    if (!prof) continue
    for (let i = 0; i < part.count; i++) {
      const params = { ...prof.params }
      for (const d of PARAMS) {
        if (d.type !== 'range' || population.variation === 0) continue
        const jitter = Math.round((rand() * 2 - 1) * population.variation)
        params[d.key] = Math.min(d.max, Math.max(d.min, params[d.key] + jitter))
      }
      n++
      members.push({ id: `SU-${String(n).padStart(3, '0')}`, profileId: prof.id, profileName: prof.name, params })
    }
  }
  return members
}
