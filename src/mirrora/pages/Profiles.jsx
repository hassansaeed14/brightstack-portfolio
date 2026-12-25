import { useEffect, useRef, useState } from 'react'
import { PARAMS } from '../model.js'
import { useLab, allProfiles, saveProfile, duplicateProfile, deleteProfile } from '../store.js'

const go = h => { location.hash = h }

export function ParamSummary({ params }) {
  return (
    <dl className="psum">
      {PARAMS.map(d => (
        <div key={d.key}>
          <dt>{d.label}</dt>
          {d.type === 'choice'
            ? <dd>{params[d.key]}</dd>
            : <dd><span className="meter" aria-hidden="true"><i style={{ width: `${(params[d.key] - d.min) / (d.max - d.min) * 100}%` }} /></span><span className="num">{params[d.key]}/{d.max}</span></dd>}
        </div>
      ))}
    </dl>
  )
}

export default function Profiles({ parts }) {
  const lab = useLab()
  const profiles = allProfiles(lab)
  const [mode, id] = parts
  const editing = mode === 'new' ? {} : mode === 'edit' ? lab.profiles.find(p => p.id === id) : null
  const [open, setOpen] = useState(null)
  const custom = lab.profiles
  const templates = profiles.filter(p => p.builtIn)

  if (editing) return <Editor key={id || 'new'} profile={editing} />

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Profiles</h1>
          <p className="lead">A profile is a synthetic user: a set of settings that decide how it moves through a site. Start from a template or build your own.</p>
        </div>
        <a className="btn" href="#/profiles/new">New profile</a>
      </header>

      <section aria-labelledby="mine-h">
        <h2 id="mine-h" className="sec-h">Your profiles <span className="count">{custom.length}</span></h2>
        {custom.length === 0 ? (
          <p className="empty">You haven’t made any profiles yet. Press “New profile”, or open a template below and press “Copy and edit”.</p>
        ) : (
          <ul className="cards">
            {custom.map(p => <Card key={p.id} p={p} open={open === p.id} onToggle={() => setOpen(open === p.id ? null : p.id)} />)}
          </ul>
        )}
      </section>

      <section aria-labelledby="tpl-h">
        <h2 id="tpl-h" className="sec-h">Templates <span className="count">{templates.length}</span></h2>
        <ul className="cards">
          {templates.map(p => <Card key={p.id} p={p} open={open === p.id} onToggle={() => setOpen(open === p.id ? null : p.id)} />)}
        </ul>
      </section>
    </div>
  )
}

function Card({ p, open, onToggle }) {
  return (
    <li className="card">
      <div className="card-top">
        <h3>{p.name}</h3>
        {p.builtIn && <span className="tag">Template</span>}
      </div>
      {p.note && <p className="card-note">{p.note}</p>}
      <p className="chips">
        <span>{p.params.experience}</span><span>{p.params.device}</span><span>{p.params.navigation}</span>
        <span>patience {p.params.patience}/10</span>
        {p.params.access !== 'none' && <span>{p.params.access}</span>}
      </p>
      <button className="link-btn" aria-expanded={open} onClick={onToggle}>{open ? 'Hide settings' : 'Show all settings'}</button>
      {open && <ParamSummary params={p.params} />}
      <div className="card-acts">
        {p.builtIn ? (
          <button className="btn-sm" onClick={() => go(`#/profiles/edit/${duplicateProfile(p)}`)}>Copy and edit</button>
        ) : (
          <>
            <a className="btn-sm" href={`#/profiles/edit/${p.id}`}>Edit</a>
            <button className="btn-sm ghost" onClick={() => duplicateProfile(p)}>Duplicate</button>
            <button className="btn-sm ghost danger" onClick={() => { if (confirm(`Delete “${p.name}”? Populations that use it will drop it from their mix.`)) deleteProfile(p.id) }}>Delete</button>
          </>
        )}
      </div>
    </li>
  )
}

function Editor({ profile }) {
  const start = profile.params ? profile : { name: '', note: '', params: allProfiles({ profiles: [] })[0].params }
  const [name, setName] = useState(start.name || '')
  const [note, setNote] = useState(start.note || '')
  const [params, setParams] = useState({ ...start.params })
  const [err, setErr] = useState('')
  const h1 = useRef(null)
  useEffect(() => { h1.current?.focus() }, [])
  const set = (k, v) => setParams(p => ({ ...p, [k]: v }))

  return (
    <form className="page editor" onSubmit={e => {
      e.preventDefault()
      if (!name.trim()) { setErr('Give the profile a name.'); return }
      saveProfile({ id: profile.id, name, note, params })
      go('#/profiles')
    }}>
      <header className="page-head">
        <div>
          <a className="back" href="#/profiles">Profiles</a>
          <h1 tabIndex={-1} ref={h1}>{profile.id ? `Edit ${profile.name}` : 'New profile'}</h1>
        </div>
      </header>
      <div className="form-grid">
        <label className="field">
          <span>Name</span>
          <input value={name} maxLength={60} onChange={e => { setName(e.target.value); setErr('') }} aria-invalid={!!err} aria-describedby={err ? 'name-err' : undefined} />
          {err && <span className="err" id="name-err">{err}</span>}
        </label>
        <label className="field">
          <span>Description (optional)</span>
          <input value={note} maxLength={200} onChange={e => setNote(e.target.value)} />
        </label>
      </div>
      <h2 className="sec-h">Settings</h2>
      <div className="params">
        {PARAMS.map(d => d.type === 'choice' ? (
          <fieldset key={d.key} className="param">
            <legend>{d.label}</legend>
            <div className="seg">
              {d.options.map(o => (
                <label key={o} className={params[d.key] === o ? 'on' : ''}>
                  <input type="radio" name={d.key} value={o} checked={params[d.key] === o} onChange={() => set(d.key, o)} />
                  {o}
                </label>
              ))}
            </div>
            <p className="help">{d.help}</p>
          </fieldset>
        ) : (
          <div key={d.key} className="param">
            <label htmlFor={'r-' + d.key} className="param-l">{d.label} <output htmlFor={'r-' + d.key}>{params[d.key]}</output></label>
            <input id={'r-' + d.key} type="range" min={d.min} max={d.max} step="1" value={params[d.key]} onChange={e => set(d.key, Number(e.target.value))} />
            <p className="help">{d.help}</p>
          </div>
        ))}
      </div>
      <div className="form-acts">
        <button className="btn" type="submit">Save profile</button>
        <a className="btn-sm ghost" href="#/profiles">Cancel</a>
      </div>
    </form>
  )
}
