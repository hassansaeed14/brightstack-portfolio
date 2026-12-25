import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { TEMPLATES } from '../src/mirrora/model.js'
import { matchScore } from '../src/mirrora/engine.js'

// MIRRORA, build step 3: the browser engine. A test page with planted problems checks that the
// engine finds them; the real demo sites check that ordinary users can finish.
const P = id => TEMPLATES.find(t => t.id === id).params
const FIXTURE = '../mirrora-fixture/index.html'

async function run(page, { task, params, seed = 3, taskId }) {
  return page.evaluate(async ({ task, params, seed, taskId }) => {
    const frame = Object.assign(document.createElement('iframe'), { width: params.device === 'mobile' ? 390 : 1280, height: 800 })
    frame.style.cssText = `width:${frame.width}px;height:800px;position:fixed;left:0;top:0;opacity:0.01`
    document.body.append(frame)
    const t = taskId ? window.mirroraEngine.TASKS.find(x => x.id === taskId) : task
    const res = await window.mirroraEngine.runSession({ frame, task: t, params, seed, speed: 0 })
    frame.remove()
    return res
  }, { task, params, seed, taskId })
}

test('the closest label wins: “Bag (2)” over “+ Add to Bag”', () => {
  expect(matchScore('Bag (2)', ['Bag'])).toBeGreaterThan(matchScore('+ Add to Bag', ['Bag']))
  expect(matchScore('Book appointment', ['Book appointment'])).toBe(4)
  expect(matchScore('Checkout', ['Bag'])).toBe(0)
})

test.describe('MIRRORA engine', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('mirrora/index.html')
    await page.waitForFunction(() => window.mirroraEngine)
  })

  const coffee = { id: 'fx-coffee', site: 'Test shop', url: FIXTURE, goal: 'Add coffee', steps: [{ id: 'coffee', say: 'Add coffee', css: '.add', near: 'Coffee' }], success: { selector: '#count', text: '1' } }

  test('a mouse user scrolls to an item below the fold and adds it', async ({ page }) => {
    const r = await run(page, { task: coffee, params: P('t-first-time') })
    expect(r.outcome).toBe('completed')
    expect(r.events.some(e => e.kind === 'scroll')).toBe(true)
    expect(r.issues).toEqual([])
  })

  test('a keyboard-only user is blocked by a control that is not a real button', async ({ page }) => {
    const r = await run(page, { task: coffee, params: P('t-access') })
    expect(r.outcome).toBe('failed')
    expect(r.issues.map(i => i.type)).toContain('keyboard')
    expect(r.reason).toContain('keyboard')
  })

  test('a button that does nothing is retried, then reported', async ({ page }) => {
    const params = { ...P('t-first-time'), retries: 2, goalFocus: 10 }
    const task = { id: 'fx-dead', site: 'Test shop', url: FIXTURE, goal: 'Check out', steps: [{ id: 'checkout', say: 'Check out', text: ['Checkout'] }], success: { selector: '#done' } }
    const r = await run(page, { task, params })
    expect(r.events.filter(e => e.kind === 'retry')).toHaveLength(2)
    expect(r.issues.map(i => i.type)).toContain('no-response')
    expect(r.outcome).not.toBe('completed')
  })

  test('finishing every step without a confirmation is a failure', async ({ page }) => {
    const task = { id: 'fx-noconf', site: 'Test shop', url: FIXTURE, goal: 'Add tea', steps: [{ id: 'tea', say: 'Add tea', css: '.add', near: 'Green tea' }], success: { selector: '#done' } }
    const r = await run(page, { task, params: P('t-goal') })
    expect(r.outcome).toBe('failed')
    expect(r.issues.map(i => i.type)).toContain('no-confirmation')
  })

  test('an impatient user gives up on something that is not there, and a patient one tries longer', async ({ page }) => {
    const task = { id: 'fx-missing', site: 'Test shop', url: FIXTURE, goal: 'Buy a gift card', steps: [{ id: 'gift', say: 'Find a gift card', text: ['Gift card'] }], success: { selector: '#done' } }
    const quick = await run(page, { task, params: { ...P('t-impatient'), patience: 1, goalFocus: 10 } })
    const slow = await run(page, { task, params: { ...P('t-researcher'), patience: 9, goalFocus: 10 } })
    expect(quick.outcome).toBe('abandoned')
    expect(quick.issues.map(i => i.type)).toContain('not-found')
    expect(slow.actions).toBeGreaterThan(quick.actions)
  })

  test('a partial label match is only tried after looking over the whole page, and is reported', async ({ page }) => {
    const task = { id: 'fx-basket', site: 'Test shop', url: FIXTURE, goal: 'Open the basket', steps: [{ id: 'basket', say: 'Open the basket', text: ['Basket'] }], success: { selector: '#done' } }
    const r = await run(page, { task, params: { ...P('t-researcher'), goalFocus: 10, patience: 10 } })
    const firstClick = r.events.findIndex(e => e.kind === 'click')
    const wrap = r.events.findIndex(e => e.detail === 'Reached the bottom, went back to the top')
    expect(wrap).toBeGreaterThan(-1)
    expect(firstClick).toBeGreaterThan(wrap)
    expect(r.issues.map(i => i.type)).toContain('weak-match')
  })

  test('the same seed repeats the same session', async ({ page }) => {
    const a = await run(page, { taskId: 'salon-booking', params: P('t-explorer'), seed: 11 })
    const b = await run(page, { taskId: 'salon-booking', params: P('t-explorer'), seed: 11 })
    const sig = r => r.events.map(e => `${e.kind}:${e.target || ''}:${e.t}`)
    expect(sig(a)).toEqual(sig(b))
  })

  test('a beginner who types a phone number the site rejects reads the error and fixes it', async ({ page }) => {
    let found = null
    for (let seed = 1; seed <= 15 && !found; seed++) {
      const r = await run(page, { taskId: 'salon-booking', params: P('t-first-time'), seed })
      if (r.events.some(e => e.kind === 'error')) found = r
    }
    expect(found, 'no seed produced a form error').not.toBeNull()
    expect(found.outcome).toBe('completed')
    expect(found.issues.map(i => i.type)).toContain('form-error')
  })

  for (const taskId of ['salon-booking', 'bakery-order']) {
    for (const pid of ['t-first-time', 't-mobile', 't-access', 't-price']) {
      test(`${pid} completes ${taskId}`, async ({ page }) => {
        const r = await run(page, { taskId, params: P(pid), seed: 5 })
        expect(r.outcome, r.reason).toBe('completed')
      })
    }
  }
})

test.describe('MIRRORA live runs page', () => {
  test('runs a synthetic user, shows each step and saves the session', async ({ page }) => {
    await page.goto('mirrora/index.html#/runs')
    await page.evaluate(() => localStorage.removeItem('mirrora:v1'))
    await page.reload()
    await page.getByLabel('Fast').check()
    await page.locator('.run-controls select').nth(1).selectOption('t-goal')
    await page.getByRole('button', { name: 'Run' }).click()
    await expect(page.getByRole('button', { name: 'Stop' })).toBeVisible()
    await expect(page.locator('.result')).toContainText('Completed', { timeout: 60000 })
    await expect(page.locator('.evlog li').first()).toContainText('opens Glow salon booking')
    await expect(page.locator('.members tbody tr')).toHaveCount(1)
    await page.locator('.result a').click()
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Session')
    await expect(page.locator('.evlog li').last()).toContainText('Task finished')
  })

  test('a run can be stopped', async ({ page }) => {
    await page.goto('mirrora/index.html#/runs')
    await page.locator('.run-controls select').nth(1).selectOption('t-researcher')
    await page.getByRole('button', { name: 'Run' }).click()
    await page.waitForTimeout(1500)
    await page.getByRole('button', { name: 'Stop' }).click()
    await expect(page.locator('.result')).toContainText('Stopped', { timeout: 15000 })
  })

  test('has no accessibility violations', async ({ page }) => {
    await page.goto('mirrora/index.html#/runs')
    await page.waitForTimeout(300)
    const { violations } = await new AxeBuilder({ page }).exclude('iframe').analyze()
    expect(violations.map(v => `${v.id}: ${v.nodes.map(n => n.target).join(' | ')}`)).toEqual([])
  })
})
