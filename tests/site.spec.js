import { readdirSync, readFileSync } from 'node:fs'
import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

// Same page list as vite.config.js.
const PAGES = [...readdirSync('.').filter(f => f.endsWith('.html')), 'chai-khana/index.html', 'ledger-pro/index.html']

// Known third-party failures that aren't bugs in this repo. Keep this list short and explained.
const KNOWN_FAILURES = []

// While other test workers render the site's WebGL (three.js) pages in software, an accessibility scan
// can take longer than the default 30 s, on those pages and on any page tested alongside them (seen on
// vantage-autonomous-agent, which has no 3D itself), so every accessibility test gets more time.
const ACCESSIBILITY_TIMEOUT = 90_000

for (const page of PAGES) {
  test.describe(page, () => {
    test('loads without script errors or failed requests', async ({ page: p }) => {
      const problems = []
      p.on('pageerror', e => problems.push(`script error: ${e.message}`))
      p.on('requestfailed', r => {
        const reason = r.failure()?.errorText ?? ''
        if (!reason.includes('ERR_ABORTED') && !KNOWN_FAILURES.some(re => re.test(r.url()))) problems.push(`request failed: ${r.url()} (${reason})`)
      })
      p.on('response', r => {
        if (r.status() >= 400 && !KNOWN_FAILURES.some(re => re.test(r.url()))) problems.push(`HTTP ${r.status()}: ${r.url()}`)
      })
      await p.goto(page, { waitUntil: 'load' })
      await p.waitForTimeout(1500)
      expect(problems).toEqual([])
    })

    test('has no serious accessibility violations', async ({ page: p }) => {
      test.setTimeout(ACCESSIBILITY_TIMEOUT)
      await p.goto(page, { waitUntil: 'load' })
      await p.waitForTimeout(1000)
      const { violations } = await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa']).analyze()
      const serious = violations.filter(v => v.impact === 'serious' || v.impact === 'critical')
      expect(serious.map(v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).join(', ')}`)).toEqual([])
    })

    test('does not scroll sideways on a phone', async ({ page: p }) => {
      await p.setViewportSize({ width: 390, height: 844 })
      await p.goto(page, { waitUntil: 'load' })
      await p.waitForTimeout(800)
      const { scrollWidth, clientWidth } = await p.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }))
      expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 1)
    })

    // The test above misses pages that hide their own sideways scroll (overflow: hidden on html/body), where
    // content past the edge simply can't be reached. This checks the visible buttons, links and headings instead.
    test('keeps its buttons, links and headings on screen on a phone', async ({ page: p }) => {
      await p.setViewportSize({ width: 390, height: 844 })
      await p.goto(page, { waitUntil: 'load' })
      await p.waitForTimeout(800)
      expect(await p.evaluate(offScreenRight)).toEqual([])
    })

    test('makes no compliance or clinical claims in its visible text', async ({ page: p }) => {
      await p.goto(page, { waitUntil: 'domcontentloaded' })
      const text = await p.evaluate(() => document.body.innerText)
      expect(text.match(/SOC ?2|GDPR|HIPAA|HL7|Quantum-Resistant/gi) ?? []).toEqual([])
    })
  })
}

// Visible buttons, links and headings whose right edge is more than 4px past the viewport. Things that can be
// reached by scrolling their own box, and closed off-canvas drawers (a fixed or transformed box parked wholly
// past the right edge), don't count.
function offScreenRight() {
  const vw = document.documentElement.clientWidth, out = []
  for (const el of document.querySelectorAll('button, a, h1, h2, h3, h4, h5, h6, [role="heading"], [role="button"]')) {
    if (!el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue
    const r = el.getBoundingClientRect()
    if (r.width <= 1 || r.height <= 1) continue
    let clipRight = Infinity, parked = false
    for (let a = el.parentElement; a && a !== document.body && a !== document.documentElement; a = a.parentElement) {
      const cs = getComputedStyle(a), ar = a.getBoundingClientRect()
      if (cs.overflowX !== 'visible') clipRight = Math.min(clipRight, ar.right)
      if ((cs.position === 'fixed' || cs.transform !== 'none') && ar.left >= vw - 1) parked = true
    }
    if (parked || r.left >= clipRight) continue
    if (r.right > vw + 4) out.push(`${el.tagName.toLowerCase()} "${(el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40)}" ends at ${Math.round(r.right)}px`)
  }
  return out
}

test('every canonical URL points at its own page', () => {
  const base = 'https://hassansaeed14.github.io/brightstack-portfolio/'
  for (const page of PAGES) {
    const canonical = readFileSync(page, 'utf8').match(/<link rel="canonical" href="([^"]+)"/)?.[1]
    if (!canonical) continue // r3f-demo.html is noindex
    const expected = page === 'index.html' ? base : base + page.replace(/index\.html$/, '')
    expect(canonical === expected || canonical === base + page, `${page} -> ${canonical}`).toBe(true)
  }
})

// Tablet widths, where layouts switch between their phone and desktop versions.
for (const page of ['index.html', 'chai-khana/index.html']) {
  for (const width of [768, 1024]) {
    test(`${page} does not scroll sideways at ${width}px`, async ({ page: p }) => {
      await p.setViewportSize({ width, height: 900 })
      await p.goto(page, { waitUntil: 'load' })
      await p.waitForTimeout(800)
      const { scrollWidth, clientWidth } = await p.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }))
      expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 1)
    })
  }
}

test.describe('Momentum', () => {
  test('is an ordinary page that scrolls, at 390px and 1440px', async ({ page }) => {
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 844 })
      await page.goto('momentum-fitness.html', { waitUntil: 'load' })
      const r = await page.evaluate(() => ({ body: getComputedStyle(document.body).overflowY, tall: document.documentElement.scrollHeight > innerHeight * 2, wide: document.documentElement.scrollWidth > innerWidth }))
      expect(r).toEqual({ body: 'visible', tall: true, wide: false })
    }
  })

  test('picking a class fills in the booking form, and the form checks its fields', async ({ page }) => {
    await page.goto('momentum-fitness.html', { waitUntil: 'load' })
    const first = page.locator('#timetable .cls:not(.full)').first()
    const value = await first.getAttribute('data-v')
    await first.click()
    await expect(page.locator('#bc')).toHaveValue(value)
    await expect(page.locator('#bn')).toBeFocused()
    await page.getByRole('button', { name: 'Book my free session' }).click()
    await expect(page.locator('#berr')).toContainText('name')
    await page.fill('#bn', 'Test Person')
    await page.fill('#bp', '0300 1234567')
    await page.getByRole('button', { name: 'Book my free session' }).click()
    await expect(page.locator('#bdone')).toContainText('Test Person')
  })

  test('the calorie estimate follows Mifflin-St Jeor', async ({ page }) => {
    await page.goto('momentum-fitness.html', { waitUntil: 'load' })
    // Male, 78 kg, 178 cm, 27 years, 3 to 5 sessions: (780 + 1112.5 - 135 + 5) x 1.55 = 2731.9, rounded to 2,730.
    await expect(page.locator('#kcal')).toHaveText('2,730 kcal')
    await page.selectOption('#cs', 'f')
    await expect(page.locator('#kcal')).toHaveText('2,470 kcal')
  })
})

// Template text that must never ship on a page a client could see.
test('no page shows leftover placeholder text', () => {
  const PLACEHOLDERS = [/Replace these sample/i, /lorem ipsum/i, /\bTODO\b/, /\bFIXME\b/, /your (company|name) here/i, /\[placeholder\]/i]
  const found = []
  for (const file of PAGES) {
    const text = readFileSync(file, 'utf8').replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<!--[\s\S]*?-->/g, '')
    for (const re of PLACEHOLDERS) if (re.test(text)) found.push(`${file}: ${re}`)
  }
  expect(found).toEqual([])
})

test('Nexora converter shows USD to PKR from the rates API', async ({ page }) => {
  // Serve a fixed rate so the test doesn't depend on today's exchange rate or the network.
  await page.route(/currency-api/, route => route.fulfill({ json: { date: '2026-01-01', usd: { pkr: 280, eur: 0.9 } } }))
  await page.goto('nexora-flagship-project.html', { waitUntil: 'load' })
  await expect(page.locator('#apiResult')).toContainText('2,500.00 USD = 700,000.00 PKR')
  await expect(page.locator('#apiResult')).toContainText('2026-01-01')
})

test('churn model page loads Python only when training starts', async ({ page }) => {
  const pyodide = []
  page.on('request', r => { if (r.url().includes('pyodide')) pyodide.push(r.url()) })
  await page.goto('churn-risk-model.html', { waitUntil: 'load' })
  await page.waitForTimeout(1500)
  expect(pyodide).toEqual([])
  await expect(page.locator('#trainBtn')).toBeEnabled()
})

// These pages used to load vanilla-tilt from cdnjs; they now bundle it, so the effect can't break if the CDN is down.
for (const name of ['ai-inquiry-router', 'quarry-knowledge-copilot', 'aviary-case-study', 'booking-system-demo', 'cadence-beatmaker',
  'cartel-shop', 'churn-risk-model', 'ember-oak-ai-assistant', 'forge-agent-orchestration', 'kindred-wireframes', 'loop-wireframes', 'nexus-ops-agent']) {
  test(`${name}.html tilts its cards without cdnjs`, async ({ page }) => {
    const cdn = [], errors = []
    page.on('request', r => { if (r.url().includes('cdnjs.cloudflare.com')) cdn.push(r.url()) })
    page.on('pageerror', e => errors.push(e.message))
    await page.route(/cdnjs\.cloudflare\.com/, route => route.abort())
    await page.goto(`${name}.html`, { waitUntil: 'load' })
    await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('*')].filter(e => e.vanillaTilt).length)).toBeGreaterThan(0)
    expect(cdn).toEqual([])
    expect(errors).toEqual([])
  })
}

test('Chai Khana lazy-loads every image except the hero, and gives each one its size', async ({ page }) => {
  await page.goto('chai-khana/index.html', { waitUntil: 'domcontentloaded' })
  const images = await page.$$eval('img', imgs => imgs.map(i => ({ src: i.getAttribute('src'), loading: i.getAttribute('loading'), decoding: i.getAttribute('decoding'), width: i.getAttribute('width'), height: i.getAttribute('height') })))
  expect(images.length).toBeGreaterThan(0)
  for (const i of images) expect(i, i.src).toMatchObject({ loading: 'lazy', decoding: 'async', width: expect.stringMatching(/^\d+$/), height: expect.stringMatching(/^\d+$/) })
  // The hero is the first section's CSS background: preloaded with high priority instead of lazy-loaded.
  const heroUrl = await page.$eval('section', s => getComputedStyle(s).backgroundImage.match(/url\("([^"]+)"\)/)?.[1])
  const preload = await page.$eval('link[rel="preload"][as="image"]', l => ({ href: l.href, priority: l.getAttribute('fetchpriority') }))
  expect(preload).toEqual({ href: heroUrl, priority: 'high' })
})

test('the booking calendar opens on the current month and still pages through months', async ({ page }) => {
  await page.goto('booking-system-demo.html', { waitUntil: 'load' })
  // The browser's own clock, so the test agrees with the page whatever the date or time zone.
  const monthLabel = offset => page.evaluate(offset => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + offset); return d.toLocaleString('en-US', { month: 'long' }) + ' ' + d.getFullYear() }, offset)
  await expect(page.locator('#calMonth')).toHaveText(await monthLabel(0))
  await expect(page.locator('#calGrid .has-booking')).toHaveCount(5) // the demo bookings
  await page.locator('.cal-nav button').last().click()
  await expect(page.locator('#calMonth')).toHaveText(await monthLabel(1))
  await page.locator('.cal-nav button').first().click()
  await page.locator('.cal-nav button').first().click()
  await expect(page.locator('#calMonth')).toHaveText(await monthLabel(-1))
})

test.describe('phone menus on the app-style demos', () => {
  // Presses Tab until the element has focus, so the test only uses the keyboard.
  const tabTo = async (page, locator) => {
    for (let i = 0; i < 30; i++) {
      await page.keyboard.press('Tab')
      if (await locator.evaluate(el => el === document.activeElement)) return
    }
    throw new Error('could not reach the element with Tab')
  }

  for (const { file, nav, item, done } of [
    { file: 'nexora-flagship-project.html', nav: '#sideNav', item: 'Currency & Invoices', done: page => expect(page.locator('#view-forex')).toBeVisible() },
    { file: 'loop-wireframes.html', nav: '#sideNav', item: 'Focus Timer', done: page => expect(page.locator('#view-pomodoro')).toBeVisible() },
    { file: 'loom-workflow-builder.html', nav: '#nodePalette', item: 'Webhook Trigger', done: (page, before) => expect(page.locator('#nodesLayer .node')).toHaveCount(before + 1) },
  ]) {
    test(`${file}: the Menu button opens and closes the menu with the keyboard at 390px`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 })
      await page.goto(file, { waitUntil: 'load' })
      const menu = page.getByRole('button', { name: 'Menu' })
      await expect(menu).toHaveAttribute('aria-controls', nav.slice(1))
      await expect(page.locator(nav)).toBeHidden()

      await tabTo(page, menu)
      await page.keyboard.press('Enter')
      await expect(menu).toHaveAttribute('aria-expanded', 'true')
      await expect(page.locator(nav)).toBeVisible()

      await page.keyboard.press('Escape')
      await expect(menu).toHaveAttribute('aria-expanded', 'false')
      await expect(page.locator(nav)).toBeHidden()
      await expect(menu).toBeFocused()

      // Open with Space, pick an item with Enter: the menu closes and focus goes back to the Menu button.
      await page.keyboard.press('Space')
      await expect(page.locator(nav)).toBeVisible()
      const before = await page.locator('#nodesLayer .node').count()
      const choice = page.locator(nav).getByRole('button', { name: item })
      await tabTo(page, choice)
      await page.keyboard.press('Enter')
      await done(page, before)
      await expect(page.locator(nav)).toBeHidden()
      await expect(menu).toHaveAttribute('aria-expanded', 'false')
      await expect(menu).toBeFocused()
    })
  }
})

// Each project has one plain name. It must read the same on its own page (title, social titles and the logo
// or main heading), on its collection page and, where it is listed, on the homepage.
test.describe('project names match everywhere', () => {
  const PROJECTS = [
    ['booking-system-demo.html', 'Glow Studio', 'salon booking', '.brand'],
    ['nexora-flagship-project.html', 'Nexora', 'agency dashboard', '.brand-name'],
    ['momentum-fitness.html', 'Momentum', 'gym website', '.logo .wm'],
    ['larkspur-photography.html', 'Larkspur', "photographer's site", '.brand-name'],
    ['webapp-dashboard-demo.html', 'Flowdesk', 'orders & invoices', '.side-logo'],
    ['loom-workflow-builder.html', 'Loom', 'workflow builder', '.sb-brand-name'],
    ['loop-wireframes.html', 'Loop', 'habit tracker', '.brand-name'],
    ['kindred-wireframes.html', 'Aether', 'dating app', '.brand-name'],
    ['cartel-shop.html', 'Cartel', 'online shop', '.brand-logo'],
    ['cadence-beatmaker.html', 'Cadence', 'beat maker', 'header .brand'],
    ['pulse-wireframes.html', 'Pulse', 'breathing app', 'h1'],
    ['surge-prototype.html', 'Surge', 'workout tracker', 'h1'],
    ['reprise-content-engine.html', 'Reprise', 'post rewriter', '.brand-name'],
    ['sift-screening-pipeline.html', 'Sift', 'resume screening', '.brand-name'],
    ['vantage-autonomous-agent.html', 'Vantage', 'support helpdesk', '.brand-name'],
    ['forge-agent-orchestration.html', 'Forge', 'research assistant', '.brand-name'],
    ['ember-oak-ai-assistant.html', 'Ember & Oak', 'sales chat', '.brand-name'],
    ['nexus-ops-agent.html', 'Nexus', 'order support bot', '.brand-name'],
    ['churn-risk-model.html', 'Churn Model', 'customer churn predictor', 'h1'],
    ['ai-inquiry-router.html', 'Inquiry Router', 'sorts customer messages', 'h1'],
    ['noor-bakehouse.html', 'Noor Bakehouse', 'bakery website', '.logo'],
  ]
  // Collection pages list their projects in inline data: {n:'Name', …, h:'file.html'} or ['Name', 'tier', 'file.html', …].
  const COLLECTIONS = ['web-apps-collection.html', 'web-design-collection.html', 'uiux-collection.html', 'ai-automation-collection.html']
  const listed = {}
  for (const c of COLLECTIONS) {
    const src = readFileSync(c, 'utf8')
    for (const m of src.matchAll(/\{n:'([^']+)'[^}]*?h:'([^']+\.html)'/g)) (listed[m[2]] ??= []).push(`${c}: ${m[1]}`)
    for (const m of src.matchAll(/\[\s*'([^']+)',\s*'[a-z]+',\s*'([^']+\.html)'/g)) (listed[m[2]] ??= []).push(`${c}: ${m[1]}`)
  }
  const home = readFileSync('index.html', 'utf8')

  for (const [file, name, desc, brand] of PROJECTS) {
    test(`${name} (${file})`, async ({ page }) => {
      const full = `${name} · ${desc}`
      await page.goto(file, { waitUntil: 'domcontentloaded' })
      expect(await page.title()).toBe(`${full} | BrightStack Co.`)
      expect(await page.getAttribute('meta[property="og:title"]', 'content')).toBe(full)
      expect(await page.getAttribute('meta[name="twitter:title"]', 'content')).toBe(full)
      // The logo text, without a decorative letter mark (Flowdesk's "F" tile sits inside its logo).
      const logo = await page.locator(brand).first().evaluate(el => { const c = el.cloneNode(true); c.querySelectorAll('.brand-mark').forEach(m => m.remove()); return c.textContent })
      expect(logo.replace(/\s+/g, ' ').trim()).toBe(name)

      // Its collection card.
      const entries = listed[file] ?? []
      expect(entries.length, `${file} is on a collection page`).toBeGreaterThan(0)
      for (const e of entries) expect(e.split(': ').slice(1).join(': '), e).toBe(name)

      // The homepage, where the project is listed (featured rows and the quick-jump list).
      if (home.includes(`href="${file}"`) || home.includes(`h: '${file}'`)) {
        await page.goto('index.html', { waitUntil: 'domcontentloaded' })
        if (home.includes(`href="${file}" class="project-row"`)) await expect(page.locator(`a.project-row[href="${file}"] .p-title`)).toHaveText(full)
        const jump = home.match(new RegExp(`t: '([^']+)', s: 'project', h: '${file.replace('.', '\\.')}'`))?.[1]
        expect(jump).toBe(full)
      }
    })
  }
})
