import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

// MIRRORA: the app shell, navigation and every section are reachable and accessible.
const SECTIONS = ['Overview', 'Profiles', 'Populations', 'Experiments', 'Live runs', 'Analytics', 'Reports']

test.describe('MIRRORA', () => {
  test('opens on the overview without script errors', async ({ page }) => {
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    await page.goto('mirrora/index.html')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('a hundred different visitors')
    await expect(page.getByRole('navigation', { name: 'MIRRORA sections' }).getByRole('link')).toHaveCount(SECTIONS.length)
    await expect(page.locator('.inside > li')).toHaveCount(7)
    await expect(page.locator('.soon')).toHaveCount(0)
    expect(errors).toEqual([])
  })

  test('every section is reachable from the sidebar and says what it does', async ({ page }) => {
    await page.goto('mirrora/index.html')
    const nav = page.getByRole('navigation', { name: 'MIRRORA sections' })
    for (const name of SECTIONS) {
      await nav.getByRole('link', { name: new RegExp('^' + name) }).click()
      await expect(nav.getByRole('link', { name: new RegExp('^' + name) })).toHaveAttribute('aria-current', 'page')
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await expect(page).toHaveTitle(new RegExp(`^${name} · MIRRORA`))
    }
  })

  test('the sample study is set up once and opens ready to run', async ({ page }) => {
    await page.goto('mirrora/index.html')
    await page.evaluate(() => localStorage.removeItem('mirrora:v1'))
    await page.reload()
    await page.getByRole('button', { name: 'Set up a sample study' }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Noor Bakehouse: order two pastries (sample)')
    await expect(page.getByRole('button', { name: 'Run experiment' })).toBeEnabled()
    await page.goto('mirrora/index.html')
    await page.getByRole('button', { name: 'Open the sample study' }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Noor Bakehouse: order two pastries (sample)')
    const lab = await page.evaluate(() => JSON.parse(localStorage.getItem('mirrora:v1')))
    expect(lab.experiments).toHaveLength(1)
    expect(lab.populations.filter(p => p.name === 'Bakery visitors (sample)')).toHaveLength(1)
    expect(lab.populations[0].size).toBe(12)
  })

  test('a section link works when opened directly', async ({ page }) => {
    await page.goto('mirrora/index.html#/reports')
    await expect(page.getByRole('heading', { level: 1, name: 'Reports' })).toBeVisible()
    await expect(page.getByText('No reports yet')).toBeVisible()
  })

  test('the menu opens and closes on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('mirrora/index.html')
    const nav = page.getByRole('navigation', { name: 'MIRRORA sections' })
    await expect(nav).toBeHidden()
    await page.getByRole('button', { name: 'Menu' }).click()
    await expect(nav).toBeVisible()
    await nav.getByRole('link', { name: /^Profiles/ }).click()
    await expect(nav).toBeHidden()
    await expect(page.getByRole('heading', { level: 1, name: 'Profiles' })).toBeVisible()
  })

  for (const hash of ['', '#/experiments']) {
    test(`has no accessibility violations (${hash || 'overview'})`, async ({ page }) => {
      await page.goto('mirrora/index.html' + hash)
      await page.waitForTimeout(300)
      const { violations } = await new AxeBuilder({ page }).analyze()
      expect(violations.map(v => `${v.id}: ${v.nodes.length}`)).toEqual([])
    })
  }
})
