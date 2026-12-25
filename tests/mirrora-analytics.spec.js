import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { readFileSync } from 'node:fs'
import { kmeans, silhouette, clusters, unusual, funnel, findings, compare, resultsCsv, byProfile } from '../src/mirrora/analytics.js'

// MIRRORA, build step 5: analytics and reports.

const TASK = { steps: [{ id: 'a', say: 'Open menu' }, { id: 'b', say: 'Add item' }, { id: 'c', say: 'Pay' }] }
// A session that reached `upto` goals, with some scrolls/retries
function sess(i, { upto = 3, seconds = 60, actions = 6, scrolls = 1, retries = 0, outcome = 'completed', issues = [], profile = 'P' } = {}) {
  const ev = []
  let t = 0
  ;['a', 'b', 'c'].slice(0, upto).forEach(step => { ev.push({ kind: 'goal', step, t }); t += seconds / 3; ev.push({ kind: 'click', t }) })
  for (let k = 0; k < scrolls; k++) ev.push({ kind: 'scroll', t })
  for (let k = 0; k < retries; k++) ev.push({ kind: 'retry', t })
  ev.push({ kind: outcome === 'completed' ? 'done' : 'gave-up', t: seconds })
  return { id: 's' + i, memberId: 'SU-' + String(i).padStart(3, '0'), profileName: profile, outcome, seconds, actions, events: ev, issues }
}
const result = s => ({ sessionId: s.id, memberId: s.memberId, profileName: s.profileName, device: 'desktop', outcome: s.outcome, reason: '', seconds: s.seconds, actions: s.actions, issueTypes: s.issues.map(x => x.type) })

test.describe('MIRRORA analysis maths', () => {
  test('k-means separates two clear groups and silhouette rates the split', () => {
    const pts = [[0, 0], [0.1, 0.2], [0.2, 0.1], [10, 10], [10.2, 9.9], [9.8, 10.1]]
    const labels = kmeans(pts, 2, 3).labels
    expect(new Set(labels.slice(0, 3)).size).toBe(1)
    expect(new Set(labels.slice(3)).size).toBe(1)
    expect(labels[0]).not.toBe(labels[3])
    expect(silhouette(pts, labels)).toBeGreaterThan(0.9)
    // Same seed, same answer
    expect(kmeans(pts, 2, 3).labels).toEqual(labels)
  })

  test('clusters needs enough sessions, then finds the slow, troubled group', () => {
    expect(clusters([sess(1), sess(2)]).ok).toBe(false)
    const fast = Array.from({ length: 8 }, (_, i) => sess(i + 1, { seconds: 40 + i, actions: 6 }))
    const slow = Array.from({ length: 4 }, (_, i) => sess(i + 20, { seconds: 200 + i * 3, actions: 14, retries: 4 }))
    const c = clusters([...fast, ...slow])
    expect(c.ok).toBe(true)
    const big = c.groups.find(g => g.members.some(m => m.memberId === 'SU-020'))
    expect(big.members.map(m => m.memberId).sort()).toEqual(['SU-020', 'SU-021', 'SU-022', 'SU-023'])
    expect(big.traits.join(' ')).toMatch(/slower|retries/)
  })

  test('unusual flags only the session far from the median', () => {
    const list = [...Array.from({ length: 9 }, (_, i) => sess(i + 1, { seconds: 60 + (i % 3) * 4 })), sess(50, { seconds: 600 })]
    const odd = unusual(list)
    expect(odd.length).toBeGreaterThan(0)
    expect(new Set(odd.map(o => o.memberId))).toEqual(new Set(['SU-050']))
    expect(odd[0].text).toContain('600')
    expect(unusual(list.slice(0, 4))).toEqual([])
  })

  test('funnel counts who reached and finished each step, and where users gave up', () => {
    const list = [sess(1), sess(2), sess(3, { upto: 2, outcome: 'abandoned' }), sess(4, { upto: 1, outcome: 'abandoned' })]
    const f = funnel(TASK, list)
    expect(f.map(r => r.reached)).toEqual([4, 3, 2])
    expect(f.map(r => r.finished)).toEqual([3, 2, 2])
    expect(f[1].gaveUpHere.map(g => g.memberId)).toEqual(['SU-003'])
    expect(f[0].gaveUpHere.map(g => g.memberId)).toEqual(['SU-004'])
  })

  test('findings keep evidence, separate the possible cause, and rank by severity', () => {
    const list = [
      sess(1, { issues: [{ type: 'keyboard', step: 'b', at: 4, detail: 'Add is a span' }], outcome: 'failed', profile: 'Keyboard' }),
      sess(2, { issues: [{ type: 'keyboard', step: 'b', at: 5 }], outcome: 'failed', profile: 'Keyboard' }),
      sess(3, { issues: [{ type: 'form-error', step: 'c', at: 9 }] }),
      ...Array.from({ length: 7 }, (_, i) => sess(i + 10)),
    ]
    const run = { results: list.map(result) }
    const fs = findings(TASK, run, list)
    expect(fs[0].kind).toBe('keyboard')
    expect(fs[0].severity).toBe('medium')
    expect(fs[0].observation).toContain('2 of 10 users')
    expect(fs[0].observation).toContain('Add item')
    expect(fs[0].evidence.map(e => `${e.memberId}@${e.step}`)).toEqual(['SU-001@4', 'SU-002@5'])
    expect(fs[0].cause).not.toBe('')
    expect(fs[0].observation).not.toContain(fs[0].cause)
    expect(fs.find(f => f.kind === 'form-error').severity).toBe('medium')
    expect(fs.some(f => f.kind === 'gap')).toBe(true)
    // A profile with a single user is too small to compare
    const tiny = [sess(1, { profile: 'Solo', outcome: 'abandoned' }), ...Array.from({ length: 5 }, (_, i) => sess(i + 2))]
    expect(findings(TASK, { results: tiny.map(result) }, tiny).some(f => f.kind === 'gap')).toBe(false)
    // Sessions cleared from the browser: findings still come from stored issue types
    const fs2 = findings(TASK, run, [])
    expect(fs2.find(f => f.kind === 'keyboard').evidence.every(e => !e.available)).toBe(true)
  })

  test('compare, by profile and CSV', () => {
    expect(compare({ completionRate: 0.9, medianSeconds: 50, abandoned: 1, failed: 0 }, { completionRate: 0.6, medianSeconds: 80, abandoned: 3, failed: 1 }))
      .toEqual({ completionRate: expect.closeTo(0.3, 5), medianSeconds: -30, abandoned: -2, failed: -1 })
    const rs = [sess(1, { profile: 'A' }), sess(2, { profile: 'A', outcome: 'abandoned' }), sess(3, { profile: 'B' })].map(result)
    expect(byProfile(rs).map(p => [p.profile, p.rate])).toEqual([['A', 0.5], ['B', 1]])
    const csv = resultsCsv({ results: [{ ...rs[0], reason: 'He said "ok", then left' }] }).split('\n')
    expect(csv[0]).toBe('user,profile,device,outcome,reason,simulated_seconds,actions,issues,session_id')
    expect(csv[1]).toContain('"He said ""ok"", then left"')
  })
})

// ---------- UI ----------
const POP = { id: 'pop-a', name: 'Bakery crowd', size: 8, seed: 5, variation: 1, mix: [{ profileId: 't-first-time', weight: 1 }, { profileId: 't-mobile', weight: 1 }, { profileId: 't-access', weight: 1 }, { profileId: 't-impatient', weight: 1 }] }

async function runExperiment(page, name) {
  await page.goto('mirrora/index.html#/experiments/new')
  await page.getByLabel('Name', { exact: true }).fill(name)
  await page.getByRole('radio', { name: /Noor Bakehouse/ }).check()
  await page.getByRole('button', { name: 'Create experiment' }).click()
  await page.getByLabel('Speed').selectOption({ label: 'As fast as possible' })
  await page.getByRole('button', { name: /^(Run experiment|Run again)$/ }).click()
  await expect(page.getByRole('button', { name: 'Run again' })).toBeVisible({ timeout: 150000 })
}

test.describe('MIRRORA analytics and reports pages', () => {
  test.setTimeout(300000)

  test('empty states point to the next thing to do', async ({ page }) => {
    await page.goto('mirrora/index.html')
    await page.evaluate(() => localStorage.removeItem('mirrora:v1'))
    await page.reload()
    await page.goto('mirrora/index.html#/analytics')
    await expect(page.getByRole('link', { name: 'Run an experiment' })).toBeVisible()
    await page.goto('mirrora/index.html#/reports')
    await expect(page.getByText('No reports yet')).toBeVisible()
  })

  test('analytics, comparison, report, CSV and JSON downloads, delete', async ({ page }) => {
    await page.goto('mirrora/index.html')
    await page.evaluate(pop => localStorage.setItem('mirrora:v1', JSON.stringify({ profiles: [], populations: [pop], sessions: [], experiments: [], reports: [] })), POP)
    await page.reload()
    await runExperiment(page, 'Bakery order')
    await page.getByRole('button', { name: 'Run again' }).click()
    await expect(page.getByRole('button', { name: 'Run again' })).toBeVisible({ timeout: 150000 })

    await page.goto('mirrora/index.html#/analytics')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Analytics')
    await expect(page.locator('.fn-row:not(.fn-head)')).toHaveCount(4)
    await expect(page.locator('.groups > li').first()).toBeVisible()
    // Compare run 2 with run 1 (same seed, so no change)
    await page.getByLabel('Compare with').selectOption({ index: 1 })
    await expect(page.locator('.kpi small').first()).toContainText('vs Bakery order, run 1')
    // A group member link opens that session
    const href = await page.locator('.g-mem a').first().getAttribute('href')
    expect(href).toMatch(/^#\/runs\//)

    expect((await new AxeBuilder({ page }).include('main').analyze()).violations).toEqual([])

    await page.getByRole('button', { name: 'Write a report from this run' }).click()
    await expect(page).toHaveURL(/#\/reports\/.+/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bakery order: run 2')
    for (const h of ['1. Summary', '2. Setup', '3. Method', '4. Findings', '5. Where users got to', '6. Behaviour groups and unusual sessions', '7. Every user', '8. Limitations'])
      await expect(page.getByRole('heading', { name: h, exact: true })).toBeVisible()
    await expect(page.getByText(/Compared with Bakery order, run 1/)).toBeVisible()
    await expect(page.locator('.rep-table').last().locator('tbody tr')).toHaveCount(8)

    expect((await new AxeBuilder({ page }).include('main').analyze()).violations).toEqual([])

    const [csv] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Results as CSV' }).click()])
    expect(csv.suggestedFilename()).toBe('bakery-order-run-2-results.csv')
    const text = readFileSync(await csv.path(), 'utf8').split('\n')
    expect(text).toHaveLength(9)
    expect(text[1]).toMatch(/^"SU-001"/)
    const [json] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Full report as JSON' }).click()])
    const rep = JSON.parse(readFileSync(await json.path(), 'utf8'))
    expect(rep.results).toHaveLength(8)
    expect(rep.funnel).toHaveLength(4)

    // Print layout hides the sidebar and buttons
    await page.emulateMedia({ media: 'print' })
    await expect(page.locator('.side')).toBeHidden()
    await expect(page.getByRole('button', { name: 'Save as PDF' })).toBeHidden()
    await page.emulateMedia({ media: 'screen' })

    // Reports list, then delete
    await page.goto('mirrora/index.html#/reports')
    await expect(page.locator('.pop-list > li')).toHaveCount(1)
    page.once('dialog', d => d.accept())
    await page.getByRole('button', { name: 'Delete' }).click()
    await expect(page.getByText('No reports yet')).toBeVisible()
  })
})
