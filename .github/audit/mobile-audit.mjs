// Phone-width audit of every built page: horizontal overflow, elements past the screen edge,
// overlapping buttons in the home hero, and a first-screen screenshot of each page.
import { chromium } from '@playwright/test'
import { readdirSync, statSync, mkdirSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'

const dist = 'dist', base = 'http://localhost:4300/', out = 'audit-out'
mkdirSync(out, { recursive: true })
const pages = []
;(function walk(d){ for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (f.endsWith('.html')) pages.push(relative(dist, p)) } })(dist)
pages.sort()

const browser = await chromium.launch()
const results = []
for (const width of [360, 390]) {
  const ctx = await browser.newContext({ viewport: { width, height: 800 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true })
  for (const p of pages) {
    const page = await ctx.newPage()
    const errors = []
    page.on('pageerror', e => errors.push(String(e.message).slice(0, 160)))
    try {
      await page.goto(base + p, { waitUntil: 'load', timeout: 30000 })
      await page.waitForTimeout(1500)
      // Scroll through so reveal animations run, then back to the top.
      await page.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += 500) { scrollTo(0, y); await new Promise(r => setTimeout(r, 60)) } scrollTo(0, 0) })
      await page.waitForTimeout(800)
      const r = await page.evaluate(() => {
        const vw = document.documentElement.clientWidth
        const clipped = el => { for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) { const o = getComputedStyle(a).overflowX; if (o !== 'visible') return true } return false }
        const off = []
        for (const el of document.querySelectorAll('body *')) {
          const cs = getComputedStyle(el)
          if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0 || cs.position === 'fixed') continue
          const b = el.getBoundingClientRect()
          if (!b.width || !b.height) continue
          if ((b.right > vw + 2 || b.left < -2) && !clipped(el)) {
            const id = el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '')
            off.push(`${id} [${Math.round(b.left)}..${Math.round(b.right)}] "${(el.textContent || '').trim().slice(0, 40)}"`)
          }
        }
        // Clickable things in the first two screens that sit on top of each other.
        const clicks = [...document.querySelectorAll('a,button,input,select')].filter(e => { const b = e.getBoundingClientRect(); const cs = getComputedStyle(e); return b.width > 4 && b.height > 4 && b.top < 1600 && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.05 })
        const overlaps = []
        for (let i = 0; i < clicks.length; i++) for (let j = i + 1; j < clicks.length; j++) {
          const a = clicks[i], c = clicks[j]
          if (a.contains(c) || c.contains(a)) continue
          const x = a.getBoundingClientRect(), y = c.getBoundingClientRect()
          const w = Math.min(x.right, y.right) - Math.max(x.left, y.left), h = Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top)
          if (w > 6 && h > 6) overlaps.push(`"${(a.textContent || a.getAttribute('aria-label') || a.tagName).trim().slice(0, 25)}" x "${(c.textContent || c.getAttribute('aria-label') || c.tagName).trim().slice(0, 25)}"`)
        }
        return { scrollW: document.documentElement.scrollWidth, vw, off: off.slice(0, 12), offCount: off.length, overlaps: overlaps.slice(0, 8) }
      })
      results.push({ page: p, width, ...r, errors: errors.slice(0, 3) })
      if (width === 390) await page.screenshot({ path: join(out, p.replace(/[\/]/g, '__') + '.png') })
    } catch (e) { results.push({ page: p, width, fail: String(e.message).slice(0, 200) }) }
    await page.close()
  }
  await ctx.close()
}
await browser.close()
writeFileSync(join(out, 'results.json'), JSON.stringify(results, null, 1))
for (const r of results) {
  const bad = r.fail || r.scrollW > r.vw || r.offCount || (r.overlaps && r.overlaps.length) || (r.errors && r.errors.length)
  console.log(`${bad ? 'ISSUE' : 'ok   '} ${r.width} ${r.page}` + (r.fail ? ` FAIL ${r.fail}` : ` scroll ${r.scrollW}/${r.vw} off ${r.offCount}`))
  if (bad) { for (const o of r.off || []) console.log('    off: ' + o); for (const o of r.overlaps || []) console.log('    overlap: ' + o); for (const o of r.errors || []) console.log('    js: ' + o) }
}
