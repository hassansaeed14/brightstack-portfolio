// MIRRORA's saved data: custom profiles and populations. Kept in this browser (localStorage) so each
// visitor has their own lab; built-in templates always come from model.js and can't be changed.
import { useSyncExternalStore } from 'react'
import { TEMPLATES, cleanParams } from './model.js'

const KEY = 'mirrora:v1'
const empty = () => ({ profiles: [], populations: [], sessions: [], experiments: [], reports: [] })

function read() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY))
    if (d && Array.isArray(d.profiles) && Array.isArray(d.populations)) return { sessions: [], experiments: [], reports: [], ...d }
  } catch { /* unreadable or private mode */ }
  return empty()
}

let state = read()
const subs = new Set()
function commit(next) {
  state = next
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* storage full or blocked */ }
  subs.forEach(f => f())
}
addEventListener('storage', e => { if (e.key === KEY) { state = read(); subs.forEach(f => f()) } })

export function useLab() {
  return useSyncExternalStore(fn => { subs.add(fn); return () => subs.delete(fn) }, () => state)
}

const uid = p => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
const BUILT_IN = TEMPLATES.map(t => ({ ...t, builtIn: true }))

export const allProfiles = s => [...BUILT_IN, ...s.profiles]

// Profiles
export function saveProfile({ id, name, note, params }) {
  const clean = { name: String(name || '').trim().slice(0, 60) || 'Untitled profile', note: String(note || '').trim().slice(0, 200), params: cleanParams(params) }
  if (id && state.profiles.some(p => p.id === id)) {
    commit({ ...state, profiles: state.profiles.map(p => p.id === id ? { ...p, ...clean, updatedAt: Date.now() } : p) })
    return id
  }
  const nid = uid('p')
  commit({ ...state, profiles: [...state.profiles, { id: nid, ...clean, createdAt: Date.now() }] })
  return nid
}

export function duplicateProfile(src) {
  return saveProfile({ name: `${src.name} (copy)`, note: src.note, params: src.params })
}

// Deleting a profile also removes it from any population mix that used it.
export function deleteProfile(id) {
  commit({
    ...state,
    profiles: state.profiles.filter(p => p.id !== id),
    populations: state.populations.map(pop => ({ ...pop, mix: pop.mix.filter(m => m.profileId !== id) })),
  })
}

// Populations
export function savePopulation(pop) {
  const clean = {
    name: String(pop.name || '').trim().slice(0, 60) || 'Untitled population',
    size: Math.min(50, Math.max(1, Math.round(Number(pop.size)) || 10)),
    seed: Math.max(1, Math.round(Number(pop.seed)) || 1),
    variation: Math.min(2, Math.max(0, Math.round(Number(pop.variation)) || 0)),
    mix: (pop.mix || []).filter(m => m.weight > 0).map(m => ({ profileId: m.profileId, weight: Math.min(100, Math.max(0, Math.round(m.weight))) })),
  }
  if (pop.id && state.populations.some(p => p.id === pop.id)) {
    commit({ ...state, populations: state.populations.map(p => p.id === pop.id ? { ...p, ...clean, updatedAt: Date.now() } : p) })
    return pop.id
  }
  const nid = uid('pop')
  commit({ ...state, populations: [...state.populations, { id: nid, ...clean, createdAt: Date.now() }] })
  return nid
}

export const deletePopulation = id => commit({ ...state, populations: state.populations.filter(p => p.id !== id) })
export const duplicatePopulation = p => savePopulation({ ...p, id: undefined, name: `${p.name} (copy)` })

// Sessions: one synthetic user's run through a task, with every recorded step. Newest first, last 400 kept.
export function saveSession(session) {
  const id = uid('s')
  commit({ ...state, sessions: [{ id, ...session, savedAt: Date.now() }, ...state.sessions].slice(0, 400) })
  return id
}
export const deleteSession = id => commit({ ...state, sessions: state.sessions.filter(s => s.id !== id) })
export const clearSessions = () => commit({ ...state, sessions: [] })

// Experiments: a task, a population and a question. Each time it runs, the run keeps a compact
// result per synthetic user (so its numbers survive even if old sessions are cleared).
export function saveExperiment(ex) {
  const clean = {
    name: String(ex.name || '').trim().slice(0, 80) || 'Untitled experiment',
    question: String(ex.question || '').trim().slice(0, 300),
    taskId: ex.taskId, populationId: ex.populationId,
    timeLimit: Math.max(0, Math.min(3600, Math.round(Number(ex.timeLimit)) || 0)),
  }
  if (ex.id && state.experiments.some(e => e.id === ex.id)) {
    commit({ ...state, experiments: state.experiments.map(e => e.id === ex.id ? { ...e, ...clean, updatedAt: Date.now() } : e) })
    return ex.id
  }
  const id = uid('x')
  commit({ ...state, experiments: [{ id, ...clean, runs: [], createdAt: Date.now() }, ...state.experiments] })
  return id
}
export const deleteExperiment = id => commit({ ...state, experiments: state.experiments.filter(e => e.id !== id) })
export function startRun(expId, run) {
  commit({ ...state, experiments: state.experiments.map(e => e.id === expId ? { ...e, runs: [...e.runs, run] } : e) })
}
export function updateRun(expId, runId, patch) {
  commit({ ...state, experiments: state.experiments.map(e => e.id !== expId ? e : { ...e, runs: e.runs.map(r => r.id === runId ? { ...r, ...(typeof patch === 'function' ? patch(r) : patch) } : r) }) })
}
export const newId = uid

// Reports are snapshots: written once from a run, so later runs or cleared sessions don't change them.
export function saveReport(report) {
  const id = uid('rep')
  commit({ ...state, reports: [{ id, ...report, createdAt: Date.now() }, ...state.reports] })
  return id
}
export const deleteReport = id => commit({ ...state, reports: state.reports.filter(r => r.id !== id) })
export const sessionsForRun = (lab, run) => run.results.map(r => lab.sessions.find(s => s.id === r.sessionId)).filter(Boolean)

export function resetLab() { commit(empty()) }
