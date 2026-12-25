import { SECTIONS } from '../routes.js'
import { useLab, savePopulation, saveExperiment } from '../store.js'

const SAMPLE_POP = 'Bakery visitors (sample)'
const SAMPLE_EX = 'Noor Bakehouse: order two pastries (sample)'

function startSample(lab) {
  let ex = lab.experiments.find(e => e.name === SAMPLE_EX)
  if (!ex) {
    const pop = lab.populations.find(p => p.name === SAMPLE_POP)
    const populationId = pop ? pop.id : savePopulation({
      name: SAMPLE_POP, size: 12, seed: 2026, variation: 1,
      mix: [{ profileId: 't-first-time', weight: 30 }, { profileId: 't-mobile', weight: 25 }, { profileId: 't-impatient', weight: 20 }, { profileId: 't-access', weight: 15 }, { profileId: 't-price', weight: 10 }],
    })
    ex = { id: saveExperiment({ name: SAMPLE_EX, question: 'Can a mix of visitors order a cardamom bun and an almond croissant, and where do they slow down?', taskId: 'bakery-order', populationId }) }
  }
  location.hash = `#/experiments/${ex.id}`
}

const INSIDE = [
  ['A real browser engine', 'Synthetic users read the page’s accessible names and click, type and scroll the real page, in a frame, the way a person would. Nothing is scripted per site beyond the task.'],
  ['Settings you can see', 'Patience, reading, how they search, how they decide, keyboard only, low vision, phone screen. Each user’s behaviour comes from these, not from hidden randomness.'],
  ['Repeatable', 'Every population and run is seeded, so the same study gives the same result. Change the site, run again and compare.'],
  ['Behaviour groups', 'K-means on how each user behaved, with the number of groups chosen by silhouette score, so similar sessions are read together.'],
  ['Unusual sessions', 'Robust z-scores (median and MAD) flag the sessions far from the rest, without being thrown by them.'],
  ['Evidence on every finding', 'Each finding names the users and the step where it happened, and keeps the possible cause apart from what was seen.'],
  ['Already useful', 'Its first runs found two real problems in our own demo sites: no bag button on phones at Noor Bakehouse, and a broken button state in the salon booking. Both are fixed.'],
]

const LOOP = [
  ['Create', 'Build synthetic users and mix them into a population.'],
  ['Interact', 'Each user works through a task on a real site.'],
  ['Observe', 'Every click, scroll and typed word is recorded.'],
  ['Analyze', 'Find where users slowed down, backtracked or gave up.'],
  ['Improve', 'Change the design, run the same study again, compare.'],
]

export default function Overview() {
  const lab = useLab()
  const hasSample = lab.experiments.some(e => e.name === SAMPLE_EX)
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
        <div className="try">
          <button className="btn" onClick={() => startSample(lab)}>{hasSample ? 'Open the sample study' : 'Set up a sample study'}</button>
          <p className="muted">12 synthetic users order two pastries at Noor Bakehouse, one of our demo shops. Press Run, watch them, then open Analytics.</p>
        </div>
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

      <section aria-labelledby="inside-h" className="build-sec">
        <h2 id="inside-h">What’s inside</h2>
        <ul className="inside">
          {INSIDE.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}
        </ul>
      </section>
    </div>
  )
}
