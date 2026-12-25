import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { readFileSync } from 'node:fs'
import { allocate, generateMembers, cleanParams, TEMPLATES } from '../src/mirrora/model.js'

// MIRRORA, build step 2: synthetic profiles and populations.

test.describe('MIRRORA model', () => {
  test('allocate always adds up to the population size', () => {
    for (const size of [1, 7, 20, 33, 50]) {
      const parts = allocate(size, [{ profileId: 'a', weight: 50 }, { profileId: 'b', weight: 30 }, { profileId: 'c', weight: 20 }])
      expect(parts.reduce((s, p) => s + p.count, 0)).toBe(size)
    }
    expect(allocate(20, [{ profileId: 'a', weight: 50 }, { profileId: 'b', weight: 30 }, { profileId: 'c', weight: 20 }]).map(p => p.count)).toEqual([10, 6, 4])
    expect(allocate(10, [{ profileId: 'a', weight: 1 }, { profileId: 'b', weight: 1 }, { profileId: 'c', weight: 1 }]).map(p => p.count).sort()).toEqual([3, 3, 4])
  })

  test('the same seed gives the same users, a different seed different ones', () => {
    const pop = { size: 20, seed: 42, variation: 2, mix: [{ profileId: 't-first-time', weight: 1 }, { profileId: 't-impatient', weight: 1 }] }
    const a = generateMembers(pop, TEMPLATES), b = generateMembers(pop, TEMPLATES), c = generateMembers({ ...pop, seed: 43 }, TEMPLATES)
    expect(a).toEqual(b)
    expect(a).not.toEqual(c)
    expect(a.map(m => m.id)).toEqual(Array.from({ length: 20 }, (_, i) => `SU-${String(i + 1).padStart(3, '0')}`))
  })

  test('variation stays within bounds and zero variation copies the profile exactly', () => {
    const exact = generateMembers({ size: 5, seed: 9, variation: 0, mix: [{ profileId: 't-researcher', weight: 1 }] }, TEMPLATES)
    exact.forEach(m => expect(m.params).toEqual(TEMPLATES.find(t => t.id === 't-researcher').params))
    const varied = generateMembers({ size: 50, seed: 5, variation: 2, mix: [{ profileId: 't-impatient', weight: 1 }] }, TEMPLATES)
    varied.forEach(m => {
      expect(m.params.patience).toBeGreaterThanOrEqual(1); expect(m.params.patience).toBeLessThanOrEqual(10)
      expect(Math.abs(m.params.goalFocus - 9)).toBeLessThanOrEqual(2)
    })
  })

  test('cleanParams repairs bad values', () => {
    const p = cleanParams({ experience: 'wizard', patience: 99, readsDetail: -3, device: 'mobile' })
    expect(p.experience).toBe('beginner'); expect(p.patience).toBe(10); expect(p.readsDetail).toBe(0); expect(p.device).toBe('mobile')
  })
})

test.describe('MIRRORA profiles and populations', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('mirrora/index.html')
    await page.evaluate(() => localStorage.removeItem('mirrora:v1'))
  })

  test('templates are listed and a template can be copied, edited and kept after reload', async ({ page }) => {
    await page.goto('mirrora/index.html#/profiles')
    await expect(page.getByRole('heading', { name: /^Templates/ })).toBeVisible()
    await expect(page.locator('section:has(#tpl-h) .card')).toHaveCount(10)
    await expect(page.getByText('You haven’t made any profiles yet')).toBeVisible()

    const card = page.locator('.card', { hasText: 'Impatient shopper' })
    await card.getByRole('button', { name: 'Copy and edit' }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Edit Impatient shopper (copy)')
    await page.getByLabel('Name').fill('Lunch-break office worker')
    await page.getByLabel(/^Patience/).fill('3')
    await page.getByRole('group', { name: 'Device' }).getByRole('radio', { name: 'mobile' }).check()
    await page.getByRole('button', { name: 'Save profile' }).click()

    const mine = page.locator('section:has(#mine-h) .card')
    await expect(mine).toHaveCount(1)
    await expect(mine).toContainText('Lunch-break office worker')
    await expect(mine).toContainText('mobile')
    await page.reload()
    await mine.getByRole('button', { name: 'Show all settings' }).click()
    await expect(mine.locator('.psum')).toContainText('3/10')
  })

  test('a new profile needs a name, and a profile can be deleted', async ({ page }) => {
    await page.goto('mirrora/index.html#/profiles/new')
    await page.getByRole('button', { name: 'Save profile' }).click()
    await expect(page.getByText('Give the profile a name.')).toBeVisible()
    await page.getByLabel('Name').fill('Night owl')
    await page.getByRole('button', { name: 'Save profile' }).click()
    const mine = page.locator('section:has(#mine-h) .card')
    await expect(mine).toHaveCount(1)
    page.once('dialog', d => d.accept())
    await mine.getByRole('button', { name: 'Delete' }).click()
    await expect(mine).toHaveCount(0)
  })

  test('a population is built from a mix and its counts add up', async ({ page }) => {
    await page.goto('mirrora/index.html#/populations/new')
    await page.getByLabel('Name').fill('Lunch rush')
    await page.getByLabel(/^Synthetic users/).fill('20')
    await page.getByLabel('Share for profile 1').fill('50')
    await page.getByLabel('Share for profile 2').fill('30')
    await page.getByRole('button', { name: 'Add a profile' }).click()
    await page.getByLabel('Profile 3', { exact: true }).selectOption({ label: 'Impatient shopper' })
    await page.getByLabel('Share for profile 3').fill('20')
    await expect(page.locator('.mix-row .alloc')).toHaveText(['10 users', '6 users', '4 users'])
    await page.getByRole('button', { name: 'Create population' }).click()

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Lunch rush')
    await expect(page.locator('.members tbody tr')).toHaveCount(20)
    await expect(page.locator('.legend')).toContainText('First-time visitor: 10')
    await expect(page.locator('.legend')).toContainText('Mobile-first user: 6')
    await expect(page.locator('.legend')).toContainText('Impatient shopper: 4')

    const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export JSON' }).click()])
    const data = JSON.parse(readFileSync(await download.path(), 'utf8'))
    expect(data.members).toHaveLength(20)
    expect(data.population.name).toBe('Lunch rush')

    await page.goto('mirrora/index.html#/populations')
    await expect(page.locator('.pop-row')).toHaveCount(1)
    await expect(page.locator('.pop-row')).toContainText('20 synthetic users · 3 profiles')
  })

  test('a population needs a name and at least one share', async ({ page }) => {
    await page.goto('mirrora/index.html#/populations/new')
    await page.getByRole('button', { name: 'Create population' }).click()
    await expect(page.getByText('Give the population a name.')).toBeVisible()
    await page.getByLabel('Name').fill('Empty')
    await page.getByLabel('Share for profile 1').fill('0')
    await page.getByLabel('Share for profile 2').fill('0')
    await page.getByRole('button', { name: 'Create population' }).click()
    await expect(page.getByText('Add at least one profile with a share above 0.')).toBeVisible()
  })

  test('deleting a profile removes it from population mixes', async ({ page }) => {
    await page.goto('mirrora/index.html#/profiles/new')
    await page.getByLabel('Name').fill('Temp profile')
    await page.getByRole('button', { name: 'Save profile' }).click()
    await page.goto('mirrora/index.html#/populations/new')
    await page.getByLabel('Name').fill('Uses temp')
    await page.getByLabel('Profile 1', { exact: true }).selectOption({ label: 'Temp profile' })
    await page.getByRole('button', { name: 'Create population' }).click()
    await expect(page.locator('.legend')).toContainText('Temp profile')
    await page.goto('mirrora/index.html#/profiles')
    page.once('dialog', d => d.accept())
    await page.locator('section:has(#mine-h) .card').getByRole('button', { name: 'Delete' }).click()
    await page.goto('mirrora/index.html#/populations')
    await expect(page.locator('.pop-row')).toContainText('1 profile')
  })

  test('the population builder fits a phone screen without sideways scrolling', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('mirrora/index.html#/populations/new')
    await expect(page.locator('.members')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  })

  for (const hash of ['#/profiles', '#/profiles/new', '#/populations/new']) {
    test(`no accessibility violations on ${hash}`, async ({ page }) => {
      await page.goto('mirrora/index.html' + hash)
      await page.waitForTimeout(300)
      const { violations } = await new AxeBuilder({ page }).analyze()
      expect(violations.map(v => `${v.id}: ${v.nodes.map(n => n.target).join(' | ')}`)).toEqual([])
    })
  }
})
