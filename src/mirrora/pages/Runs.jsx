import { useEffect, useRef, useState } from 'react'
import { TASKS, taskById } from '../tasks.js'
import { runSession, hashSeed } from '../engine.js'
import { useLab, allProfiles, saveSession, deleteSession } from '../store.js'

const KIND_LABEL = {
  start: 'Start', goal: 'Goal', look: 'Look', scroll: 'Scroll', nav: 'Menu', click: 'Click', type: 'Type', tab: 'Tab',
  compare: 'Compare', retry: 'Retry', 'no-response': 'No response', blocked: 'Blocked', dialog: 'Dialog',
  detour: 'Detour', error: 'Form error', end: 'End',
}
const BAD = new Set(['retry', 'no-response', 'blocked', 'error', 'dialog'])
export const OUTCOME_LABEL = { completed: 'Completed', abandoned: 'Gave up', failed: 'Failed', stopped: 'Stopped', error: 'Error' }
const VIEW = { desktop: { w: 1280, h: 800 }, mobile: { w: 390, h: 760 } }

export function EventLog({ events, live }) {
  const ref = useRef(null)
  useEffect(() => { if (live && ref.current) ref.current.scrollTop = ref.current.scrollHeight }, [events.length, live])
  return (
    <div className="evlog" ref={ref} role="log" aria-label="Recorded steps" tabIndex={0}><ol>
      {events.map(e => (
        <li key={e.n} className={'ev ev-' + e.kind + (BAD.has(e.kind) ? ' bad' : '')}>
          <span className="ev-t">{e.t.toFixed(1)}s</span>
          <span className="ev-k">{KIND_LABEL[e.kind] || e.kind}</span>
          <span className="ev-d">{e.target && <b>{e.target}</b>}{e.target && e.detail ? ' · ' : ''}{e.detail}</span>
        </li>
      ))}
    </ol></div>
  )
}

export default function Runs({ parts }) {
  const lab = useLab()
  const [sid] = parts
  if (sid) {
    const s = lab.sessions.find(x => x.id === sid)
    return s ? <SessionView s={s} /> : <div className="page"><h1>Session not found</h1><a className="btn" href="#/runs">All runs</a></div>
  }
  return <Runner lab={lab} />
}

function Runner({ lab }) {
  const profiles = allProfiles(lab)
  const [taskId, setTaskId] = useState(TASKS[0].id)
  const [profileId, setProfileId] = useState('t-first-time')
  const [seed, setSeed] = useState(7)
  const [fast, setFast] = useState(false)
  const [running, setRunning] = useState(false)
  const [events, setEvents] = useState([])
  const [result, setResult] = useState(null)
  const [focus, setFocus] = useState(null)
  const frame = useRef(null)
  const stage = useRef(null)
  const abort = useRef(null)
  const [scale, setScale] = useState(0.5)
  const profile = profiles.find(p => p.id === profileId) || profiles[0]
  const task = taskById(taskId)
  const view = VIEW[profile.params.device]

  useEffect(() => {
    const fit = () => { if (stage.current) setScale(Math.min(1, stage.current.clientWidth / view.w)) }
    fit(); addEventListener('resize', fit)
    return () => removeEventListener('resize', fit)
  }, [view.w])
  useEffect(() => () => abort.current?.abort(), [])

  async function start() {
    setRunning(true); setEvents([]); setResult(null); setFocus(null)
    abort.current = new AbortController()
    const res = await runSession({
      frame: frame.current, task, params: profile.params, seed: hashSeed(task.id, profile.id, seed),
      speed: fast ? 60 : 380, signal: abort.current.signal, who: profile.name,
      onEvent: e => { if (e.kind === 'focus') setFocus(e.rect); else setEvents(ev => [...ev, e]) },
    })
    setFocus(null)
    const id = saveSession({ taskId: task.id, task: task.site, goal: task.goal, profileId: profile.id, profileName: profile.name, params: profile.params, seed, ...res })
    setResult({ ...res, id }); setRunning(false)
  }

  return (
    <div className="page runs">
      <header className="page-head">
        <div>
          <h1>Live runs</h1>
          <p className="lead">Send one synthetic user through a task on one of our demo sites and watch what it does. Every step is recorded with the simulated time it took.</p>
        </div>
      </header>

      <div className="run-controls">
        <label className="field"><span>Task</span>
          <select value={taskId} onChange={e => setTaskId(e.target.value)} disabled={running}>
            {TASKS.map(t => <option key={t.id} value={t.id}>{t.site}: {t.goal}</option>)}
          </select>
        </label>
        <label className="field"><span>Synthetic user</span>
          <select value={profileId} onChange={e => setProfileId(e.target.value)} disabled={running}>
            {profiles.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>
        <label className="field field-s"><span>Seed</span>
          <input type="number" min="1" value={seed} onChange={e => setSeed(Math.max(1, Number(e.target.value) || 1))} disabled={running} />
        </label>
        <label className="check"><input type="checkbox" checked={fast} onChange={e => setFast(e.target.checked)} disabled={running} /> Fast</label>
        {running
          ? <button className="btn danger-btn" onClick={() => abort.current?.abort()}>Stop</button>
          : <button className="btn" onClick={start}>Run</button>}
      </div>

      <div className="run-grid">
        <section className="stage-wrap" aria-label="What the synthetic user sees">
          <p className="stage-cap">{profile.params.device === 'mobile' ? 'Phone' : 'Desktop'} view{profile.params.access !== 'none' ? ` · ${profile.params.access}` : ''}</p>
          <div className="stage" ref={stage} style={{ height: view.h * scale }}>
            <div className="stage-center" style={{ width: view.w * scale, height: view.h * scale }}>
            <div className="stage-inner" style={{ width: view.w, height: view.h, transform: `scale(${scale})` }}>
              <iframe ref={frame} title="Site under test" src="about:blank" width={view.w} height={view.h} tabIndex={-1} />
              {focus && <span className="focus-box" style={{ left: focus.x - 4, top: focus.y - 4, width: focus.width + 8, height: focus.height + 8 }} />}
              {!running && !events.length && <div className="stage-empty"><p>Choose a task and a synthetic user, then press Run.</p></div>}
            </div>
            </div>
          </div>
        </section>
        <section className="log-wrap" aria-labelledby="log-h">
          <h2 id="log-h" className="sec-h">Recorded steps <span className="count">{events.length}</span></h2>
          {result && (
            <div className={'result r-' + result.outcome} role="status">
              <strong>{OUTCOME_LABEL[result.outcome]}</strong> in {result.seconds}s simulated, {result.actions} actions. {result.reason}.
              {' '}<a href={`#/runs/${result.id}`}>Open the saved session</a>
            </div>
          )}
          <EventLog events={events} live={running} />
        </section>
      </div>

      <h2 className="sec-h">Saved sessions <span className="count">{lab.sessions.length}</span></h2>
      {lab.sessions.length === 0 ? <p className="empty">Runs are saved here automatically.</p> : (
        <div className="table-wrap">
          <table className="members">
            <thead><tr><th>Session</th><th>Site</th><th>Synthetic user</th><th>Outcome</th><th className="num">Time</th><th className="num">Actions</th><th className="num">Issues</th><th><span className="sr">Actions</span></th></tr></thead>
            <tbody>
              {lab.sessions.slice(0, 20).map(s => (
                <tr key={s.id}>
                  <td><a href={`#/runs/${s.id}`} className="mono">{s.id.slice(-6)}</a></td>
                  <td>{s.task}</td><td>{s.profileName}</td>
                  <td><span className={'pill p-' + s.outcome}>{OUTCOME_LABEL[s.outcome]}</span></td>
                  <td className="num">{s.seconds}s</td><td className="num">{s.actions}</td><td className="num">{s.issues.length}</td>
                  <td><button className="link-btn" onClick={() => deleteSession(s.id)} aria-label={`Delete session ${s.id.slice(-6)}`}>Delete</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function SessionView({ s }) {
  return (
    <div className="page">
      <header className="page-head">
        <div>
          <a className="back" href="#/runs">Live runs</a>
          <h1>Session <span className="mono-h">{s.id.slice(-6)}</span></h1>
          <p className="lead">{s.profileName} on {s.task}: {s.goal}</p>
        </div>
      </header>
      <div className={'result r-' + s.outcome}>
        <strong>{OUTCOME_LABEL[s.outcome]}</strong> in {s.seconds}s simulated, {s.actions} actions. {s.reason}.
      </div>
      <h2 className="sec-h">Issues seen <span className="count">{s.issues.length}</span></h2>
      {s.issues.length === 0 ? <p className="empty">No problems were recorded in this session.</p> : (
        <ul className="issues">{s.issues.map((x, i) => <li key={i}><span className="pill p-failed">{x.type}</span> {x.detail} <span className="muted">(step {x.at})</span></li>)}</ul>
      )}
      <h2 className="sec-h">Every step <span className="count">{s.events.length}</span></h2>
      <EventLog events={s.events} />
      <p className="help">Times are simulated from the user’s settings, not measured. Seed {s.seed}: running the same user and task with this seed repeats this session.</p>
    </div>
  )
}
