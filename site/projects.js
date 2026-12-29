// Every page on the site in one list. The home page's project grid, the site-wide search (Ctrl/Cmd+K)
// and the BrightStack guide all read from here, so a new project only needs adding once.
// h: path from the site root, t: name, k: kind, d: what it is (from the page's own description).

export const KINDS = {
  web: 'Website',
  app: 'Web app',
  ux: 'UI/UX design',
  ai: 'AI and automation',
  page: 'Page',
}

export const PROJECTS = [
  // Websites
  { h: 'booking-system-demo.html', t: 'Glow Studio', k: 'web', d: 'A salon booking page. Clients pick a service, a date and a free time, and the owner sees the day in one place.' },
  { h: 'larkspur-photography.html', t: 'Larkspur', k: 'web', d: "A photographer's site with a gallery and a price estimator that updates as the client picks a package." },
  { h: 'momentum-fitness.html', t: 'Momentum', k: 'web', d: 'A gym website with a class timetable, the coaches and a daily calorie calculator.' },
  { h: 'noor-bakehouse.html', t: 'Noor Bakehouse', k: 'web', d: "A bakery website where customers reserve fresh loaves and pastries in the bakery's morning slots." },
  { h: 'chai-khana/index.html', t: 'Chai Khana', k: 'web', d: "A café website with the full menu, deals and its Karachi-style tea." },
  { h: 'cartel-shop.html', t: 'Cartel', k: 'web', d: 'A phone-first online shop: browse products, switch currency and check out.' },
  { h: 'wfc-mansehra/', t: 'WFC Mansehra', k: 'web', d: 'A fried chicken ordering site: browse the menu and send the order on WhatsApp.' },

  // Web apps
  { h: 'mirrora/', t: 'MIRRORA', k: 'app', d: 'Synthetic user research: simulated visitors with different habits work through a task on a real website, every step is recorded, and the report groups them by behaviour (k-means) and links each finding to its evidence.' },
  { h: 'tably/', t: 'Tably', k: 'app', d: 'A live restaurant ordering system: customers order from a QR code at the table, orders appear on the kitchen board instantly, and the owner edits the menu and sees today\'s sales. React and Firebase.' },
  { h: 'nexora-flagship-project.html', t: 'Nexora', k: 'app', d: 'An agency dashboard: move tasks on a kanban board, convert currencies and draft client invoices.' },
  { h: 'ledger-pro/', t: 'Ledger Pro', k: 'app', d: "Tracks a small business's income, spending, budgets and savings goals, works out insights and imports and exports CSV." },
  { h: 'webapp-dashboard-demo.html', t: 'Flowdesk', k: 'app', d: 'A dashboard for orders, customers and invoices.' },
  { h: 'expense-tracker.html', t: 'Kharcha', k: 'app', d: 'An expense and invoice tracker in PKR. Entries stay in your own browser.' },
  { h: 'cadence-beatmaker.html', t: 'Cadence', k: 'app', d: 'A beat maker that runs in the browser. Upload your own sounds, add effects and play.' },
  { h: 'pill-box.html', t: 'Dawa Dabba', k: 'app', d: 'A pillbox app to track daily medicines, check interactions and set refill reminders.' },
  { h: 'nimbus-smart-home.html', t: 'Nimbus', k: 'app', d: 'A smart home control panel with voice commands and power readings.' },

  // UI/UX design
  { h: 'aviary-case-study.html', t: 'Aviary', k: 'ux', d: 'A travel booking app case study about making checkout simpler.' },
  { h: 'vela-case-study.html', t: 'Vela', k: 'ux', d: 'A 3D investment visualiser designed for first-time investors.' },
  { h: 'wander-trail-companion.html', t: 'Wander', k: 'ux', d: 'A clickable trail companion prototype with elevation tracking.' },
  { h: 'kindred-wireframes.html', t: 'Aether', k: 'ux', d: 'A dating app prototype: swipe profiles, send a super-like and chat.' },
  { h: 'loop-wireframes.html', t: 'Loop', k: 'ux', d: 'A habit tracker prototype with daily habits, focus sessions and streaks.' },
  { h: 'pulse-wireframes.html', t: 'Pulse', k: 'ux', d: 'A breathing app concept with guided box breathing and a shared breathing room.' },
  { h: 'surge-prototype.html', t: 'Surge', k: 'ux', d: 'A workout tracker concept with workout, heart rate and recovery screens.' },
  { h: 'nomad-prototype.html', t: 'Nomad', k: 'ux', d: 'An invoicing app prototype for freelancers.' },

  // AI and automation
  { h: 'pdf-chatbot-demo.html', t: 'Bloom Dental', k: 'ai', d: "A website chat assistant that reads a business's PDFs and answers visitors with the page it found the answer on." },
  { h: 'churn-risk-model.html', t: 'Churn Model', k: 'ai', d: 'A small machine learning model that trains inside your browser and shows how it makes its decision.' },
  { h: 'ai-inquiry-router.html', t: 'Inquiry Router', k: 'ai', d: 'Sorts customer messages by topic and urgency.' },
  { h: 'quarry-knowledge-copilot.html', t: 'Quarry', k: 'ai', d: 'A knowledge copilot that answers from documents and shows where each answer came from.' },
  { h: 'ember-oak-ai-assistant.html', t: 'Ember & Oak', k: 'ai', d: "A coffee roaster's sales chat that answers questions and scores sales leads." },
  { h: 'forge-agent-orchestration.html', t: 'Forge', k: 'ai', d: 'A research assistant: four AI steps research, plan, check the risks and write the answer.' },
  { h: 'loom-workflow-builder.html', t: 'Loom', k: 'ai', d: 'A workflow builder: connect trigger, AI, logic and action nodes on a canvas, then run it.' },
  { h: 'nexus-ops-agent.html', t: 'Nexus', k: 'ai', d: 'An order support bot for order lookups, stock checks and refunds.' },
  { h: 'reprise-content-engine.html', t: 'Reprise', k: 'ai', d: 'Turns long text into social media posts.' },
  { h: 'sift-screening-pipeline.html', t: 'Sift', k: 'ai', d: 'Screens resumes against a job description.' },
  { h: 'vantage-autonomous-agent.html', t: 'Vantage', k: 'ai', d: 'A support helpdesk where an AI agent works through customer requests.' },

  // Collections and pages
  { h: 'web-design-collection.html', t: 'Web Design Collection', k: 'page', d: 'All our website designs in one place.' },
  { h: 'web-apps-collection.html', t: 'Web Apps Collection', k: 'page', d: 'All our web apps and dashboards in one place.' },
  { h: 'uiux-collection.html', t: 'UI/UX Collection', k: 'page', d: 'All our prototypes and case studies in one place.' },
  { h: 'ai-automation-collection.html', t: 'AI and Automation Collection', k: 'page', d: 'All our AI assistants, classifiers and agents in one place.' },
  { h: 'ask-brightstack.html', t: 'Ask BrightStack', k: 'page', d: 'Ask questions about our projects and skills.' },
  { h: 'privacy.html', t: 'Privacy', k: 'page', d: 'What this site collects and how to ask for it to be deleted.' },
]

export const CONTACT = {
  email: 'brightstack.coofficial@gmail.com',
  whatsapp: 'https://wa.me/923374371999',
  phone: '+92 337 4371999',
}

// Where links to the site's pages point. Normally the site itself; a copy of a page shown somewhere
// else (a preview) can set <meta name="bs-root" content="https://…/"> to link to the live site.
export function siteRoot(fallback = '') {
  const m = typeof document !== 'undefined' && document.querySelector('meta[name="bs-root"]')
  return (m && m.content) || fallback
}

// Finds the project for a page path such as "/brightstack-portfolio/larkspur-photography.html".
export function projectFor(path) {
  const p = path.replace(/^.*brightstack-portfolio\//, '').replace(/^\//, '').replace(/index\.html$/, '')
  return PROJECTS.find(x => x.h.replace(/index\.html$/, '') === p) || null
}
