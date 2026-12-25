import { useEffect, useMemo, useRef, useState } from 'react'
import { allocate, generateMembers } from '../model.js'
import { useLab, allProfiles, savePopulation, deletePopulation, duplicatePopulation } from '../store.js'

const go = h => { location.hash = h }
const COLORS = ['#0b7f85', '#d08a1a', '#5a6fd6', '#b3261e', '#2e7d4f', '#8a4fb3', '#3d8fc4', '#c2577b', '#6b7a2a', '#55666b']

function MixBar({ parts, profiles }) {
  const total = parts.reduce((s, p) => s + p.count, 0) || 1
  return (
    <div className="mixbar" role="img" aria-label={parts.map(p => `${p.count} ${profiles.find(x => x.id === p.profileId)?.name || 'unknown'}`).join(', ')}>
      {parts.filter(p => p.count).map((p, i) => <i key={p.profileId} style={{ width: `${p.count / total * 100}%`, background: COLORS[i % COLORS.length] }} />)}
    </div>
  )
}

export default function Populations({ parts }) {
  const lab = useLab()
  const profiles = allProfiles(lab)
  const [mode, id] = parts
  if (mode === 'new') return <Builder key="new" pop={null} profiles={profiles} />
  if (mode === 'edit') {
    const pop = lab.populations.find(p => p.id === id)
    return pop ? <Builder key={id} pop={pop} profiles={profiles} /> : <Missing />
  }
  if (mode) {
    const pop = lab.populations.find(p => p.id === mode)
    return pop ? <Detail pop={pop} profiles={profiles} /> : <Missing />
  }
  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Populations</h1>
          <p className="lead">A population is a group of synthetic users built from a mix of profiles. Experiments run a whole population through the same task.</p>
        </div>
        <a className="btn" href="#/populations/new">New population</a>
      </header>
      {lab.populations.length === 0 ? (
        <p className="empty">No populations yet. Press “New population” and choose a mix of profiles, for example half first-time visitors and half mobile-first users.</p>
      ) : (
        <ul className="pop-list">
          {lab.populations.map(p => {
            const parts = allocate(p.size, p.mix)
            return (
              <li key={p.id} className="card pop-row">
                <div className="pop-main">
                  <h3><a href={`#/populations/${p.id}`}>{p.name}</a></h3>
                  <p className="muted">{p.size} synthetic users · {p.mix.length} {p.mix.length === 1 ? 'profile' : 'profiles'}</p>
                  <MixBar parts={parts} profiles={profiles} />
                </div>
                <div className="card-acts">
                  <a className="btn-sm" href={`#/populations/edit/${p.id}`}>Edit</a>
                  <button className="btn-sm ghost" onClick={() => duplicatePopulation(p)}>Duplicate</button>
                  <button className="btn-sm ghost danger" onClick={() => { if (confirm(`Delete “${p.name}”?`)) deletePopulation(p.id) }}>Delete</button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

function Missing() {
  return <div className="page"><h1>Population not found</h1><p className="lead">It may have been deleted.</p><a className="btn" href="#/populations">All populations</a></div>
}

function Builder({ pop, profiles }) {
  const [name, setName] = useState(pop?.name || '')
  const [size, setSize] = useState(pop?.size || 20)
  const [seed, setSeed] = useState(pop?.seed || 1 + Math.floor(Math.random() * 99999))
  const [variation, setVariation] = useState(pop?.variation ?? 1)
  const [mix, setMix] = useState(pop?.mix?.length ? pop.mix : [{ profileId: 't-first-time', weight: 50 }, { profileId: 't-mobile', weight: 50 }])
  const [err, setErr] = useState('')
  const h1 = useRef(null)
  useEffect(() => { h1.current?.focus() }, [])

  const draft = { name, size, seed, variation, mix: mix.filter(m => m.weight > 0) }
  const parts = allocate(size, draft.mix)
  const members = useMemo(() => generateMembers(draft, profiles), [size, seed, variation, JSON.stringify(mix), profiles])
  const totalWeight = mix.reduce((s, m) => s + (m.weight || 0), 0)
  const unused = profiles.filter(p => !mix.some(m => m.profileId === p.id))

  return (
    <form className="page" onSubmit={e => {
      e.preventDefault()
      if (!name.trim()) { setErr('Give the population a name.'); return }
      if (!draft.mix.length) { setErr('Add at least one profile with a share above 0.'); return }
      const id = savePopulation({ ...draft, id: pop?.id })
      go(`#/populations/${id}`)
    }}>
      <header className="page-head">
        <div>
          <a className="back" href="#/populations">Populations</a>
          <h1 tabIndex={-1} ref={h1}>{pop ? `Edit ${pop.name}` : 'New population'}</h1>
        </div>
      </header>

      <div className="form-grid">
        <label className="field">
          <span>Name</span>
          <input value={name} maxLength={60} onChange={e => { setName(e.target.value); setErr('') }} placeholder="e.g. Lunch rush customers" />
        </label>
        <div className="field">
          <label htmlFor="size">Synthetic users <output htmlFor="size">{size}</output></label>
          <input id="size" type="range" min="1" max="50" value={size} onChange={e => setSize(Number(e.target.value))} />
        </div>
      </div>

      <h2 className="sec-h">Mix</h2>
      <p className="help">Shares don’t have to add up to 100: they’re turned into whole users, and the counts below always add up to {size}.</p>
      <div className="mix-rows">
        {mix.map((m, i) => (
          <div key={i} className="mix-row">
            <label className="sr" htmlFor={`mp-${i}`}>Profile {i + 1}</label>
            <select id={`mp-${i}`} value={m.profileId} onChange={e => setMix(mix.map((x, j) => j === i ? { ...x, profileId: e.target.value } : x))}>
              {profiles.filter(p => p.id === m.profileId || !mix.some(x => x.profileId === p.id)).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <label className="sr" htmlFor={`mw-${i}`}>Share for profile {i + 1}</label>
            <input id={`mw-${i}`} type="number" min="0" max="100" value={m.weight} onChange={e => setMix(mix.map((x, j) => j === i ? { ...x, weight: Math.max(0, Math.min(100, Number(e.target.value) || 0)) } : x))} />
            <span className="pct" aria-hidden="true">%</span>
            <span className="alloc">{parts.find(p => p.profileId === m.profileId)?.count ?? 0} users</span>
            <button type="button" className="btn-sm ghost" onClick={() => setMix(mix.filter((_, j) => j !== i))} aria-label={`Remove ${profiles.find(p => p.id === m.profileId)?.name}`}>Remove</button>
          </div>
        ))}
      </div>
      {unused.length > 0 && <button type="button" className="btn-sm" onClick={() => setMix([...mix, { profileId: unused[0].id, weight: 25 }])}>Add a profile</button>}
      {totalWeight === 0 && <p className="err">Every share is 0, so nobody would be generated.</p>}
      <MixBar parts={parts} profiles={profiles} />

      <details className="advanced">
        <summary>Variation and seed</summary>
        <div className="form-grid">
          <fieldset className="param">
            <legend>Variation between users of the same profile</legend>
            <div className="seg">
              {[[0, 'None'], [1, 'Small (±1)'], [2, 'Larger (±2)']].map(([v, l]) => (
                <label key={v} className={variation === v ? 'on' : ''}><input type="radio" name="var" checked={variation === v} onChange={() => setVariation(v)} />{l}</label>
              ))}
            </div>
            <p className="help">Nudges each user’s 0–10 settings a little so a population isn’t identical copies.</p>
          </fieldset>
          <div className="field">
            <label htmlFor="seed">Seed</label>
            <div className="seed-row">
              <input id="seed" type="number" min="1" value={seed} onChange={e => setSeed(Math.max(1, Number(e.target.value) || 1))} />
              <button type="button" className="btn-sm ghost" onClick={() => setSeed(1 + Math.floor(Math.random() * 99999))}>New seed</button>
            </div>
            <p className="help">The same seed and mix always produce the same users, so an experiment can be repeated exactly.</p>
          </div>
        </div>
      </details>

      {err && <p className="err" role="alert">{err}</p>}
      <div className="form-acts">
        <button className="btn" type="submit">{pop ? 'Save population' : 'Create population'}</button>
        <a className="btn-sm ghost" href="#/populations">Cancel</a>
      </div>

      <h2 className="sec-h">Preview <span className="count">{members.length}</span></h2>
      <MemberTable members={members.slice(0, 12)} />
      {members.length > 12 && <p className="muted">…and {members.length - 12} more.</p>}
    </form>
  )
}

function MemberTable({ members }) {
  return (
    <div className="table-wrap">
      <table className="members">
        <thead><tr><th>User</th><th>Profile</th><th>Device</th><th>Finds things by</th><th className="num">Patience</th><th className="num">Reads details</th><th className="num">Goal focus</th><th>Access</th></tr></thead>
        <tbody>
          {members.map(m => (
            <tr key={m.id}>
              <td className="mono">{m.id}</td><td>{m.profileName}</td><td>{m.params.device}</td><td>{m.params.navigation}</td>
              <td className="num">{m.params.patience}</td><td className="num">{m.params.readsDetail}</td><td className="num">{m.params.goalFocus}</td><td>{m.params.access}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Detail({ pop, profiles }) {
  const members = useMemo(() => generateMembers(pop, profiles), [pop, profiles])
  const parts = allocate(pop.size, pop.mix)
  const exportJson = () => {
    const data = { population: pop, profiles: profiles.filter(p => pop.mix.some(m => m.profileId === p.id)), members }
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
    const a = Object.assign(document.createElement('a'), { href: url, download: `${pop.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.json` })
    a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return (
    <div className="page">
      <header className="page-head">
        <div>
          <a className="back" href="#/populations">Populations</a>
          <h1>{pop.name}</h1>
          <p className="lead">{pop.size} synthetic users · seed {pop.seed} · variation {['none', '±1', '±2'][pop.variation]}</p>
        </div>
        <div className="card-acts">
          <a className="btn" href={`#/populations/edit/${pop.id}`}>Edit</a>
          <button className="btn-sm ghost" onClick={exportJson}>Export JSON</button>
        </div>
      </header>
      <ul className="legend">
        {parts.map((p, i) => <li key={p.profileId}><i style={{ background: COLORS[i % COLORS.length] }} />{profiles.find(x => x.id === p.profileId)?.name}: <b>{p.count}</b></li>)}
      </ul>
      <MixBar parts={parts} profiles={profiles} />
      <h2 className="sec-h">Members <span className="count">{members.length}</span></h2>
      <MemberTable members={members} />
    </div>
  )
}
