import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

// MIRRORA, build step 4: the experiment studio runs a whole population through a task.
const POP = { id: 'pop-test', name: 'Test crowd', size: 6, seed: 21, variation: 1, mix: [{ profileId: 't-first-time', weight: 1 }, { profileId: 't-mobile', weight: 1 }, { profileId: 't-access', weight: 1 }] }

async function seedLab(page, extra = {}) {
  await page.goto('mirrora/index.html')
  await page.evaluate(lab => localStorage.setItem('mirrora:v1', JSON.stringify(lab)), { profiles: [], populations: [POP], sessions: [], experiments: [], ...extra })
  await page.reload()
}

async function createExperiment(page, { name = 'Salon check', task = 'Glow salon booking', limit } = {}) {
  await page.goto('mirrora/index.html#/experiments/new')
  await page.getByLabel('Name', { exact: true }).fill(name)
  await page.getByRole('radio', { name: new RegExp(task) }).check()
  if (limit) await page.getByLabel(/Time limit/).fill(String(limit))
  await page.getByRole('button', { name: 'Create experiment' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(name)
}

async function runAndWait(page, speed = 'As fast as possible') {
  await page.getByLabel('Speed').selectOption({ label: speed })
  await page.getByRole('button', { name: /^(Run experiment|Run again)$/ }).click()
  await expect(page.getByRole('button', { name: 'Stop' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Run again' })).toBeVisible({ timeout: 120000 })
}

const outcomes = page => page.locator('.ex-results tbody tr td:nth-child(4)').allInnerTexts()

test.describe('MIRRORA experiment studio', () => {
  test('without a population it explains what to do and does not create the experiment', async ({ page }) => {
    await page.goto('mirrora/index.html')
    await page.evaluate(() => localStorage.removeItem('mirrora:v1'))
    await page.goto('mirrora/index.html#/experiments/new')
    await expect(page.getByRole('link', { name: 'Create one' })).toBeVisible()
    await page.getByLabel('Name', { exact: true }).fill('Nothing to run')
    await page.getByRole('button', { name: 'Create experiment' }).click()
    await expect(page.getByRole('alert')).toContainText('Choose a population')
  })

  test('runs every user in the population and records each one', async ({ page }) => {
    await seedLab(page)
    await createExperiment(page)
    await expect(page.locator('.lifecycle li.on')).toHaveText(['Configured', 'Validated'])
    await runAndWait(page)
    await expect(page.locator('.ex-results tbody tr')).toHaveCount(6)
    const out = await outcomes(page)
    expect(out.every(o => ['Completed', 'Gave up', 'Failed', 'Over time'].includes(o))).toBe(true)
    await expect(page.locator('.kpi').first()).toContainText(/\d+%/)
    await expect(page.locator('.lifecycle li.on')).toContainText(['Finished'])

    // Each row opens its full session
    await page.locator('.ex-results tbody tr').first().getByRole('link').click()
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Session')
    await expect(page.locator('.lead')).toContainText('SU-001')

    // Kept after a reload, and listed with its result
    await page.goto('mirrora/index.html#/experiments')
    await expect(page.locator('.pop-row')).toContainText('1 run')
    await expect(page.locator('.ex-sum')).toContainText('completed in the last run')
  })

  test('running again repeats the same outcomes, and earlier runs stay available', async ({ page }) => {
    await seedLab(page)
    await createExperiment(page, { name: 'Repeat check', task: 'Noor Bakehouse' })
    await runAndWait(page)
    const first = await outcomes(page)
    const firstTimes = await page.locator('.ex-results tbody tr td:nth-child(5)').allInnerTexts()
    await runAndWait(page)
    expect(await outcomes(page)).toEqual(first)
    expect(await page.locator('.ex-results tbody tr td:nth-child(5)').allInnerTexts()).toEqual(firstTimes)
    await expect(page.locator('.res-head select option')).toHaveCount(2)
    await expect(page.locator('.res-head h2')).toContainText('run 2 of 2')
  })

  test('a time limit turns slow successes into failures', async ({ page }) => {
    await seedLab(page)
    await createExperiment(page, { name: 'Strict', limit: 30 })
    await runAndWait(page)
    await expect(page.locator('.ex-results tbody')).toContainText('Over time')
    await expect(page.locator('.issue-counts')).toContainText('Over the time limit')
  })

  test('a run can be stopped part way', async ({ page }) => {
    await seedLab(page)
    await createExperiment(page, { name: 'Stop me' })
    await page.getByLabel('Speed').selectOption({ label: 'Watch each step' })
    await page.getByRole('button', { name: 'Run experiment' }).click()
    await expect(page.locator('.stage iframe')).toBeVisible()
    await page.waitForTimeout(2500)
    await page.getByRole('button', { name: 'Stop' }).click()
    await expect(page.getByRole('button', { name: 'Run again' })).toBeVisible({ timeout: 20000 })
    await expect(page.locator('.res-head select, .ex-results')).toBeVisible()
    const waiting = await page.locator('.ex-results tbody tr', { hasText: 'Waiting' }).count()
    expect(waiting).toBeGreaterThan(0)
  })

  for (const path of ['#/experiments/new', '#/experiments']) {
    test(`no accessibility violations on ${path}`, async ({ page }) => {
      await seedLab(page)
      await page.goto('mirrora/index.html' + path)
      await page.waitForTimeout(300)
      const { violations } = await new AxeBuilder({ page }).analyze()
      expect(violations.map(v => `${v.id}: ${v.nodes.map(n => n.target).join(' | ')}`)).toEqual([])
    })
  }
})
