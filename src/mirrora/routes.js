// The sections of MIRRORA, in the order a study runs. `step` is the build step that
// makes the section work; sections from later steps show what they will do, not fake data.
export const BUILD_STEP = 4

export const SECTIONS = [
  { id: 'overview', label: 'Overview', step: 1, verb: 'Start here',
    blurb: 'What MIRRORA does and how far the build has got.' },
  { id: 'profiles', label: 'Profiles', step: 2, verb: 'Create',
    blurb: 'Synthetic users: a first-time visitor, an impatient shopper, a mobile-first user and more. Each one is a set of settings you can see and change, such as patience, how they search and how they decide.' },
  { id: 'populations', label: 'Populations', step: 2, verb: 'Create',
    blurb: 'Groups of profiles in the mix you choose, for example 20 users: 40% first-time visitors, 30% impatient, 30% mobile-first.' },
  { id: 'experiments', label: 'Experiments', step: 4, verb: 'Interact',
    blurb: 'Pick a site, write the task (“order a chicken karahi for table 5”), say what success looks like, choose a population and run it.' },
  { id: 'runs', label: 'Live runs', step: 3, verb: 'Observe',
    blurb: 'Watch each synthetic user work through the site in a live frame. Every click, scroll and typed word is recorded with the page it happened on.' },
  { id: 'analytics', label: 'Analytics', step: 5, verb: 'Analyze',
    blurb: 'Completion rate, time on task, where users backtracked or gave up, and sessions grouped by how they behaved.' },
  { id: 'reports', label: 'Reports', step: 5, verb: 'Improve',
    blurb: 'Findings written up with the sessions and steps that support them, kept separate from guesses and recommendations. Export as PDF or CSV.' },
]

export const STEPS = [
  { n: 1, title: 'Foundation', what: 'This app shell, navigation, design system and automated tests.' },
  { n: 2, title: 'Profiles and populations', what: '10 profile templates, custom profiles, and populations built from a mix.' },
  { n: 3, title: 'Browser engine', what: 'Synthetic users click, type and scroll through our demo sites, with every step recorded.' },
  { n: 4, title: 'Experiment studio', what: 'Tasks with success rules, run a whole population, live progress.' },
  { n: 5, title: 'Analytics and reports', what: 'Metrics, behaviour clusters, unusual sessions, and evidence-linked reports.' },
  { n: 6, title: 'Launch', what: 'Demo video, portfolio feature and final checks.' },
]

export const sectionById = id => SECTIONS.find(s => s.id === id) || SECTIONS[0]
