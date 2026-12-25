// MIRRORA's saved data: custom profiles and populations. Kept in this browser (localStorage) so each
// visitor has their own lab; built-in templates always come from model.js and can't be changed.
import { useSyncExternalStore } from 'react'
import { TEMPLATES, cleanParams } from './model.js'

const KEY = 'mirrora:v1'
const empty = () => ({ profiles: [], populations: [] })

function read() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY))
    if (d && Array.isArray(d.profiles) && Array.isArray(d.populations)) return d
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

export function resetLab() { commit(empty()) }
