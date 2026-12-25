// MIRRORA browser engine. Drives one synthetic user through a task on a page in an iframe
// (same origin: BrightStack's own demo sites). It only acts on what is on screen, uses the
// user's settings to decide how to look for things, and records every step it takes.
//
// Time is simulated: each action adds the seconds a person with these settings would plausibly
// spend on it. These are model estimates, not measurements of real people.

import { rng } from './model.js'

const WPM = { beginner: 170, intermediate: 230, advanced: 300 }
const CLICK_S = { beginner: 1.8, intermediate: 1.2, advanced: 0.8 }
const TYPE_S = { beginner: 0.38, intermediate: 0.26, advanced: 0.18 }
const NAMES = ['Ayesha', 'Bilal', 'Sara', 'Usman', 'Hira', 'Zain', 'Maryam', 'Omar', 'Fatima', 'Ali']
const INTERACTIVE = 'a[href],button,input,select,textarea,[role=button],[onclick],[tabindex]'
const MAX_ACTIONS = 90

export function hashSeed(...parts) {
  let h = 2166136261
  for (const c of parts.join('|')) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) }
  return h >>> 0
}

const sleep = ms => new Promise(r => setTimeout(r, ms))
const clean = s => String(s || '').replace(/\s+/g, ' ').trim()

export function accessibleName(el) {
  const doc = el.ownerDocument
  const aria = el.getAttribute('aria-label')
  if (aria) return clean(aria)
  const by = el.getAttribute('aria-labelledby')
  if (by) return clean(by.split(/\s+/).map(id => doc.getElementById(id)?.textContent).join(' '))
  if (el.id) { const l = doc.querySelector(`label[for="${CSS.escape(el.id)}"]`); if (l) return clean(l.textContent) }
  const wrap = el.closest('label'); if (wrap && /^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) return clean(wrap.textContent)
  return clean(el.innerText || el.value || el.getAttribute('placeholder') || el.getAttribute('title') || '')
}

function isShown(el) {
  if (!el.isConnected || !el.getClientRects().length) return false
  const win = el.ownerDocument.defaultView
  for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
    const s = win.getComputedStyle(n)
    if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) return false
  }
  const r = el.getBoundingClientRect()
  return r.width > 1 && r.height > 1
}

function inView(el) {
  const win = el.ownerDocument.defaultView
  const r = el.getBoundingClientRect()
  return r.bottom > 0 && r.right > 0 && r.top < win.innerHeight && r.left < win.innerWidth && r.top + r.height / 2 < win.innerHeight
}

// How well a control's name matches what the user is looking for: exact 4, starts with 3,
// whole word 2, anywhere 1, not at all 0.
export function matchScore(name, wanted) {
  const n = name.toLowerCase()
  return Math.max(0, ...wanted.map(w => {
    const x = w.toLowerCase()
    if (n === x) return 4
    if (n.startsWith(x)) return 3
    if (new RegExp(`(^|[^a-z])${x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^a-z])`).test(n)) return 2
    return n.includes(x) ? 1 : 0
  }))
}

const isDisabled = el => el.disabled || el.getAttribute('aria-disabled') === 'true'
const keyboardReachable = el => !isDisabled(el) && el.tabIndex >= 0 && !el.closest('[inert]')

// Ancestor that holds `text` and only this one matching control, e.g. the product card around an Add button.
function nearMatches(el, css, text) {
  let n = el.parentElement
  for (let i = 0; i < 6 && n; i++, n = n.parentElement) {
    if (n.querySelectorAll(css).length > 1) return false
    if ((n.innerText || '').toLowerCase().includes(text.toLowerCase())) return true
  }
  return false
}

export async function runSession({ frame, task, params, seed = 1, speed = 300, onEvent = () => {}, signal, who = 'SU' }) {
  const rand = rng(seed)
  const events = []
  const issues = []
  let t = 0
  let actions = 0
  const exp = params.experience
  const typeRate = TYPE_S[exp]
  const persona = makePersona(rand, params)

  const log = (kind, detail = {}) => {
    const e = { n: events.length + 1, t: Math.round(t * 10) / 10, kind, ...detail }
    events.push(e); onEvent(e)
    return e
  }
  const issue = (type, detail) => { issues.push({ type, step: detail.step, detail: detail.text, at: events.length }) }
  const pause = async (ms = speed) => { if (ms) await sleep(ms) }

  // Load the page
  await new Promise((resolve, reject) => {
    const done = () => { frame.removeEventListener('load', done); resolve() }
    frame.addEventListener('load', done)
    frame.src = task.url + (task.url.includes('?') ? '&' : '?') + 'mirrora=' + seed
    setTimeout(() => reject(new Error('The page took too long to load.')), 20000)
  })
  const win = frame.contentWindow
  const doc = frame.contentDocument
  await sleep(250)
  doc.querySelector('bs-guide')?.remove()
  if (params.access === 'low-vision') doc.documentElement.style.zoom = '2'
  if (params.access === 'reduced-motion') {
    const st = doc.createElement('style'); st.textContent = '*{animation:none!important;transition:none!important;scroll-behavior:auto!important}'; doc.head.append(st)
  }
  // The site may not leave the test environment or open real dialogs.
  win.alert = msg => { log('dialog', { detail: clean(msg).slice(0, 120) }); issue('dialog', { text: clean(msg).slice(0, 120) }) }
  win.confirm = msg => { log('dialog', { detail: clean(msg).slice(0, 120) }); return true }
  win.prompt = () => null
  win.open = url => { log('blocked', { detail: `Tried to open ${String(url).slice(0, 80)}` }); return null }
  doc.addEventListener('click', e => {
    const a = e.target.closest?.('a[href]')
    if (!a) return
    const u = new URL(a.href, doc.baseURI)
    if (u.origin !== location.origin) { e.preventDefault(); log('blocked', { detail: `Link to ${u.hostname} not followed (outside the test site)` }) }
  }, true)

  let mutations = 0
  const mo = new win.MutationObserver(list => { mutations += list.length })
  mo.observe(doc.documentElement, { subtree: true, childList: true, attributes: true, characterData: true })

  log('start', { detail: `${who} opens ${task.site}`, url: task.url })
  const visibleWords = () => {
    const total = (doc.body.innerText || '').split(/\s+/).length
    return Math.round(total * Math.min(1, win.innerHeight / Math.max(win.innerHeight, doc.documentElement.scrollHeight)))
  }
  const look = (factor = 1) => {
    const words = visibleWords()
    const share = 0.08 + 0.06 * params.readsDetail
    t += (words * share / (WPM[exp] / 60)) * factor + 0.6
  }

  function candidates(step) {
    let els
    if (step.fill) {
      els = [...doc.querySelectorAll('input,textarea,select')].filter(el => step.field.some(f => accessibleName(el).toLowerCase().includes(f.toLowerCase())))
    } else if (step.css) {
      els = [...doc.querySelectorAll(step.css)]
      if (step.near) els = els.filter(el => nearMatches(el, step.css, step.near))
    } else {
      // Prefer the closest match: “Bag (2)” over “+ Add to Bag” when the user is looking for the bag.
      const scored = [...doc.querySelectorAll(INTERACTIVE)].filter(isShown).map(el => [el, matchScore(accessibleName(el), step.text)]).filter(([, sc]) => sc > 0)
      const best = Math.max(0, ...scored.map(([, sc]) => sc))
      return scored.filter(([, sc]) => sc === best).map(([el]) => el)
    }
    return els.filter(isShown)
  }

  async function settle() {
    await sleep(140)
    await new Promise(r => win.requestAnimationFrame(() => r()))
  }

  async function activate(el, step) {
    if (params.access === 'keyboard-only') {
      if (!keyboardReachable(el)) {
        log('blocked', { step: step.id, target: accessibleName(el).slice(0, 60), detail: 'Can’t reach this control with the Tab key' })
        issue('keyboard', { step: step.id, text: `“${accessibleName(el).slice(0, 40)}” can’t be reached with the keyboard` })
        return 'blocked'
      }
      const order = [...doc.querySelectorAll(INTERACTIVE)].filter(e => isShown(e) && keyboardReachable(e))
      const from = Math.max(0, order.indexOf(doc.activeElement))
      const presses = Math.max(1, Math.abs(order.indexOf(el) - from))
      t += presses * 0.4
      log('tab', { step: step.id, target: accessibleName(el).slice(0, 60), detail: `${presses} Tab ${presses === 1 ? 'press' : 'presses'}` })
    }
    for (let attempt = 0; attempt <= params.retries; attempt++) {
      const before = mutations, scroll = win.scrollY, hash = win.location.hash
      el.focus({ preventScroll: true })
      el.click()
      t += CLICK_S[exp]
      await settle()
      if (mutations !== before || win.scrollY !== scroll || win.location.hash !== hash) return 'ok'
      if (attempt < params.retries) { log('retry', { step: step.id, target: accessibleName(el).slice(0, 60), detail: 'Nothing seemed to happen, clicking again' }); await pause(speed / 2) }
    }
    log('no-response', { step: step.id, target: accessibleName(el).slice(0, 60), detail: 'Gave up on this control: no visible response' })
    issue('no-response', { step: step.id, text: `“${accessibleName(el).slice(0, 40)}” gave no visible response` })
    return 'dead'
  }

  async function fill(el, step, value) {
    el.focus({ preventScroll: true })
    const proto = el.tagName === 'TEXTAREA' ? win.HTMLTextAreaElement.prototype : win.HTMLInputElement.prototype
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, value)
    el.dispatchEvent(new win.Event('input', { bubbles: true }))
    el.dispatchEvent(new win.Event('change', { bubbles: true }))
    t += value.length * typeRate + 0.5
    log('type', { step: step.id, target: accessibleName(el).slice(0, 60), detail: `Typed “${value}”` })
  }

  function choose(list, step) {
    if (step.pick !== 'by-decision' || params.decision === 'first-match') return { el: list[0] }
    if (params.decision === 'cheapest' && step.price) {
      const best = [...list].sort((a, b) => step.price(a) - step.price(b))[0]
      t += list.length * 1.2
      return { el: best, note: `Compared ${list.length} prices, picked the cheapest` }
    }
    const shown = list.slice(0, Math.min(3, list.length))
    t += shown.length * (1.5 + params.readsDetail * 0.3)
    return { el: shown[Math.floor(rand() * shown.length)], note: `Compared ${shown.length} options` }
  }

  async function moveToward(step, state) {
    const nav = [...doc.querySelectorAll('header a[href], nav a[href], header button, nav button')].filter(isShown)
    if (params.navigation === 'search' && !state.noSearch) {
      const box = [...doc.querySelectorAll('input')].find(i => isShown(i) && (i.type === 'search' || /search/i.test(accessibleName(i) + i.name)))
      if (box) { await fill(box, step, (step.near || step.text?.[0] || '').toLowerCase()); return 'search' }
      state.noSearch = true
      log('look', { step: step.id, detail: 'Looked for a search box and found none, so started scrolling' })
      issue('no-search', { step: step.id, text: 'No search box for users who search first' })
      return 'look'
    }
    if (params.navigation === 'menus' && step.via && !state.usedVia) {
      const link = nav.find(a => step.via.some(v => accessibleName(a).toLowerCase().includes(v.toLowerCase())))
      state.usedVia = true
      if (link) {
        const before = win.scrollY
        link.click(); t += CLICK_S[exp]; await settle(); await sleep(250)
        log('nav', { step: step.id, target: accessibleName(link).slice(0, 60), detail: win.scrollY !== before ? 'Used the menu to jump to the section' : 'Clicked the menu link' })
        return 'nav'
      }
    }
    if (step.fallback && state.wraps > 0) {
      const fb = [...doc.querySelectorAll(INTERACTIVE)].find(e => isShown(e) && step.fallback.some(f => accessibleName(e).toLowerCase().includes(f.toLowerCase())))
      if (fb && state.fallbacks < 3) {
        state.fallbacks++
        fb.scrollIntoView({ block: 'center' })
        fb.click(); t += CLICK_S[exp]; await settle()
        log('click', { step: step.id, target: accessibleName(fb).slice(0, 60), detail: 'Nothing usable here, tried the next page' })
        return 'fallback'
      }
    }
    const max = doc.documentElement.scrollHeight - win.innerHeight
    if (win.scrollY >= max - 4) {
      win.scrollTo(0, 0); state.wraps++
      t += 1.2
      log('scroll', { step: step.id, detail: 'Reached the bottom, went back to the top' })
    } else {
      win.scrollBy(0, Math.round(win.innerHeight * 0.75)); t += 1
      log('scroll', { step: step.id, detail: 'Scrolled down' })
    }
    return 'scroll'
  }

  const stallLimit = params.patience + 1
  let outcome = null, reason = ''
  const done = new Set()
  let fixes = 0
  let lastSubmit = -1

  try {
    let i = 0
    while (i < task.steps.length) {
      const step = task.steps[i]
      const state = { noSearch: false, usedVia: false, wraps: 0, fallbacks: 0, detoured: false, dead: new Set() }
      const errBefore = task.errorSelector ? clean(doc.querySelector(task.errorSelector)?.textContent) : ''
      let stall = 0, progressed = false
      log('goal', { step: step.id, detail: step.say })
      while (!progressed) {
        if (signal?.aborted) { outcome = 'stopped'; reason = 'Stopped by you'; break }
        if (++actions > MAX_ACTIONS) { outcome = 'failed'; reason = 'Took too many actions'; break }
        await pause()
        look()
        const all = candidates(step)
        const visible = all.filter(inView)
        // A partial label match (“+ Add to Bag” when looking for the bag) is only accepted after the
        // user has looked over the whole page once and found nothing closer.
        const weak = !step.fill && !step.css && visible.length && matchScore(accessibleName(visible[0]), step.text) < 3
        const usable = (weak && state.wraps === 0) ? [] : visible.filter(el => !isDisabled(el) && !state.dead.has(el))
        // Low goal focus: now and then wander to another part of the page. Costs time, not patience.
        if (!usable.length && !state.detoured && actions > 1 && rand() < (10 - params.goalFocus) / 60) {
          state.detoured = true
          const nav = [...doc.querySelectorAll('header a[href^="#"]:not([href="#"]), nav a[href^="#"]:not([href="#"])')].filter(isShown)
          const a = nav[Math.floor(rand() * nav.length)]
          if (a) { a.click(); t += CLICK_S[exp] + 4; await settle(); log('detour', { step: step.id, target: accessibleName(a).slice(0, 60), detail: 'Wandered off to look at another part of the site' }); continue }
        }
        if (usable.length) {
          const { el, note } = choose(usable, step)
          if (weak) {
            log('look', { step: step.id, target: accessibleName(el).slice(0, 60), detail: `Couldn’t find “${step.text[0]}”, so tried the closest thing` })
            issue('weak-match', { step: step.id, text: `No control labelled “${step.text[0]}” was found; the user tried “${accessibleName(el).slice(0, 40)}” instead` })
          }
          onEvent({ kind: 'focus', rect: el.getBoundingClientRect(), live: true })
          if (note) log('compare', { step: step.id, detail: note })
          let result
          if (step.fill) {
            const value = persona[step.fill]()
            await fill(el, step, value); result = 'ok'
          } else {
            result = await activate(el, step)
            if (result === 'ok') log('click', { step: step.id, target: accessibleName(el).slice(0, 60), ok: true })
          }
          if (result === 'ok') { progressed = true; done.add(step.id); break }
          if (result === 'dead') state.dead.add(el)
          if (result === 'blocked') { outcome = 'failed'; reason = `Couldn’t reach “${accessibleName(el).slice(0, 40)}” with the keyboard`; break }
          stall += 2
        } else {
          if (visible.length && !usable.length && !weak) {
            log('look', { step: step.id, target: accessibleName(visible[0]).slice(0, 60), detail: 'Found it, but it’s disabled' })
            issue('disabled', { step: step.id, text: `“${accessibleName(visible[0]).slice(0, 40)}” was disabled when needed` })
          }
          await moveToward(step, state)
          stall++
        }
        if (stall > stallLimit || state.wraps >= 2) {
          outcome = 'abandoned'
          reason = `Gave up trying to: ${step.say.toLowerCase()}`
          issue('not-found', { step: step.id, text: `Couldn’t ${step.say.toLowerCase()} within their patience` })
          break
        }
      }
      if (outcome) break

      // Did the site show an error after this step?
      await settle()
      // Forms show errors when submitted, so only a click can produce a new one. A message still on
      // screen from before doesn't count again while the user is fixing the field.
      const errText = task.errorSelector ? clean(doc.querySelector(task.errorSelector)?.textContent) : ''
      if (errText && !step.fill && (errText !== errBefore || i === lastSubmit)) {
        log('error', { step: step.id, detail: errText.slice(0, 120) })
        issue('form-error', { step: step.id, text: errText.slice(0, 120) })
        t += 2 + params.readsDetail * 0.4
        if (++fixes > 2) { outcome = 'abandoned'; reason = 'Kept getting a form error'; break }
        const back = task.steps.findIndex(s => s.fill && s.field.some(f => errText.toLowerCase().includes(f.toLowerCase()) || (s.fill === 'phone' && /number|mobile|phone/i.test(errText))))
        if (back >= 0) { persona.learn(task.steps[back].fill); lastSubmit = i; i = back; continue }
      }
      i++
    }

    if (!outcome) {
      await sleep(300)
      const ok = successReached(doc, win, task.success)
      outcome = ok ? 'completed' : 'failed'
      reason = ok ? 'Task finished and the site confirmed it' : 'Did every step but the site showed no confirmation'
      if (!ok) issue('no-confirmation', { text: 'No confirmation after the last step' })
    }
  } catch (err) {
    outcome = 'error'; reason = err.message
  } finally {
    mo.disconnect()
  }
  log('end', { detail: reason, outcome })
  return { outcome, reason, seconds: Math.round(t), actions, events, issues, persona: persona.public }
}

export function successReached(doc, win, s) {
  const el = doc.querySelector(s.selector)
  if (!el) return false
  if (s.visible && !isShown(el)) return false
  const text = el.innerText || el.textContent || ''
  for (const want of [].concat(s.text || [])) if (!text.includes(want)) return false
  for (const not of [].concat(s.notText || [])) if (text.includes(not)) return false
  return isShown(el)
}

// What a synthetic user types. Beginners sometimes type a phone number in a form the site rejects,
// and learn the right format after seeing the error.
function makePersona(rand, params) {
  const name = NAMES[Math.floor(rand() * NAMES.length)]
  const careless = params.experience === 'beginner' ? 0.45 : params.experience === 'intermediate' ? 0.15 : 0.03
  let learned = new Set()
  const formats = ['0300 1234567', '0300-1234567', '+92 300 1234567']
  return {
    name: () => name,
    phone: () => (!learned.has('phone') && rand() < careless) ? '300 123456' : formats[Math.floor(rand() * formats.length)],
    learn: k => learned.add(k),
    public: { name },
  }
}
