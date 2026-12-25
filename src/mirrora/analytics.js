// MIRRORA analysis. Everything here is computed from recorded sessions, and every finding keeps
// the session ids and step numbers it came from. Methods are simple on purpose so they can be
// explained and checked: k-means for behaviour groups, median/MAD for unusual sessions.
import { rng } from './model.js'
import { median } from './summary.js'

export const FEATURES = [
  ['seconds', 'time taken'],
  ['actions', 'actions'],
  ['scrolls', 'scrolling'],
  ['trouble', 'retries and errors'],
  ['detours', 'detours'],
]

export function features(s) {
  const c = k => s.events.filter(e => (Array.isArray(k) ? k.includes(e.kind) : e.kind === k)).length
  return { seconds: s.seconds, actions: s.actions, scrolls: c('scroll'), trouble: c(['retry', 'no-response', 'error', 'blocked']), detours: c('detour') }
}

// Which steps each user reached and finished, and the simulated time spent on each step.
export function funnel(task, sessions) {
  const rows = task.steps.map((st, i) => ({ id: st.id, say: st.say, index: i, reached: 0, finished: 0, gaveUpHere: [], times: [] }))
  for (const s of sessions) {
    const goals = new Set(s.events.filter(e => e.kind === 'goal').map(e => e.step))
    const spent = {}
    let cur = null, last = 0
    for (const e of s.events) {
      if (cur) spent[cur] = (spent[cur] || 0) + (e.t - last)
      if (e.kind === 'goal') cur = e.step
      last = e.t
    }
    rows.forEach((r, i) => {
      if (!goals.has(r.id)) return
      r.reached++
      const nextReached = i + 1 < rows.length ? goals.has(rows[i + 1].id) : s.outcome === 'completed'
      if (nextReached) r.finished++
      else if (s.outcome !== 'completed') {
        const ev = [...s.events].reverse().find(e => e.step === r.id)
        r.gaveUpHere.push({ sessionId: s.id, memberId: s.memberId, profile: s.profileName, at: ev?.n, outcome: s.outcome, reason: s.reason })
      }
      if (spent[r.id] != null) r.times.push(spent[r.id])
    })
  }
  return rows.map(r => ({ ...r, medianTime: median(r.times) }))
}

export function byProfile(results) {
  const groups = {}
  for (const r of results.filter(x => x.outcome)) {
    const g = groups[r.profileName] = groups[r.profileName] || { profile: r.profileName, n: 0, completed: 0, times: [] }
    g.n++
    if (r.outcome === 'completed') { g.completed++; g.times.push(r.seconds) }
  }
  return Object.values(groups).map(g => ({ ...g, rate: g.completed / g.n, medianTime: median(g.times) })).sort((a, b) => a.rate - b.rate || b.n - a.n)
}

// ---------- behaviour groups (k-means on standardised features) ----------
function standardise(rows) {
  const keys = FEATURES.map(f => f[0])
  const stats = keys.map(k => {
    const xs = rows.map(r => r[k])
    const mean = xs.reduce((a, b) => a + b, 0) / xs.length
    const sd = Math.sqrt(xs.reduce((a, b) => a + (b - mean) ** 2, 0) / xs.length) || 1
    return { k, mean, sd }
  })
  return { points: rows.map(r => stats.map(s => (r[s.k] - s.mean) / s.sd)), stats }
}
const dist = (a, b) => Math.sqrt(a.reduce((s, x, i) => s + (x - b[i]) ** 2, 0))

export function kmeans(points, k, seed = 1) {
  const rand = rng(seed)
  const centres = [points[Math.floor(rand() * points.length)]]
  while (centres.length < k) {
    const d2 = points.map(p => Math.min(...centres.map(c => dist(p, c) ** 2)))
    const total = d2.reduce((a, b) => a + b, 0)
    if (!total) { centres.push(points[centres.length % points.length]); continue }
    let r = rand() * total, i = 0
    while ((r -= d2[i]) > 0 && i < points.length - 1) i++
    centres.push(points[i])
  }
  let labels = new Array(points.length).fill(0)
  for (let it = 0; it < 50; it++) {
    const next = points.map(p => centres.reduce((best, c, j) => (dist(p, c) < dist(p, centres[best]) ? j : best), 0))
    const moved = next.some((l, i) => l !== labels[i])
    labels = next
    for (let j = 0; j < k; j++) {
      const mine = points.filter((_, i) => labels[i] === j)
      if (mine.length) centres[j] = mine[0].map((_, d) => mine.reduce((s, p) => s + p[d], 0) / mine.length)
    }
    if (!moved && it > 0) break
  }
  return { labels, centres }
}

export function silhouette(points, labels) {
  const ks = [...new Set(labels)]
  if (ks.length < 2) return 0
  const s = points.map((p, i) => {
    const own = points.filter((_, j) => j !== i && labels[j] === labels[i])
    if (!own.length) return 0
    const a = own.reduce((t, q) => t + dist(p, q), 0) / own.length
    const b = Math.min(...ks.filter(k => k !== labels[i]).map(k => {
      const other = points.filter((_, j) => labels[j] === k)
      return other.reduce((t, q) => t + dist(p, q), 0) / other.length
    }))
    return (b - a) / Math.max(a, b)
  })
  return s.reduce((a, b) => a + b, 0) / s.length
}

const DESCRIBE = { seconds: ['slower', 'quicker'], actions: ['more actions', 'fewer actions'], scrolls: ['more scrolling', 'less scrolling'], trouble: ['more retries and errors', 'fewer retries and errors'], detours: ['more detours', 'fewer detours'] }

export function clusters(sessions, seed = 1) {
  if (sessions.length < 6) return { ok: false, reason: 'Behaviour groups need at least 6 finished sessions.' }
  const rows = sessions.map(features)
  const { points, stats } = standardise(rows)
  if (stats.every(s => s.sd === 1 && rows.every(r => r[s.k] === s.mean))) return { ok: false, reason: 'Every session behaved the same, so there are no groups to find.' }
  let best = null
  for (let k = 2; k <= Math.min(4, sessions.length - 1); k++) {
    const res = kmeans(points, k, seed)
    const score = silhouette(points, res.labels)
    if (!best || score > best.score + 0.02) best = { k, score, ...res }
  }
  const groups = best.centres.map((c, j) => {
    const members = sessions.filter((_, i) => best.labels[i] === j)
    const traits = c.map((z, d) => [FEATURES[d][0], z]).filter(([, z]) => Math.abs(z) >= 0.6).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
    const words = traits.slice(0, 3).map(([k, z]) => DESCRIBE[k][z > 0 ? 0 : 1])
    const raw = FEATURES.map(([k]) => median(members.map(m => features(m)[k])))
    return { id: j, size: members.length, traits: words, label: label(traits), members: members.map(m => ({ sessionId: m.id, memberId: m.memberId, profile: m.profileName, outcome: m.outcome })), medians: Object.fromEntries(FEATURES.map(([k], d) => [k, raw[d]])) }
  }).filter(g => g.size).sort((a, b) => b.size - a.size)
  return { ok: true, k: best.k, silhouette: best.score, groups }
}

function label(traits) {
  const t = Object.fromEntries(traits)
  if (t.trouble > 0.6) return 'Ran into problems'
  if (t.detours > 0.6) return 'Wandered before acting'
  if (t.scrolls > 0.6 && t.seconds > 0.6) return 'Searched the page for a long time'
  if (t.seconds > 0.6) return 'Slow and careful'
  if (t.seconds < -0.6 && t.actions < -0.6) return 'Fast and direct'
  if (t.seconds < -0.6) return 'Quick'
  return 'Typical'
}

// ---------- unusual sessions (robust z-score: median and MAD) ----------
export function unusual(sessions, threshold = 3.5) {
  if (sessions.length < 5) return []
  const rows = sessions.map(features)
  const flags = []
  for (const [k, name] of FEATURES) {
    const xs = rows.map(r => r[k])
    const med = median(xs)
    const mad = median(xs.map(x => Math.abs(x - med)))
    if (!mad) continue
    rows.forEach((r, i) => {
      const z = 0.6745 * (r[k] - med) / mad
      if (Math.abs(z) > threshold) {
        flags.push({ sessionId: sessions[i].id, memberId: sessions[i].memberId, profile: sessions[i].profileName, feature: k, value: r[k], median: med, z,
          text: med > 0 ? `${name}: ${r[k]} against a median of ${med} (${(r[k] / med).toFixed(1)}×)` : `${name}: ${r[k]} where most had ${med}` })
      }
    })
  }
  return flags.sort((a, b) => Math.abs(b.z) - Math.abs(a.z))
}

// ---------- comparison between two runs ----------
export function compare(a, b) {
  const d = (x, y) => (x == null || y == null ? null : x - y)
  return { completionRate: d(a.completionRate, b.completionRate), medianSeconds: d(a.medianSeconds, b.medianSeconds), abandoned: d(a.abandoned, b.abandoned), failed: d(a.failed, b.failed) }
}

// ---------- findings: observation, evidence, possible cause, recommendation ----------
const CAUSE = {
  keyboard: ['A control is built from an element that can’t take keyboard focus (for example a clickable div or span).', 'Use a real button or link for every action, and check the whole flow with only the Tab and Enter keys.'],
  'no-response': ['A control gives no visible feedback when pressed, or doesn’t work.', 'Make every button do something visible straight away: open, change, or show a message.'],
  'form-error': ['The form rejects input it could accept or explain earlier, such as phone numbers in another format.', 'Show the expected format next to the field before submission, and accept common variations.'],
  'not-found': ['The next thing the user needed was hard to find from where they were, or below where they looked.', 'Keep the next step on screen or close by, for example a sticky button or a clear link after each choice.'],
  disabled: ['A control was disabled with no explanation of what was missing.', 'Say what is still needed next to a disabled button, or enable it and explain on press.'],
  'weak-match': ['The control the user expected wasn’t labelled the way they looked for it, or wasn’t visible on their screen.', 'Check the label and visibility of this control on every screen size.'],
  'no-search': ['Users who search first found no search box.', 'If the site has more than a few items, add search, or make the menu sections easy to scan.'],
  'no-confirmation': ['The site didn’t confirm the action, or confirmed something different from what was asked.', 'Show a clear confirmation that repeats what was done.'],
  timeout: ['The task can be done, but takes longer than the limit set for this study.', 'Remove steps or reading between the start and the goal, then run the experiment again.'],
  dialog: ['The site interrupts with a pop-up message.', 'Show messages in the page rather than in browser pop-ups.'],
}
const TYPE_TITLE = {
  keyboard: 'Keyboard users were blocked', 'no-response': 'A control gave no response', 'form-error': 'Users hit a form error', 'not-found': 'Users gave up looking for the next step',
  disabled: 'A needed control was disabled', 'weak-match': 'Users clicked a near match instead', 'no-search': 'No search for users who search first',
  'no-confirmation': 'No confirmation at the end', timeout: 'Users took longer than the time limit', dialog: 'A pop-up interrupted users',
}

export function findings(task, run, sessions) {
  const out = []
  const total = run.results.filter(r => r.outcome).length
  const bySession = Object.fromEntries(sessions.map(s => [s.id, s]))
  const types = {}
  for (const r of run.results.filter(x => x.outcome)) {
    const s = bySession[r.sessionId]
    const list = s ? s.issues : r.issueTypes.map(type => ({ type }))
    const seen = new Set()
    for (const iss of list) {
      if (seen.has(iss.type)) continue
      seen.add(iss.type)
      const t = types[iss.type] = types[iss.type] || { users: [], details: new Set(), evidence: [], steps: new Set() }
      t.users.push(r.profileName)
      if (iss.detail) t.details.add(iss.detail)
      if (iss.step) t.steps.add(iss.step)
      t.evidence.push({ sessionId: r.sessionId, memberId: r.memberId, profile: r.profileName, step: iss.at ?? null, available: !!s })
    }
  }
  for (const [type, t] of Object.entries(types)) {
    const n = t.evidence.length
    const stepNames = [...t.steps].map(id => task.steps.find(s => s.id === id)?.say).filter(Boolean)
    const profiles = countBy(t.users)
    out.push({
      id: type, kind: type, severity: n / total >= 0.25 ? 'high' : n / total >= 0.1 ? 'medium' : 'low',
      title: TYPE_TITLE[type] || type,
      observation: `${n} of ${total} users (${Math.round(n / total * 100)}%)${stepNames.length ? ` at “${stepNames.join('”, “')}”` : ''}. Profiles: ${profiles}.${t.details.size ? ` What was recorded: “${[...t.details].slice(0, 2).join('”; “')}”.` : ''}`,
      evidence: t.evidence,
      cause: CAUSE[type]?.[0] || '',
      recommendation: CAUSE[type]?.[1] || '',
    })
  }
  // Large gaps between profiles
  const prof = byProfile(run.results)
  const solid = prof.filter(p => p.n >= 2)
  if (solid.length >= 2) {
    const lo = solid[0], hi = solid[solid.length - 1]
    if (hi.rate - lo.rate >= 0.3) {
      out.push({
        id: 'profile-gap', kind: 'gap', severity: 'medium',
        title: `${lo.profile}: fewer completed than ${hi.profile}`,
        observation: `${Math.round(lo.rate * 100)}% of the ${lo.profile} group completed (${lo.completed} of ${lo.n}), against ${Math.round(hi.rate * 100)}% of the ${hi.profile} group (${hi.completed} of ${hi.n}).`,
        evidence: run.results.filter(r => r.profileName === lo.profile && r.outcome !== 'completed').map(r => ({ sessionId: r.sessionId, memberId: r.memberId, profile: r.profileName, step: null, available: !!bySession[r.sessionId] })),
        cause: 'Something in the flow suits one kind of user and not the other; the other findings show which steps.',
        recommendation: `After a change, run the experiment again with only ${lo.profile} users, and compare.`,
      })
    }
  }
  const order = { high: 0, medium: 1, low: 2 }
  return out.sort((a, b) => order[a.severity] - order[b.severity] || b.evidence.length - a.evidence.length)
}

function countBy(xs) {
  const c = {}
  xs.forEach(x => { c[x] = (c[x] || 0) + 1 })
  return Object.entries(c).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ×${n}`).join(', ')
}

export function resultsCsv(run) {
  const head = ['user', 'profile', 'device', 'outcome', 'reason', 'simulated_seconds', 'actions', 'issues', 'session_id']
  const esc = v => `"${String(v ?? '').replace(/"/g, '""')}"`
  return [head.join(','), ...run.results.map(r => [r.memberId, r.profileName, r.device, r.outcome, r.reason, r.seconds, r.actions, r.issueTypes.join(' '), r.sessionId].map(esc).join(','))].join('\n')
}
