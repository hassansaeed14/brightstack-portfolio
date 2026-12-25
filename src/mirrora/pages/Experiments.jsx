import { useEffect, useMemo, useRef, useState } from 'react'
import { TASKS, taskById } from '../tasks.js'
import { generateMembers } from '../model.js'
import { runSession, hashSeed } from '../engine.js'
import { summarize, pct } from '../summary.js'
import { OUTCOME_LABEL } from './Runs.jsx'
import {
  useLab, allProfiles, saveExperiment, deleteExperiment, startRun, updateRun, saveSession, newId,
} from '../store.js'

const go = h => { location.hash = h }
const VIEW = { desktop: { w: 1280, h: 800 }, mobile: { w: 390, h: 760 } }
const SPEEDS = [['watch', 'Watch each step', 300], ['fast', 'Fast', 40], ['instant', 'As fast as possible', 0]]
const ISSUE_LABEL = {
  keyboard: 'Not reachable by keyboard', 'no-response': 'Control gave no response', 'form-error': 'Form error',
  'not-found': 'Couldn’t find the next step', disabled: 'Control disabled when needed', dialog: 'Pop-up dialog',
  'no-confirmation': 'No confirmation at the end', 'weak-match': 'Clicked a near match', 'no-search': 'No search box', timeout: 'Over the time limit',
}
export const issueLabel = t => ISSUE_LABEL[t] || t

// Checks an experiment can run, in the words a user needs to fix it.
export function validate(ex, lab) {
  const problems = []
  const pop = lab.populations.find(p => p.id === ex.populationId)
  if (!taskById(ex.taskId)) problems.push('Choose a task.')
  if (!pop) problems.push('Choose a population. If you don’t have one yet, create it under Populations.')
  else {
    const members = generateMembers(pop, allProfiles(lab))
    if (!members.length) problems.push(`“${pop.name}” has no users: its mix is empty or its profiles were deleted.`)
  }
  return problems
}

export default function Experiments({ parts }) {
  const lab = useLab()
  const [mode, id] = parts
  if (mode === 'new') return <Builder key="new" ex={null} lab={lab} />
  if (mode === 'edit') { const ex = lab.experiments.find(e => e.id === id); return ex ? <Builder key={id} ex={ex} lab={lab} /> : <Missing /> }
  if (mode) { const ex = lab.experiments.find(e => e.id === mode); return ex ? <Studio key={mode} ex={ex} lab={lab} /> : <Missing /> }
  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Experiments</h1>
          <p className="lead">An experiment sends a whole population through one task and records every user. Run it again after a design change and compare.</p>
        </div>
        <a className="btn" href="#/experiments/new">New experiment</a>
      </header>
      {lab.experiments.length === 0 ? (
        <p className="empty">No experiments yet. Press “New experiment”, pick a task and a population, and run it.</p>
      ) : (
        <ul className="pop-list">
          {lab.experiments.map(ex => {
            const last = ex.runs.at(-1)
            const s = last ? summarize(last.results) : null
            return (
              <li key={ex.id} className="card pop-row">
                <div className="pop-main">
                  <h3><a href={`#/experiments/${ex.id}`}>{ex.name}</a></h3>
                  <p className="muted">{taskById(ex.taskId)?.site} · {lab.populations.find(p => p.id === ex.populationId)?.name || 'population deleted'} · {ex.runs.length} {ex.runs.length === 1 ? 'run' : 'runs'}</p>
                  {s && <p className="ex-sum"><b>{pct(s.completionRate)}</b> completed in the last run ({s.completed} of {s.finished})</p>}
                </div>
                <div className="card-acts">
                  <a className="btn-sm" href={`#/experiments/${ex.id}`}>Open</a>
                  <button className="btn-sm ghost danger" onClick={() => { if (confirm(`Delete “${ex.name}” and its run history?`)) deleteExperiment(ex.id) }}>Delete</button>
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
  return <div className="page"><h1>Experiment not found</h1><p className="lead">It may have been deleted.</p><a className="btn" href="#/experiments">All experiments</a></div>
}

function Builder({ ex, lab }) {
  const [name, setName] = useState(ex?.name || '')
  const [question, setQuestion] = useState(ex?.question || '')
  const [taskId, setTaskId] = useState(ex?.taskId || TASKS[0].id)
  const [populationId, setPopulationId] = useState(ex?.populationId || lab.populations[0]?.id || '')
  const [timeLimit, setTimeLimit] = useState(ex?.timeLimit || 0)
  const [err, setErr] = useState([])
  const h1 = useRef(null)
  useEffect(() => { h1.current?.focus() }, [])
  const task = taskById(taskId)

  return (
    <form className="page" onSubmit={e => {
      e.preventDefault()
      const draft = { name, question, taskId, populationId, timeLimit }
      const problems = [...(name.trim() ? [] : ['Give the experiment a name.']), ...validate(draft, lab)]
      if (problems.length) { setErr(problems); return }
      go(`#/experiments/${saveExperiment({ ...draft, id: ex?.id })}`)
    }}>
      <header className="page-head">
        <div>
          <a className="back" href="#/experiments">Experiments</a>
          <h1 tabIndex={-1} ref={h1}>{ex ? `Edit ${ex.name}` : 'New experiment'}</h1>
        </div>
      </header>
      <div className="form-grid">
        <label className="field"><span>Name</span><input value={name} maxLength={80} onChange={e => setName(e.target.value)} placeholder="e.g. Salon booking, first visitors vs phones" /></label>
        <label className="field"><span>Population</span>
          {lab.populations.length ? (
            <select value={populationId} onChange={e => setPopulationId(e.target.value)}>
              {lab.populations.map(p => <option key={p.id} value={p.id}>{p.name} ({p.size} users)</option>)}
            </select>
          ) : <span className="empty-inline">No populations yet. <a href="#/populations/new">Create one</a> first.</span>}
        </label>
        <label className="field field-wide"><span>Research question (optional)</span>
          <input value={question} maxLength={300} onChange={e => setQuestion(e.target.value)} placeholder="e.g. Can phone users book without help?" />
        </label>
      </div>

      <h2 className="sec-h">Task</h2>
      <div className="task-pick" role="radiogroup" aria-label="Task">
        {TASKS.map(t => (
          <label key={t.id} className={'task-opt' + (taskId === t.id ? ' on' : '')}>
            <input type="radio" name="task" value={t.id} checked={taskId === t.id} onChange={() => setTaskId(t.id)} />
            <strong>{t.site}</strong>
            <span>{t.goal}</span>
          </label>
        ))}
      </div>
      <div className="task-detail">
        <h3>Steps the users must manage</h3>
        <ol>{task.steps.map(s => <li key={s.id}>{s.say}</li>)}</ol>
        <p><b>Counts as success when:</b> the site shows its confirmation{task.id === 'bakery-order' ? ', listing exactly the two items asked for' : ''}.</p>
      </div>

      <div className="form-grid">
        <div className="field">
          <label htmlFor="tl">Time limit per user {timeLimit ? <output htmlFor="tl">{timeLimit}s</output> : <output htmlFor="tl">none</output>}</label>
          <input id="tl" type="range" min="0" max="600" step="30" value={timeLimit} onChange={e => setTimeLimit(Number(e.target.value))} />
          <p className="help">Users who finish but take longer than this (in simulated time) count as failed. 0 means no limit.</p>
        </div>
      </div>

      {err.length > 0 && <ul className="err-list" role="alert">{err.map(x => <li key={x}>{x}</li>)}</ul>}
      <div className="form-acts">
        <button className="btn" type="submit">{ex ? 'Save experiment' : 'Create experiment'}</button>
        <a className="btn-sm ghost" href="#/experiments">Cancel</a>
      </div>
    </form>
  )
}

function Studio({ ex, lab }) {
  const profiles = allProfiles(lab)
  const pop = lab.populations.find(p => p.id === ex.populationId)
  const task = taskById(ex.taskId)
  const members = useMemo(() => (pop ? generateMembers(pop, profiles) : []), [pop, profiles])
  const problems = validate(ex, lab)
  const [speed, setSpeed] = useState('fast')
  const [activeRunId, setActiveRunId] = useState(null)
  const [current, setCurrent] = useState(null)
  const [focus, setFocus] = useState(null)
  const [shownRun, setShownRun] = useState(ex.runs.at(-1)?.id || null)
  const frame = useRef(null), stage = useRef(null), abort = useRef(null)
  const [scale, setScale] = useState(0.4)
  const running = !!activeRunId
  const run = ex.runs.find(r => r.id === (activeRunId || shownRun)) || ex.runs.at(-1)
  const view = VIEW[current?.params.device || members[0]?.params.device || 'desktop']

  useEffect(() => {
    const fit = () => { if (stage.current) setScale(Math.min(1, stage.current.clientWidth / view.w)) }
    fit(); addEventListener('resize', fit); return () => removeEventListener('resize', fit)
  }, [view.w, running])
  useEffect(() => () => abort.current?.abort(), [])
  // A run left “running” by a closed tab or a reload can't continue: mark it stopped.
  useEffect(() => {
    ex.runs.filter(r => r.status === 'running').forEach(r => updateRun(ex.id, r.id, { status: 'stopped', endedAt: r.endedAt || Date.now() }))
  }, [])

  async function runAll() {
    const runId = newId('r')
    abort.current = new AbortController()
    const results = members.map(m => ({ memberId: m.id, profileName: m.profileName, device: m.params.device, outcome: null, seconds: null, actions: null, issueTypes: [], sessionId: null }))
    startRun(ex.id, { id: runId, startedAt: Date.now(), status: 'running', population: { name: pop.name, size: pop.size, seed: pop.seed, variation: pop.variation, mix: pop.mix }, results })
    setActiveRunId(runId); setShownRun(runId)
    const ms = SPEEDS.find(s => s[0] === speed)[2]
    let stopped = false
    for (let i = 0; i < members.length; i++) {
      const m = members[i]
      if (abort.current.signal.aborted) { stopped = true; break }
      setCurrent(m); setFocus(null)
      updateRun(ex.id, runId, r => ({ results: r.results.map((x, j) => j === i ? { ...x, outcome: 'running' } : x) }))
      for (let w = 0; w < 50 && !frame.current; w++) await new Promise(r => setTimeout(r, 20))
      await new Promise(r => setTimeout(r, 30))
      if (!frame.current) { stopped = true; break }
      const res = await runSession({
        frame: frame.current, task, params: m.params, seed: hashSeed(task.id, m.id, pop.seed), speed: ms,
        signal: abort.current.signal, who: `${m.id} (${m.profileName})`,
        onEvent: e => { if (e.kind === 'focus') setFocus(e.rect) },
      })
      let { outcome, reason } = res
      const issues = [...res.issues]
      if (outcome === 'completed' && ex.timeLimit && res.seconds > ex.timeLimit) {
        outcome = 'timeout'; reason = `Finished, but took ${res.seconds}s, over the ${ex.timeLimit}s limit`
        issues.push({ type: 'timeout', detail: reason })
      }
      if (outcome === 'stopped') { stopped = true; updateRun(ex.id, runId, r => ({ results: r.results.map((x, j) => j === i ? { ...x, outcome: null } : x) })); break }
      const sessionId = saveSession({ taskId: task.id, task: task.site, goal: task.goal, profileId: m.profileId, profileName: `${m.id} · ${m.profileName}`, params: m.params, seed: pop.seed, experimentId: ex.id, runId, memberId: m.id, ...res, outcome, reason, issues })
      updateRun(ex.id, runId, r => ({ results: r.results.map((x, j) => j === i ? { ...x, outcome, reason, seconds: res.seconds, actions: res.actions, issueTypes: [...new Set(issues.map(z => z.type))], sessionId } : x) }))
    }
    updateRun(ex.id, runId, { status: stopped ? 'stopped' : 'completed', endedAt: Date.now() })
    setActiveRunId(null); setCurrent(null); setFocus(null)
  }

  const s = run ? summarize(run.results) : null
  return (
    <div className="page studio">
      <header className="page-head">
        <div>
          <a className="back" href="#/experiments">Experiments</a>
          <h1>{ex.name}</h1>
          <p className="lead">{task?.site}: {task?.goal}</p>
          {ex.question && <p className="question">Question: {ex.question}</p>}
        </div>
        <div className="card-acts">
          {!running && <a className="btn-sm ghost" href={`#/experiments/edit/${ex.id}`}>Edit</a>}
        </div>
      </header>

      <ol className="lifecycle" aria-label="Experiment status">
        {[['Configured', true], ['Validated', !problems.length], ['Running', running], ['Finished', !running && ex.runs.length > 0]].map(([l, on]) => <li key={l} className={on ? 'on' : ''}>{l}</li>)}
      </ol>

      {problems.length > 0 ? (
        <div className="result r-failed" role="alert"><strong>Can’t run yet.</strong><ul>{problems.map(p => <li key={p}>{p}</li>)}</ul></div>
      ) : (
        <div className="run-controls ex-controls">
          <div className="field"><span>Population</span><p className="static">{pop.name}: {members.length} synthetic users, seed {pop.seed}</p></div>
          <label className="field"><span>Speed</span>
            <select value={speed} onChange={e => setSpeed(e.target.value)} disabled={running}>{SPEEDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
          </label>
          {running
            ? <button className="btn danger-btn" onClick={() => abort.current?.abort()}>Stop</button>
            : <button className="btn" onClick={runAll}>{ex.runs.length ? 'Run again' : 'Run experiment'}</button>}
        </div>
      )}

      {running && (
        <div className="progress" role="status" aria-live="polite">
          <div className="bar"><i style={{ width: `${(s.finished / s.total) * 100}%` }} /></div>
          <p><b>{s.finished}</b> of {s.total} users done{current ? `. Now: ${current.id}, ${current.profileName}` : ''}</p>
        </div>
      )}

      <div className={'ex-grid' + (running ? ' live' : '')}>
        {running && (
          <section className="stage-wrap" aria-label="The current synthetic user’s screen">
            <p className="stage-cap">{current ? `${current.id} · ${current.profileName} · ${current.params.device}` : 'Starting…'}</p>
            <div className="stage" ref={stage} style={{ height: view.h * scale }}>
              <div className="stage-center" style={{ width: view.w * scale, height: view.h * scale }}>
                <div className="stage-inner" style={{ width: view.w, height: view.h, transform: `scale(${scale})` }}>
                  <iframe ref={frame} title="Site under test" src="about:blank" width={view.w} height={view.h} tabIndex={-1} />
                  {focus && <span className="focus-box" style={{ left: focus.x - 4, top: focus.y - 4, width: focus.width + 8, height: focus.height + 8 }} />}
                </div>
              </div>
            </div>
          </section>
        )}

        {run && (
          <section aria-labelledby="res-h" className="ex-results">
            <div className="res-head">
              <h2 id="res-h" className="sec-h">Results {ex.runs.length > 1 && !running ? `· run ${ex.runs.findIndex(r => r.id === run.id) + 1} of ${ex.runs.length}` : ''}</h2>
              {ex.runs.length > 1 && !running && (
                <label className="field field-inline"><span className="sr">Show run</span>
                  <select value={run.id} onChange={e => setShownRun(e.target.value)}>
                    {ex.runs.map((r, i) => <option key={r.id} value={r.id}>Run {i + 1} · {new Date(r.startedAt).toLocaleString()} · {r.status}</option>)}
                  </select>
                </label>
              )}
            </div>
            <div className="kpis">
              <div className="kpi"><span>Completed</span><strong>{pct(s.completionRate)}</strong><small>{s.completed} of {s.finished} finished users</small></div>
              <div className="kpi"><span>Gave up</span><strong>{s.abandoned}</strong></div>
              <div className="kpi"><span>Failed</span><strong>{s.failed}</strong></div>
              <div className="kpi"><span>Median time to complete</span><strong>{s.medianSeconds == null ? '—' : `${Math.round(s.medianSeconds)}s`}</strong><small>simulated</small></div>
            </div>
            {Object.keys(s.issues).length > 0 && (
              <ul className="issue-counts">{Object.entries(s.issues).sort((a, b) => b[1] - a[1]).map(([k, n]) => <li key={k}><b>{n}</b> {n === 1 ? 'user' : 'users'}: {issueLabel(k)}</li>)}</ul>
            )}
            <div className="table-wrap">
              <table className="members">
                <thead><tr><th>User</th><th>Profile</th><th>Device</th><th>Outcome</th><th className="num">Time</th><th className="num">Actions</th><th>Issues</th></tr></thead>
                <tbody>
                  {run.results.map(r => (
                    <tr key={r.memberId} className={r.outcome === 'running' ? 'row-live' : ''}>
                      <td className="mono">{r.sessionId ? <a href={`#/runs/${r.sessionId}`}>{r.memberId}</a> : r.memberId}</td>
                      <td>{r.profileName}</td><td>{r.device}</td>
                      <td>{r.outcome ? <span className={'pill p-' + (r.outcome === 'timeout' ? 'failed' : r.outcome)}>{r.outcome === 'running' ? 'Running…' : r.outcome === 'timeout' ? 'Over time' : OUTCOME_LABEL[r.outcome]}</span> : <span className="muted">Waiting</span>}</td>
                      <td className="num">{r.seconds != null ? `${r.seconds}s` : ''}</td>
                      <td className="num">{r.actions ?? ''}</td>
                      <td className="small-cell">{r.issueTypes.map(issueLabel).join(', ')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!running && run.status !== 'running' && <p className="help">Every row links to the full recorded session. <a href="#/analytics">Open Analytics</a> for step-by-step results, behaviour groups and a written report.</p>}
          </section>
        )}
      </div>
    </div>
  )
}
