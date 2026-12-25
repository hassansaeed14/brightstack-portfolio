import { useMemo, useState } from 'react'
import { taskById } from '../tasks.js'
import { summarize, pct } from '../summary.js'
import { funnel, byProfile, clusters, unusual, compare, findings, FEATURES } from '../analytics.js'
import { useLab, sessionsForRun, saveReport } from '../store.js'
import { issueLabel } from './Experiments.jsx'

const go = h => { location.hash = h }
const signed = (x, unit = '', digits = 0) => (x == null ? '' : `${x > 0 ? '+' : x < 0 ? '−' : '±'}${Math.abs(x).toFixed(digits)}${unit}`)

export function buildReport(lab, ex, run, baseline) {
  const task = taskById(ex.taskId)
  const sessions = sessionsForRun(lab, run)
  const s = summarize(run.results)
  const runNo = ex.runs.findIndex(r => r.id === run.id) + 1
  const base = baseline ? { label: baseline.label, summary: summarize(baseline.run.results) } : null
  return {
    title: `${ex.name}: run ${runNo}`,
    experimentId: ex.id, runId: run.id, runNo, question: ex.question, task: { id: task.id, site: task.site, goal: task.goal, steps: task.steps.map(x => x.say) },
    population: run.population, timeLimit: ex.timeLimit, ranAt: run.startedAt, status: run.status,
    summary: s, comparison: base ? { label: base.label, summary: base.summary, delta: compare(s, base.summary) } : null,
    funnel: funnel(task, sessions).map(({ times, ...r }) => r), profiles: byProfile(run.results),
    groups: clusters(sessions), unusual: unusual(sessions).slice(0, 8),
    findings: findings(task, run, sessions), results: run.results, sessionsAvailable: sessions.length,
  }
}

export default function Analytics() {
  const lab = useLab()
  const withRuns = lab.experiments.filter(e => e.runs.some(r => r.results.some(x => x.outcome)))
  const [exId, setExId] = useState(withRuns[0]?.id || '')
  const ex = withRuns.find(e => e.id === exId) || withRuns[0]
  const runs = ex ? ex.runs.filter(r => r.results.some(x => x.outcome)) : []
  const [runId, setRunId] = useState('')
  const run = runs.find(r => r.id === runId) || runs.at(-1)
  const options = useMemo(() => withRuns.flatMap(e => e.taskId === ex?.taskId ? e.runs.filter(r => r.id !== run?.id && r.results.some(x => x.outcome)).map(r => ({ id: r.id, run: r, label: `${e.name}, run ${e.runs.indexOf(r) + 1}` })) : []), [withRuns, ex, run])
  const [baseId, setBaseId] = useState('')
  const baseline = options.find(o => o.id === baseId) || null

  if (!ex || !run) {
    return (
      <div className="page">
        <header className="page-head"><div><h1>Analytics</h1><p className="lead">Analysis of experiment runs: where users dropped off, how long each step took, groups of users who behaved alike, and sessions that stood out.</p></div></header>
        <p className="empty">Nothing to analyse yet. <a href="#/experiments">Run an experiment</a> first, then come back here.</p>
      </div>
    )
  }
  const task = taskById(ex.taskId)
  const sessions = sessionsForRun(lab, run)
  const s = summarize(run.results)
  const b = baseline ? summarize(baseline.run.results) : null
  const d = b ? compare(s, b) : null
  const steps = funnel(task, sessions)
  const prof = byProfile(run.results)
  const groups = clusters(sessions)
  const odd = unusual(sessions)
  const top = Math.max(1, ...steps.map(x => x.reached))

  return (
    <div className="page analytics">
      <header className="page-head">
        <div>
          <h1>Analytics</h1>
          <p className="lead">Computed only from the recorded sessions of a run. Times are simulated from each user’s settings.</p>
        </div>
        <button className="btn" onClick={() => go(`#/reports/${saveReport(buildReport(lab, ex, run, baseline))}`)}>Write a report from this run</button>
      </header>

      <div className="run-controls an-controls">
        <label className="field"><span>Experiment</span>
          <select value={ex.id} onChange={e => { setExId(e.target.value); setRunId(''); setBaseId('') }}>
            {withRuns.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
        </label>
        <label className="field"><span>Run</span>
          <select value={run.id} onChange={e => { setRunId(e.target.value); setBaseId('') }}>
            {runs.map(r => <option key={r.id} value={r.id}>Run {ex.runs.indexOf(r) + 1} · {new Date(r.startedAt).toLocaleString()}{r.status === 'stopped' ? ' · stopped early' : ''}</option>)}
          </select>
        </label>
        <label className="field"><span>Compare with</span>
          <select value={baseId} onChange={e => setBaseId(e.target.value)} disabled={!options.length}>
            <option value="">{options.length ? 'No comparison' : 'No other run of this task yet'}</option>
            {options.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}
          </select>
        </label>
      </div>
      {sessions.length < run.results.filter(r => r.outcome).length && (
        <p className="note">Some sessions of this run have been cleared from this browser, so step-level analysis uses {sessions.length} of {run.results.filter(r => r.outcome).length} users.</p>
      )}

      <div className="kpis">
        <div className="kpi"><span>Completed</span><strong>{pct(s.completionRate)}</strong>{d && <small className={d.completionRate >= 0 ? 'up' : 'down'}>{signed(d.completionRate * 100, ' points')} vs {baseline.label}</small>}</div>
        <div className="kpi"><span>Median time to complete</span><strong>{s.medianSeconds == null ? '—' : `${Math.round(s.medianSeconds)}s`}</strong>{d && d.medianSeconds != null && <small className={d.medianSeconds <= 0 ? 'up' : 'down'}>{signed(d.medianSeconds, 's')} vs comparison</small>}</div>
        <div className="kpi"><span>Gave up</span><strong>{s.abandoned}</strong>{d && <small>{signed(d.abandoned)} vs comparison</small>}</div>
        <div className="kpi"><span>Failed</span><strong>{s.failed}</strong>{d && <small>{signed(d.failed)} vs comparison</small>}</div>
      </div>

      <section aria-labelledby="fun-h">
        <h2 id="fun-h" className="sec-h">Where users got to</h2>
        <div className="funnel" role="table" aria-label="Users reaching and finishing each step">
          <div className="fn-row fn-head" role="row"><span role="columnheader">Step</span><span role="columnheader">Reached and finished</span><span role="columnheader" className="num">Median time</span><span role="columnheader">Gave up here</span></div>
          {steps.map((st, i) => (
            <div className="fn-row" role="row" key={st.id}>
              <span role="cell"><b className="mono">{i + 1}</b> {st.say}</span>
              <span role="cell" className="fn-bars" aria-label={`${st.reached} reached, ${st.finished} finished`}>
                <span className="fn-track"><i className="fn-r" style={{ width: `${st.reached / top * 100}%` }}><i className="fn-f" style={{ width: `${st.reached ? st.finished / st.reached * 100 : 0}%` }} /></i></span>
                <small>{st.finished}/{st.reached}</small>
              </span>
              <span role="cell" className="num">{st.medianTime == null ? '—' : `${Math.round(st.medianTime)}s`}</span>
              <span role="cell" className="small-cell">{st.gaveUpHere.length ? st.gaveUpHere.map(g => <a key={g.sessionId} href={`#/runs/${g.sessionId}`}>{g.memberId}</a>).reduce((a, x) => [...a, a.length ? ', ' : '', x], []) : ''}</span>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="prof-h">
        <h2 id="prof-h" className="sec-h">By profile</h2>
        <div className="table-wrap">
          <table className="members">
            <thead><tr><th>Profile</th><th className="num">Users</th><th className="num">Completed</th><th className="num">Median time</th></tr></thead>
            <tbody>{prof.map(p => <tr key={p.profile}><td>{p.profile}</td><td className="num">{p.n}</td><td className="num">{pct(p.rate)}</td><td className="num">{p.medianTime == null ? '—' : `${Math.round(p.medianTime)}s`}</td></tr>)}</tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="grp-h">
        <h2 id="grp-h" className="sec-h">Behaviour groups</h2>
        {!groups.ok ? <p className="empty">{groups.reason}</p> : (
          <>
            <p className="help">Users grouped by how they behaved ({FEATURES.map(f => f[1]).join(', ')}), using k-means. {groups.k} groups gave the clearest split (silhouette {groups.silhouette.toFixed(2)}: closer to 1 means more distinct groups{groups.silhouette < 0.25 ? '; this split is weak, so treat the groups loosely' : ''}).</p>
            <ul className="groups">
              {groups.groups.map(g => (
                <li key={g.id} className="card">
                  <h3>{g.label} <span className="count">{g.size}</span></h3>
                  {g.traits.length > 0 && <p className="card-note">{g.traits.join(', ')} than the rest.</p>}
                  <p className="g-med">Median: {Math.round(g.medians.seconds)}s, {g.medians.actions} actions, {g.medians.scrolls} scrolls</p>
                  <p className="g-mem">{g.members.map(m => <a key={m.sessionId} href={`#/runs/${m.sessionId}`} title={m.profile}>{m.memberId}</a>).reduce((a, x) => [...a, a.length ? ' ' : '', x], [])}</p>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <section aria-labelledby="odd-h">
        <h2 id="odd-h" className="sec-h">Sessions that stood out <span className="count">{odd.length}</span></h2>
        <p className="help">Flagged when one measure is far from the run’s median (robust z-score above 3.5, using the median absolute deviation).</p>
        {odd.length === 0 ? <p className="empty">{sessions.length < 5 ? 'Needs at least 5 sessions.' : 'No session stood out from the rest.'}</p> : (
          <ul className="issues">{odd.map((o, i) => <li key={i}><a href={`#/runs/${o.sessionId}`} className="mono">{o.memberId}</a> {o.profile}: {o.text}</li>)}</ul>
        )}
      </section>

      <section aria-labelledby="iss-h">
        <h2 id="iss-h" className="sec-h">Problems recorded</h2>
        {Object.keys(s.issues).length === 0 ? <p className="empty">No problems were recorded in this run.</p> : (
          <ul className="issue-counts">{Object.entries(s.issues).sort((a, b) => b[1] - a[1]).map(([k, n]) => <li key={k}><b>{n}</b> {n === 1 ? 'user' : 'users'}: {issueLabel(k)}</li>)}</ul>
        )}
      </section>
    </div>
  )
}
