import { SECTIONS, STEPS, BUILD_STEP } from '../routes.js'

const LOOP = [
  ['Create', 'Build synthetic users and mix them into a population.'],
  ['Interact', 'Each user works through a task on a real site.'],
  ['Observe', 'Every click, scroll and typed word is recorded.'],
  ['Analyze', 'Find where users slowed down, backtracked or gave up.'],
  ['Improve', 'Change the design, run the same study again, compare.'],
]

export default function Overview() {
  return (
    <div className="overview">
      <header className="ov-head">
        <h1>See your website through a hundred different visitors before a real one arrives.</h1>
        <p className="lead">
          MIRRORA creates synthetic users with different goals, patience and habits, sends them through a task on
          a website, and records every step they take. The report tells you where they got stuck, and every finding
          links to the sessions that show it.
        </p>
        <p className="honest">
          Synthetic users are simulations with settings you can see, not real people. MIRRORA finds likely problems
          quickly and cheaply; it doesn’t replace testing with your customers.
        </p>
      </header>

      <section aria-labelledby="loop-h" className="loop-sec">
        <h2 id="loop-h">How a study runs</h2>
        <ol className="loop">
          {LOOP.map(([t, d], i) => {
            const sec = SECTIONS.find(s => s.verb === t)
            return (
              <li key={t}>
                <span className="loop-n">{i + 1}</span>
                <h3>{t}</h3>
                <p>{d}</p>
                {sec && <a href={`#/${sec.id}`}>{sec.label}</a>}
              </li>
            )
          })}
        </ol>
      </section>

      <section aria-labelledby="build-h" className="build-sec">
        <h2 id="build-h">Build progress</h2>
        <p className="muted">We’re building MIRRORA in six steps, and each one is tested before the next starts.</p>
        <ol className="steps">
          {STEPS.map(s => {
            const state = s.n < BUILD_STEP ? 'done' : s.n === BUILD_STEP ? 'now' : 'next'
            return (
              <li key={s.n} className={'step ' + state}>
                <span className="step-n">{s.n}</span>
                <div>
                  <h3>{s.title}</h3>
                  <p>{s.what}</p>
                </div>
                <span className="step-state">{state === 'done' ? 'Done' : state === 'now' ? 'In progress' : 'Coming'}</span>
              </li>
            )
          })}
        </ol>
      </section>
    </div>
  )
}
