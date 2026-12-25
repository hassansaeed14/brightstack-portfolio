import { pct } from '../summary.js'
import { resultsCsv } from '../analytics.js'
import { useLab, deleteReport } from '../store.js'
import { OUTCOME_LABEL } from './Runs.jsx'

const download = (name, text, type) => {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = Object.assign(document.createElement('a'), { href: url, download: name })
  a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000)
}
const slug = s => s.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase()
const SEV = { high: 'High', medium: 'Medium', low: 'Low' }

export default function Reports({ parts }) {
  const lab = useLab()
  const [id] = parts
  if (id) {
    const r = lab.reports.find(x => x.id === id)
    return r ? <Report r={r} /> : <div className="page"><h1>Report not found</h1><a className="btn" href="#/reports">All reports</a></div>
  }
  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Reports</h1>
          <p className="lead">Written findings from an experiment run. Each finding says what was seen, links to the sessions that show it, and keeps possible causes and recommendations apart from the facts.</p>
        </div>
        <a className="btn" href="#/analytics">Write one from Analytics</a>
      </header>
      {lab.reports.length === 0 ? <p className="empty">No reports yet. Open Analytics, choose a run and press “Write a report from this run”.</p> : (
        <ul className="pop-list">
          {lab.reports.map(r => (
            <li key={r.id} className="card pop-row">
              <div className="pop-main">
                <h3><a href={`#/reports/${r.id}`}>{r.title}</a></h3>
                <p className="muted">{r.task.site} · {new Date(r.createdAt).toLocaleString()} · {r.findings.length} {r.findings.length === 1 ? 'finding' : 'findings'} · {pct(r.summary.completionRate)} completed</p>
              </div>
              <div className="card-acts">
                <a className="btn-sm" href={`#/reports/${r.id}`}>Open</a>
                <button className="btn-sm ghost danger" onClick={() => { if (confirm(`Delete the report “${r.title}”?`)) deleteReport(r.id) }}>Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function Report({ r }) {
  const s = r.summary
  const pop = r.population
  return (
    <article className="page report">
      <div className="report-acts no-print">
        <a className="back" href="#/reports">Reports</a>
        <div className="card-acts">
          <button className="btn" onClick={() => print()}>Save as PDF</button>
          <button className="btn-sm ghost" onClick={() => download(`${slug(r.title)}-results.csv`, resultsCsv(r), 'text/csv')}>Results as CSV</button>
          <button className="btn-sm ghost" onClick={() => download(`${slug(r.title)}.json`, JSON.stringify(r, null, 2), 'application/json')}>Full report as JSON</button>
        </div>
      </div>

      <header className="rep-head">
        <p className="rep-kicker">MIRRORA research report</p>
        <h1>{r.title}</h1>
        <p className="lead">{r.task.site}: {r.task.goal}</p>
        <p className="muted small">Run on {new Date(r.ranAt).toLocaleString()} · report written {new Date(r.createdAt).toLocaleString()}{r.status === 'stopped' ? ' · this run was stopped early' : ''}</p>
      </header>

      <section>
        <h2>1. Summary</h2>
        {r.question && <p><b>Question:</b> {r.question}</p>}
        <p>{s.finished} synthetic users tried the task. <b>{s.completed} completed it ({pct(s.completionRate)})</b>, {s.abandoned} gave up and {s.failed} failed. {s.medianSeconds != null && <>Those who completed took a median of {Math.round(s.medianSeconds)} simulated seconds. </>}{r.findings.length ? `The study found ${r.findings.length} ${r.findings.length === 1 ? 'problem' : 'problems'}, listed below in order of how many users they affected.` : 'No problems were recorded.'}</p>
        {r.comparison && (
          <p>Compared with {r.comparison.label}: completion {r.comparison.delta.completionRate >= 0 ? 'rose' : 'fell'} by {Math.abs(Math.round(r.comparison.delta.completionRate * 100))} points ({pct(r.comparison.summary.completionRate)} → {pct(s.completionRate)}){r.comparison.delta.medianSeconds != null ? `, and median time ${r.comparison.delta.medianSeconds <= 0 ? 'fell' : 'rose'} by ${Math.abs(Math.round(r.comparison.delta.medianSeconds))}s` : ''}.</p>
        )}
      </section>

      <section>
        <h2>2. Setup</h2>
        <dl className="rep-dl">
          <dt>Task</dt><dd><ol>{r.task.steps.map(x => <li key={x}>{x}</li>)}</ol></dd>
          <dt>Population</dt><dd>{pop.name}: {pop.size} synthetic users, seed {pop.seed}, variation {['none', '±1', '±2'][pop.variation]}</dd>
          <dt>Time limit</dt><dd>{r.timeLimit ? `${r.timeLimit} simulated seconds per user` : 'None'}</dd>
        </dl>
      </section>

      <section>
        <h2>3. Method</h2>
        <p>Each synthetic user opened the site in a browser frame and worked through the task using only what was on screen. Its settings decided how it looked for things (search, menus or scrolling), how much it read, how patient it was and whether it used a mouse or only the keyboard. Every action was recorded. Time is simulated from those settings; it is an estimate, not a measurement.</p>
      </section>

      <section>
        <h2>4. Findings</h2>
        {r.findings.length === 0 ? <p>No problems were recorded in this run.</p> : r.findings.map((f, i) => (
          <div key={f.id} className={'finding sev-' + f.severity}>
            <h3><span className="sev">{SEV[f.severity]}</span> 4.{i + 1} {f.title}</h3>
            <p><b>Observed:</b> {f.observation}</p>
            <p><b>Evidence:</b> {f.evidence.slice(0, 12).map((e, j) => (
              <span key={j}>{j ? ', ' : ''}{e.available ? <a href={`#/runs/${e.sessionId}`}>{e.memberId}{e.step ? `, step ${e.step}` : ''}</a> : `${e.memberId} (session cleared)`}</span>
            ))}{f.evidence.length > 12 ? ` and ${f.evidence.length - 12} more` : ''}.</p>
            {f.cause && <p className="hyp"><b>Possible cause (not verified):</b> {f.cause}</p>}
            {f.recommendation && <p className="hyp"><b>Recommendation:</b> {f.recommendation}</p>}
          </div>
        ))}
      </section>

      <section>
        <h2>5. Where users got to</h2>
        <table className="rep-table">
          <thead><tr><th>Step</th><th className="num">Reached</th><th className="num">Finished</th><th className="num">Median time</th></tr></thead>
          <tbody>{r.funnel.map((f, i) => <tr key={f.id}><td>{i + 1}. {f.say}</td><td className="num">{f.reached}</td><td className="num">{f.finished}</td><td className="num">{f.medianTime == null ? '—' : `${Math.round(f.medianTime)}s`}</td></tr>)}</tbody>
        </table>
        <h3 className="rep-h3">By profile</h3>
        <table className="rep-table">
          <thead><tr><th>Profile</th><th className="num">Users</th><th className="num">Completed</th><th className="num">Median time</th></tr></thead>
          <tbody>{r.profiles.map(p => <tr key={p.profile}><td>{p.profile}</td><td className="num">{p.n}</td><td className="num">{pct(p.rate)}</td><td className="num">{p.medianTime == null ? '—' : `${Math.round(p.medianTime)}s`}</td></tr>)}</tbody>
        </table>
      </section>

      <section>
        <h2>6. Behaviour groups and unusual sessions</h2>
        {r.groups.ok ? (
          <>
            <p>K-means found {r.groups.k} groups (silhouette {r.groups.silhouette.toFixed(2)}).</p>
            <ul>{r.groups.groups.map(g => <li key={g.id}><b>{g.label}</b> ({g.size} users){g.traits.length ? `: ${g.traits.join(', ')} than the rest` : ''}.</li>)}</ul>
          </>
        ) : <p>{r.groups.reason}</p>}
        {r.unusual.length > 0 ? <ul>{r.unusual.map((o, i) => <li key={i}>{o.memberId} ({o.profile}): {o.text}</li>)}</ul> : <p>No session stood out from the rest.</p>}
      </section>

      <section>
        <h2>7. Every user</h2>
        <table className="rep-table">
          <thead><tr><th>User</th><th>Profile</th><th>Outcome</th><th className="num">Time</th><th className="num">Actions</th></tr></thead>
          <tbody>{r.results.filter(x => x.outcome).map(x => <tr key={x.memberId}><td className="mono">{x.memberId}</td><td>{x.profileName}</td><td>{x.outcome === 'timeout' ? 'Over time' : OUTCOME_LABEL[x.outcome]}</td><td className="num">{x.seconds}s</td><td className="num">{x.actions}</td></tr>)}</tbody>
        </table>
      </section>

      <section>
        <h2>8. Limitations</h2>
        <ul>
          <li>Synthetic users are simulations with visible settings. They are not real people and don’t reproduce human judgement, emotion or prior knowledge of this business.</li>
          <li>Times are estimates from those settings, not measurements.</li>
          <li>Findings show where problems are likely. Confirm the important ones with a few real customers before making large changes.</li>
          <li>The test ran on {r.task.site}, a BrightStack demo site, in one browser engine.</li>
        </ul>
      </section>
    </article>
  )
}
