import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

// MIRRORA, build step 1: the app shell, navigation and every section are reachable and accessible.
const SECTIONS = ['Overview', 'Profiles', 'Populations', 'Experiments', 'Live runs', 'Analytics', 'Reports']

test.describe('MIRRORA', () => {
  test('opens on the overview without script errors', async ({ page }) => {
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    await page.goto('mirrora/index.html')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('a hundred different visitors')
    await expect(page.getByRole('navigation', { name: 'MIRRORA sections' }).getByRole('link')).toHaveCount(SECTIONS.length)
    await expect(page.locator('.step')).toHaveCount(6)
    await expect(page.locator('.step.done')).toContainText('Foundation')
    await expect(page.locator('.step.now')).toContainText('Profiles and populations')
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

  test('a section link works when opened directly', async ({ page }) => {
    await page.goto('mirrora/index.html#/reports')
    await expect(page.getByRole('heading', { level: 1, name: 'Reports' })).toBeVisible()
    await expect(page.getByText('Arrives in build step 5')).toBeVisible()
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
