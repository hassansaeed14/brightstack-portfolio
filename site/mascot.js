// Stacky: BrightStack's little helper, shown on every page of the site (the build adds this script
// to each page). Stacky greets visitors, explains the project on the current page, describes any
// project link the visitor hovers, suggests another project, and opens the site-wide search
// (Ctrl/Cmd+K). It lives in a shadow root so no page's CSS can change it, and it never covers
// the page's own bottom-right buttons (chat widgets, back-to-top).

import { PROJECTS, KINDS, CONTACT, projectFor, siteRoot } from './projects.js'

const ROOT = siteRoot(new URL('../', import.meta.url).href.replace(/assets\/$/, ''))
const url = h => new URL(h, ROOT).href
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const store = {
  get(k) { try { return localStorage.getItem('stacky:' + k) } catch { return null } },
  set(k, v) { try { localStorage.setItem('stacky:' + k, v) } catch { /* storage blocked */ } },
}
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const here = projectFor(location.pathname)
const pagePath = location.pathname.replace(/^.*brightstack-portfolio\//, '').replace(/^\//, '')
const isHome = pagePath === '' || pagePath === 'index.html'
const demos = PROJECTS.filter(p => p.k !== 'page')

const CSS = `
:host{all:initial}
*{box-sizing:border-box;margin:0;padding:0;font-family:'DM Sans',system-ui,-apple-system,'Segoe UI',sans-serif}
.dock{position:fixed;left:18px;bottom:var(--b,18px);z-index:2147482000;display:flex;align-items:flex-end;gap:10px;pointer-events:none}
.bot{pointer-events:auto;position:relative;width:96px;height:108px;border:0;background:none;cursor:pointer;filter:drop-shadow(0 14px 18px rgba(0,0,0,.55));transition:transform .5s cubic-bezier(.16,1,.3,1)}
.bot:hover{transform:translateY(-4px) scale(1.04)}
.bot:focus-visible{outline:2px solid #c9cdd3;outline-offset:4px;border-radius:16px}
.bot svg{width:100%;height:100%;overflow:visible}
.float{animation:bob 4.2s ease-in-out infinite}
.l1{animation:lift1 4.2s ease-in-out infinite}.l3{animation:lift3 4.2s ease-in-out infinite}
@keyframes bob{50%{transform:translateY(-5px)}}
@keyframes lift1{50%{transform:translateY(-2.5px)}}
@keyframes lift3{50%{transform:translateY(2px)}}
.eye{transform-box:fill-box;transform-origin:center;animation:blink 5s infinite}
@keyframes blink{0%,46%,50%,100%{transform:scaleY(1)}48%{transform:scaleY(.1)}}
.glow{animation:glow 2.4s ease-in-out infinite}
@keyframes glow{50%{opacity:.35}}
.arm{transform-box:fill-box;transform-origin:10% 50%}
.wave .arm{animation:wave .9s ease-in-out 2}
@keyframes wave{25%{transform:rotate(-38deg)}75%{transform:rotate(14deg)}}
.talk .mouth{animation:talk .28s ease-in-out infinite alternate}
.mouth{transform-box:fill-box;transform-origin:center}
@keyframes talk{to{transform:scaleY(2.4)}}
.hop{animation:hop .5s cubic-bezier(.16,1,.3,1)}
@keyframes hop{40%{transform:translateY(-12px) scale(1.05,.95)}}
.bubble{pointer-events:auto;position:relative;width:min(330px,calc(100vw - 120px));margin-bottom:46px;padding:14px 16px 14px;border:1px solid #2a2d32;border-radius:14px 14px 14px 4px;background:rgba(18,19,22,.97);backdrop-filter:blur(12px);color:#f2f3f5;font-size:14px;line-height:1.55;box-shadow:0 24px 60px -20px rgba(0,0,0,.9);opacity:0;transform:translateY(10px) scale(.96);transform-origin:0 100%;transition:opacity .35s,transform .45s cubic-bezier(.16,1,.3,1);visibility:hidden}
.bubble.on{opacity:1;transform:none;visibility:visible}
.who{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:6px;font-size:12px;color:#8e949c}
.who b{color:#c9cdd3;font-weight:600}
.x{width:28px;height:28px;margin:-6px -8px -6px 0;border:0;border-radius:8px;background:none;color:#8e949c;font-size:18px;line-height:1;cursor:pointer}
.x:hover{background:#1e2024;color:#f2f3f5}
.msg strong{font-weight:600}
.msg .k{display:inline-block;margin-bottom:4px;font-size:11.5px;letter-spacing:.08em;text-transform:uppercase;color:#8e949c}
.acts{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}
.acts a,.acts button{display:inline-flex;align-items:center;min-height:34px;padding:0 12px;border:1px solid #2a2d32;border-radius:9px;background:#17181c;color:#f2f3f5;font-size:13px;font-weight:600;text-decoration:none;cursor:pointer;transition:background .2s,border-color .2s}
.acts a:hover,.acts button:hover{border-color:#c9cdd3}
.acts .main{background:#f2f3f5;color:#0b0c0e;border-color:#f2f3f5}
.acts .main:hover{background:#fff}
.caret{display:inline-block;width:7px;height:14px;margin-left:2px;vertical-align:-2px;background:#c9cdd3;animation:caret .8s steps(1) infinite}
@keyframes caret{50%{opacity:0}}
/* search */
.scrim{position:fixed;inset:0;z-index:2147483000;display:none;align-items:flex-start;justify-content:center;padding:12vh 16px 16px;background:rgba(5,6,8,.72);backdrop-filter:blur(6px)}
.scrim.on{display:flex}
.pal{width:min(620px,100%);border:1px solid #2a2d32;border-radius:16px;background:#121316;box-shadow:0 40px 100px -30px #000;overflow:hidden;animation:pop .3s cubic-bezier(.16,1,.3,1)}
@keyframes pop{from{opacity:0;transform:translateY(-8px) scale(.98)}}
.pal label{display:flex;align-items:center;gap:10px;padding:0 16px;border-bottom:1px solid #1e2024}
.pal input{flex:1;height:56px;border:0;background:none;color:#f2f3f5;font-size:16px;outline:none}
.pal input::placeholder{color:#5f646b}
.pal kbd{padding:2px 7px;border:1px solid #2a2d32;border-radius:6px;color:#8e949c;font-size:12px}
.list{max-height:min(420px,56vh);overflow:auto;padding:6px}
.item{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:11px 12px;border-radius:10px;color:#c9cdd3;text-decoration:none;font-size:14.5px}
.item small{color:#5f646b;font-size:12px;white-space:nowrap}
.item span{display:block;color:#8e949c;font-size:12.5px;margin-top:2px}
.item.sel{background:#1e2024;color:#f2f3f5}
.empty{padding:22px;color:#8e949c;text-align:center;font-size:14px}
@media (max-width:600px){.bot{width:58px;height:66px}.bubble{margin-bottom:38px;font-size:13.5px}.dock{left:10px}}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
@media print{.dock,.scrim{display:none!important}}
`

// Stacky's body: three stacked rounded plates like the BrightStack mark, a visor face on the top
// plate, an antenna with a soft light and one waving arm.
const BOT = `
<svg viewBox="0 0 100 112" aria-hidden="true">
  <defs>
    <linearGradient id="pl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f2f3f5"/><stop offset=".45" stop-color="#9da2aa"/><stop offset="1" stop-color="#5f646b"/></linearGradient>
    <linearGradient id="pd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3d43"/><stop offset="1" stop-color="#17181c"/></linearGradient>
    <radialGradient id="eg"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#c9cdd3"/></radialGradient>
  </defs>
  <ellipse cx="50" cy="108" rx="26" ry="3.5" fill="#000" opacity=".45"/>
  <g class="float">
    <g class="l3"><path d="M50 72 L16 88 Q12 90 16 92.5 L46 107 Q50 109 54 107 L82 93 Q90 89 82 85 L54 72 Q50 70 50 72Z" fill="url(#pd)" stroke="url(#pl)" stroke-width="4" stroke-linejoin="round"/></g>
    <g><path d="M50 56 L16 72 Q12 74 16 76.5 L46 91 Q50 93 54 91 L82 77 Q90 73 82 69 L54 56 Q50 54 50 56Z" fill="url(#pd)" stroke="url(#pl)" stroke-width="4" stroke-linejoin="round"/></g>
    <g class="arm"><path d="M84 66 q10 -4 12 -14" fill="none" stroke="url(#pl)" stroke-width="4.5" stroke-linecap="round"/><circle cx="96" cy="51" r="4" fill="#c9cdd3"/></g>
    <g class="l1">
      <line x1="50" y1="14" x2="50" y2="4" stroke="url(#pl)" stroke-width="3" stroke-linecap="round"/>
      <circle cx="50" cy="4" r="4.2" fill="#f2f3f5"/><circle class="glow" cx="50" cy="4" r="8" fill="#f2f3f5" opacity=".7" style="filter:blur(3px)"/>
      <path d="M50 14 L12 32 Q7 34.5 12 37 L46 54 Q50 56 54 54 L84 39 Q93 34.5 84 30 L54 14 Q50 12 50 14Z" fill="url(#pd)" stroke="url(#pl)" stroke-width="4" stroke-linejoin="round"/>
      <path d="M50 22 L24 34 Q21 35.5 24 37 L47 48.5 Q50 50 53 48.5 L74 38 Q79 35.5 74 33 L53 22 Q50 20.5 50 22Z" fill="#0b0c0e"/>
      <g class="eyes"><ellipse class="eye" cx="41" cy="34" rx="3.6" ry="4.6" fill="url(#eg)"/><ellipse class="eye" cx="59" cy="34" rx="3.6" ry="4.6" fill="url(#eg)"/></g>
      <rect class="mouth" x="46" y="41.5" width="8" height="1.8" rx=".9" fill="#c9cdd3"/>
      <ellipse cx="34" cy="40" rx="3" ry="1.6" fill="#c9cdd3" opacity=".35"/><ellipse cx="66" cy="40" rx="3" ry="1.6" fill="#c9cdd3" opacity=".35"/>
    </g>
  </g>
</svg>`

class Stacky extends HTMLElement {
  connectedCallback() {
    const root = this.attachShadow({ mode: 'open' })
    root.innerHTML = `<style>${CSS}</style>
      <div class="dock" part="dock">
        <button class="bot" type="button" aria-label="Stacky, BrightStack's helper. Open the menu" aria-expanded="false">${BOT}</button>
        <div class="bubble" role="dialog" aria-live="polite" aria-label="Stacky says">
          <div class="who"><b>Stacky</b><span>BrightStack helper</span><button class="x" type="button" aria-label="Close">×</button></div>
          <div class="msg"></div><div class="acts"></div>
        </div>
      </div>
      <div class="scrim" role="dialog" aria-modal="true" aria-label="Search the site">
        <div class="pal"><label><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8e949c" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input type="text" placeholder="Search projects and pages" aria-label="Search projects and pages" autocomplete="off"><kbd>Esc</kbd></label><div class="list" role="listbox"></div></div>
      </div>`
    this.$ = s => root.querySelector(s)
    this.bot = this.$('.bot'); this.svg = this.bot.querySelector('svg'); this.bubble = this.$('.bubble')
    this.msg = this.$('.msg'); this.acts = this.$('.acts'); this.scrim = this.$('.scrim')
    this.input = this.$('.pal input'); this.list = this.$('.list')
    this.bot.addEventListener('click', () => this.bubble.classList.contains('on') && this.mode === 'menu' ? this.close() : this.menu())
    this.$('.x').addEventListener('click', () => { this.close(); store.set('quiet', '1') })
    this.acts.addEventListener('click', e => { const b = e.target.closest('button[data-a]'); if (b) this.act(b.dataset.a) })
    this.place(); addEventListener('resize', () => this.place())
    this.eyes()
    this.peeks()
    this.search()
    if (!store.get('quiet')) setTimeout(() => this.greet(), 1400)
  }

  // Keep clear of fixed bars at the bottom of a page (for example the "Concept project" bar).
  place() {
    let b = 18
    document.querySelectorAll('.concept-bar, [data-bottom-bar]').forEach(el => { const s = getComputedStyle(el); if (s.position === 'fixed' && s.display !== 'none') b = Math.max(b, el.offsetHeight + 12) })
    this.style.setProperty('--b', b + 'px'); this.$('.dock').style.setProperty('--b', b + 'px')
  }

  // The eyes follow the pointer.
  eyes() {
    if (reduced) return
    const g = this.svg.querySelector('.eyes')
    addEventListener('pointermove', e => {
      const r = this.bot.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height * .35), d = Math.hypot(dx, dy) || 1
      g.setAttribute('transform', `translate(${(dx / d * 2.4).toFixed(2)} ${(dy / d * 1.8).toFixed(2)})`)
    }, { passive: true })
  }

  anim(cls, ms) { if (reduced) return; this.svg.classList.remove(cls); void this.svg.getBoundingClientRect(); this.svg.classList.add(cls); clearTimeout(this['t' + cls]); this['t' + cls] = setTimeout(() => this.svg.classList.remove(cls), ms) }

  say(html, actions, mode) {
    this.mode = mode
    clearTimeout(this.hideT); clearInterval(this.typeT)
    this.bubble.classList.add('on'); this.bot.setAttribute('aria-expanded', 'true')
    this.acts.innerHTML = actions.map(a => a.href
      ? `<a href="${esc(a.href)}" class="${a.main ? 'main' : ''}"${a.ext ? ' target="_blank" rel="noopener"' : ''}>${esc(a.label)}</a>`
      : `<button type="button" data-a="${esc(a.a)}" class="${a.main ? 'main' : ''}">${esc(a.label)}</button>`).join('')
    if (reduced) { this.msg.innerHTML = html; return }
    // Type the plain text out (time-based, so slow devices finish on time), then show the formatted message.
    const plain = html.replace(/<br\s*\/?>/g, '\n').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    const t0 = performance.now(), speed = 110 // characters per second
    this.svg.classList.add('talk')
    this.acts.style.visibility = 'hidden'
    this.msg.style.whiteSpace = 'pre-line'
    const done = () => { clearInterval(this.typeT); this.msg.style.whiteSpace = ''; this.msg.innerHTML = html; this.svg.classList.remove('talk'); this.acts.style.visibility = '' }
    this.typeT = setInterval(() => {
      const i = Math.floor((performance.now() - t0) / 1000 * speed)
      if (i >= plain.length) return done()
      this.msg.innerHTML = esc(plain.slice(0, i)) + '<span class="caret"></span>'
    }, 30)
  }

  close() { this.peekP = null; clearInterval(this.typeT); this.msg.style.whiteSpace = ''; this.svg.classList.remove('talk'); this.acts.style.visibility = ''; this.bubble.classList.remove('on'); this.bot.setAttribute('aria-expanded', 'false'); this.mode = null }

  autoHide(ms) { clearTimeout(this.hideT); this.hideT = setTimeout(() => { if (!this.bubble.matches(':hover')) this.close() }, ms) }

  card(p, intro) {
    return `${intro ? esc(intro) + '<br>' : ''}<span class="k">${esc(KINDS[p.k])}</span><br><strong>${esc(p.t)}</strong>: ${esc(p.d)}`
  }

  greet() {
    this.anim('wave', 1900)
    if (here && here.k !== 'page') {
      this.say(this.card(here, "Hi, I'm Stacky. You're looking at:"), [
        { label: 'Show me another', a: 'random', main: true },
        { label: 'Search projects', a: 'search' },
        { label: 'Hire us', a: 'hire' },
      ], 'greet')
    } else if (isHome) {
      this.say(`Hi, I'm <strong>Stacky</strong>. Point at any project on this page and I'll tell you what it does. Or let me pick one for you.`, [
        { label: 'Pick a project', a: 'random', main: true },
        { label: 'Search', a: 'search' },
      ], 'greet')
    } else {
      this.say(`Hi, I'm <strong>Stacky</strong>. I can tell you about any of our ${demos.length} projects, or find one for you.`, [
        { label: 'Pick a project', a: 'random', main: true },
        { label: 'Search', a: 'search' },
      ], 'greet')
    }
    this.autoHide(9000)
  }

  menu() {
    this.anim('hop', 500)
    const acts = [
      { label: 'Pick a project', a: 'random', main: true },
      { label: 'Search', a: 'search' },
      { label: 'Ask a question', href: url('ask-brightstack.html') },
      { label: 'Hire us', a: 'hire' },
    ]
    if (!isHome) acts.push({ label: 'Home', href: url('index.html') })
    const lead = here && here.k !== 'page' ? `${this.card(here, "You're looking at:")}<br><br>What next?` : 'What would you like to do?'
    this.say(lead, acts, 'menu')
  }

  act(a) {
    if (a === 'search') { this.close(); this.open(); return }
    if (a === 'random') {
      const pool = demos.filter(p => p !== here && p !== this.last)
      const p = pool[Math.floor(Math.random() * pool.length)]
      this.last = p; this.anim('hop', 500)
      this.say(this.card(p, 'How about this one?'), [
        { label: `Open ${p.t}`, href: url(p.h), main: true },
        { label: 'Another', a: 'random' },
      ], 'menu')
      return
    }
    if (a === 'hire') {
      this.say(`Tell us what you want to build. We reply within a day.<br><br>Email: <strong>${esc(CONTACT.email)}</strong><br>WhatsApp: <strong>${esc(CONTACT.phone)}</strong>`, [
        { label: 'WhatsApp', href: CONTACT.whatsapp, ext: true, main: true },
        { label: 'Email', href: `mailto:${CONTACT.email}?subject=Project%20enquiry%20for%20BrightStack` },
      ], 'menu')
    }
  }

  // Hovering (or focusing) a link to a project makes Stacky describe it.
  peeks() {
    // A project link, or a card (article) that holds one.
    const find = el => {
      if (!el || !el.closest) return null
      let a = el.closest('a[href]')
      if (!a) { const card = el.closest('article'); a = card && card.querySelector('a[href]') }
      if (!a) return null
      try { const u = new URL(a.href, location.href); if (!u.href.startsWith(ROOT) && !/hassansaeed14\.github\.io\/brightstack-portfolio\//.test(u.href)) return null; const p = projectFor(u.pathname); return p && p !== here ? p : null } catch { return null }
    }
    let t
    const enter = e => {
      const p = find(e.target); if (!p) return
      if (p === this.peekP && this.bubble.classList.contains('on')) return
      clearTimeout(t)
      t = setTimeout(() => {
        if (this.mode === 'menu' || this.scrim.classList.contains('on')) return
        this.peekP = p
        this.anim('hop', 500)
        this.say(this.card(p), [{ label: `Open ${p.t}`, href: url(p.h), main: true }], 'peek')
        this.autoHide(6000)
      }, 450)
    }
    document.addEventListener('pointerover', enter, { passive: true })
    document.addEventListener('focusin', enter)
    document.addEventListener('pointerout', e => { if (find(e.target)) clearTimeout(t) }, { passive: true })
  }

  // Site-wide search, opened with Ctrl/Cmd+K, the "Search" action or window.BrightStackSearch().
  search() {
    const items = [
      ...demos.map(p => ({ t: p.t, s: KINDS[p.k], d: p.d, h: url(p.h) })),
      ...PROJECTS.filter(p => p.k === 'page').map(p => ({ t: p.t, s: 'Page', d: p.d, h: url(p.h) })),
      { t: 'Home', s: 'Page', d: 'Selected work, services, studio and contact.', h: url('index.html') },
      { t: 'Message us on WhatsApp', s: 'Contact', d: CONTACT.phone, h: CONTACT.whatsapp, ext: true },
      { t: 'Email us', s: 'Contact', d: CONTACT.email, h: `mailto:${CONTACT.email}?subject=Project%20enquiry%20for%20BrightStack` },
    ]
    let shown = [], sel = 0
    const draw = () => {
      const q = this.input.value.trim().toLowerCase()
      shown = items.filter(i => !q || (i.t + ' ' + i.s + ' ' + i.d).toLowerCase().includes(q)).slice(0, 40)
      sel = Math.min(sel, Math.max(0, shown.length - 1))
      this.list.innerHTML = shown.length ? shown.map((i, n) => `<a class="item${n === sel ? ' sel' : ''}" role="option" aria-selected="${n === sel}" href="${esc(i.h)}"${i.ext ? ' target="_blank" rel="noopener"' : ''}><div>${esc(i.t)}<span>${esc(i.d)}</span></div><small>${esc(i.s)}</small></a>`).join('') : '<p class="empty">Nothing matches. Try "booking", "AI" or "dashboard".</p>'
    }
    this.open = () => { this.scrim.classList.add('on'); this.input.value = ''; sel = 0; draw(); setTimeout(() => this.input.focus(), 30) }
    const shut = () => { this.scrim.classList.remove('on') }
    window.BrightStackSearch = this.open
    this.input.addEventListener('input', () => { sel = 0; draw() })
    this.input.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { sel = Math.min(sel + 1, shown.length - 1); draw(); e.preventDefault() }
      if (e.key === 'ArrowUp') { sel = Math.max(sel - 1, 0); draw(); e.preventDefault() }
      if (e.key === 'Enter' && shown[sel]) { this.list.querySelectorAll('a')[sel].click(); shut() }
    })
    this.list.addEventListener('pointermove', e => { const a = e.target.closest('.item'); if (!a) return; const n = [...this.list.children].indexOf(a); if (n !== sel) { sel = n; this.list.querySelectorAll('.item').forEach((x, i) => x.classList.toggle('sel', i === sel)) } })
    this.scrim.addEventListener('click', e => { if (e.target === this.scrim) shut() })
    addEventListener('keydown', e => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); this.scrim.classList.contains('on') ? shut() : this.open() }
      else if (e.key === 'Escape') { if (this.scrim.classList.contains('on')) shut(); else this.close() }
    })
    document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-open-search]'); if (t) { e.preventDefault(); this.open() } })
  }
}

if (!customElements.get('stacky-helper')) {
  customElements.define('stacky-helper', Stacky)
  const mount = () => document.body.appendChild(document.createElement('stacky-helper'))
  document.body ? mount() : addEventListener('DOMContentLoaded', mount)
}
