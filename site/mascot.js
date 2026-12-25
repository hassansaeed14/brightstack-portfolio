// The BrightStack guide: Hassan's photo with a speech bubble, shown on every page of the site (the build
// adds this script to each page). It greets visitors, explains the project on the current page, describes any
// project link the visitor hovers, suggests another project, and opens the site-wide search
// (Ctrl/Cmd+K). It lives in a shadow root so no page's CSS can change it, and it never covers
// the page's own bottom-right buttons (chat widgets, back-to-top).

import { PROJECTS, KINDS, CONTACT, projectFor, siteRoot } from './projects.js'

const ROOT = siteRoot(new URL('../', import.meta.url).href.replace(/assets\/$/, ''))
const url = h => new URL(h, ROOT).href
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const store = {
  get(k) { try { return localStorage.getItem('guide:' + k) } catch { return null } },
  set(k, v) { try { localStorage.setItem('guide:' + k, v) } catch { /* storage blocked */ } },
}
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const here = projectFor(location.pathname)
const pagePath = location.pathname.replace(/^.*brightstack-portfolio\//, '').replace(/^\//, '')
const isHome = pagePath === '' || pagePath === 'index.html'
const demos = PROJECTS.filter(p => p.k !== 'page')

const AVATAR = new URL('./guide.webp', import.meta.url).href

const CSS = `
:host{all:initial}
*{box-sizing:border-box;margin:0;padding:0;font-family:'DM Sans',system-ui,-apple-system,'Segoe UI',sans-serif}
.dock{position:fixed;left:18px;bottom:var(--b,18px);z-index:2147482000;display:flex;align-items:flex-end;gap:12px;pointer-events:none}
.bot{pointer-events:auto;position:relative;width:78px;height:78px;padding:0;border:0;border-radius:50%;background:none;cursor:pointer;perspective:400px;transition:transform .5s cubic-bezier(.16,1,.3,1)}
.bot:hover{transform:translateY(-4px)}
.bot:focus-visible{outline:2px solid #c9cdd3;outline-offset:5px}
.face{position:absolute;inset:0;border-radius:50%;transform-style:preserve-3d;transition:transform .6s cubic-bezier(.16,1,.3,1);animation:breathe 5s ease-in-out infinite}
.face img{display:block;width:100%;height:100%;border-radius:50%;object-fit:cover;border:2px solid #2a2d32;box-shadow:0 16px 34px -10px rgba(0,0,0,.8),0 0 0 4px rgba(11,12,14,.65)}
@keyframes breathe{50%{transform:translateY(-3px) scale(1.015)}}
/* soft light that turns around the photo; brighter while she talks */
.ring{position:absolute;inset:-5px;border-radius:50%;background:conic-gradient(from var(--a,0deg),transparent 0 60%,rgba(242,243,245,.75) 75%,transparent 90%);-webkit-mask:radial-gradient(circle,transparent 62%,#000 64%);mask:radial-gradient(circle,transparent 62%,#000 64%);opacity:.35;animation:turn 6s linear infinite;transition:opacity .3s}
@property --a{syntax:'<angle>';inherits:false;initial-value:0deg}
@keyframes turn{to{--a:360deg}}
.talk .ring{opacity:1;animation-duration:1.6s}
.dot{position:absolute;right:3px;bottom:5px;width:14px;height:14px;border-radius:50%;background:#7bd88f;border:3px solid #0b0c0e}
.dot::after{content:"";position:absolute;inset:-3px;border-radius:50%;border:2px solid #7bd88f;animation:ping 2.4s ease-out infinite}
@keyframes ping{from{transform:scale(.8);opacity:.9}to{transform:scale(2);opacity:0}}
/* little voice bars beside her while she talks */
.voice{position:absolute;right:-16px;top:50%;display:flex;gap:2px;align-items:center;height:18px;margin-top:-9px;opacity:0;transition:opacity .2s}
.voice i{width:3px;height:6px;border-radius:2px;background:#c9cdd3;animation:bar .5s ease-in-out infinite alternate}
.voice i:nth-child(2){animation-delay:.15s}.voice i:nth-child(3){animation-delay:.3s}
@keyframes bar{to{height:18px}}
.talk .voice{opacity:1}
.hop .face{animation:hop .55s cubic-bezier(.16,1,.3,1)}
@keyframes hop{40%{transform:translateY(-10px) scale(1.04)}}
.wave .face{animation:nod 1.4s ease-in-out}
@keyframes nod{20%{transform:rotate(-8deg) translateY(-4px)}45%{transform:rotate(6deg)}70%{transform:rotate(-3deg)}}
.bubble{pointer-events:auto;position:relative;width:min(330px,calc(100vw - 110px));margin-bottom:40px;padding:14px 16px 14px;border:1px solid #2a2d32;border-radius:14px 14px 14px 4px;background:rgba(18,19,22,.97);backdrop-filter:blur(12px);color:#f2f3f5;font-size:14px;line-height:1.55;box-shadow:0 24px 60px -20px rgba(0,0,0,.9);opacity:0;transform:translateY(10px) scale(.96);transform-origin:0 100%;transition:opacity .35s,transform .45s cubic-bezier(.16,1,.3,1);visibility:hidden}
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
@media (max-width:600px){.bot{width:52px;height:52px}.bubble{margin-bottom:26px;font-size:13.5px}.dock{left:10px}}
.dock{transition:transform .35s cubic-bezier(.16,1,.3,1),opacity .3s}
.dock.tuck{transform:translateY(calc(100% + var(--b,18px) + 10px));opacity:0}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
@media print{.dock,.scrim{display:none!important}}
`

// The avatar: Hassan's photo in a round frame with a turning light and voice bars.
const BOT = `<span class="face"><span class="ring"></span><img src="${AVATAR}" alt="" width="156" height="156"></span><span class="voice"><i></i><i></i><i></i></span>`

class Assistant extends HTMLElement {
  connectedCallback() {
    const root = this.attachShadow({ mode: 'open' })
    root.innerHTML = `<style>${CSS}</style>
      <div class="dock" part="dock">
        <button class="bot" type="button" aria-label="BrightStack guide. Open the menu" aria-expanded="false">${BOT}</button>
        <div class="bubble" role="dialog" aria-live="polite" aria-label="BrightStack guide">
          <div class="who"><b>Hassan</b><span>BrightStack guide</span><button class="x" type="button" aria-label="Close">×</button></div>
          <div class="msg"></div><div class="acts"></div>
        </div>
      </div>
      <div class="scrim" role="dialog" aria-modal="true" aria-label="Search the site">
        <div class="pal"><label><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8e949c" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input type="text" placeholder="Search projects and pages" aria-label="Search projects and pages" autocomplete="off"><kbd>Esc</kbd></label><div class="list" role="listbox"></div></div>
      </div>`
    this.$ = s => root.querySelector(s)
    this.bot = this.$('.bot'); this.svg = this.bot; this.bubble = this.$('.bubble')
    this.msg = this.$('.msg'); this.acts = this.$('.acts'); this.scrim = this.$('.scrim')
    this.input = this.$('.pal input'); this.list = this.$('.list')
    this.bot.addEventListener('click', () => this.bubble.classList.contains('on') && this.mode === 'menu' ? this.close() : this.menu())
    this.$('.x').addEventListener('click', () => { this.close(); store.set('quiet', '1') })
    this.acts.addEventListener('click', e => { const b = e.target.closest('button[data-a]'); if (b) this.act(b.dataset.a) })
    this.place(); addEventListener('resize', () => this.place()); setTimeout(() => this.place(), 1200)
    this.eyes()
    this.peeks()
    this.search()
    // On phones the bubble covers a good part of the screen, so greet once per visit and get out of the way
    // as soon as the visitor scrolls or taps the page.
    const phone = matchMedia('(max-width: 700px)').matches
    let seen = false
    try { seen = phone && sessionStorage.getItem('guide:greeted') === '1'; if (phone) sessionStorage.setItem('guide:greeted', '1') } catch { /* storage blocked */ }
    if (!store.get('quiet') && !seen) setTimeout(() => this.greet(), phone ? 2200 : 1400)
    if (phone) {
      const y0 = () => scrollY
      let start = y0()
      addEventListener('scroll', () => { if (this.mode === 'greet' && Math.abs(scrollY - start) > 80) this.close(); if (this.mode !== 'greet') start = scrollY }, { passive: true })
      document.addEventListener('pointerdown', e => { if (this.mode === 'greet' && !e.composedPath().includes(this)) this.close() }, { passive: true })
      // Slide out of the way while the visitor scrolls down (window or an inner scroll box), back on scroll up.
      const dock = this.$('.dock'), last = new WeakMap()
      document.addEventListener('scroll', e => {
        const t = e.target === document ? document.scrollingElement : e.target
        if (!t || !t.scrollHeight) return
        const y = t.scrollTop, p = last.get(t) ?? y
        last.set(t, y)
        if (this.bubble.classList.contains('on')) return
        if (y < p - 6) dock.classList.remove('tuck')
        else if (y > p + 6) dock.classList.add('tuck')
      }, { passive: true, capture: true })
      // The first screen of a page usually ends in its main buttons, so the photo waits off screen until
      // the visitor scrolls back up, and only shows itself unasked for the greeting.
      dock.classList.add('tuck')
      this.phone = true
    }
  }

  // Keep clear of fixed bars at the bottom of a page (for example the "Concept project" bar).
  place() {
    let b = 18
    document.querySelectorAll('.concept-bar, [data-bottom-bar]').forEach(el => { const s = getComputedStyle(el); if (s.position === 'fixed' && s.display !== 'none') b = Math.max(b, el.offsetHeight + 12) })
    // Also sit above any other fixed button or bar in the bottom-left corner (a "Back to portfolio" link, a
    // floating action button), so the photo never covers it.
    for (const el of document.body.querySelectorAll('a, button, [role="button"], nav, div, footer')) {
      if (el === this || el.contains(this)) continue
      const s = getComputedStyle(el)
      if (s.position !== 'fixed' || s.display === 'none' || s.visibility === 'hidden' || +s.opacity === 0) continue
      const r = el.getBoundingClientRect()
      if (!r.width || !r.height || r.left > 96 || r.bottom < innerHeight - 140 || r.top < innerHeight * 0.45 || r.width > innerWidth * 0.9) continue
      b = Math.max(b, Math.round(innerHeight - r.top + 10))
    }
    this.style.setProperty('--b', b + 'px'); this.$('.dock').style.setProperty('--b', b + 'px')
  }

  // The photo turns slightly toward the pointer.
  eyes() {
    if (reduced) return
    const f = this.$('.face')
    addEventListener('pointermove', e => {
      const r = this.bot.getBoundingClientRect(), dx = (e.clientX - (r.left + r.width / 2)) / innerWidth, dy = (e.clientY - (r.top + r.height / 2)) / innerHeight
      f.style.transform = `rotateY(${(dx * 22).toFixed(1)}deg) rotateX(${(-dy * 16).toFixed(1)}deg)`
    }, { passive: true })
  }

  anim(cls, ms) { if (reduced) return; this.svg.classList.remove(cls); void this.svg.getBoundingClientRect(); this.svg.classList.add(cls); clearTimeout(this['t' + cls]); this['t' + cls] = setTimeout(() => this.svg.classList.remove(cls), ms) }

  say(html, actions, mode) {
    this.mode = mode
    clearTimeout(this.hideT); clearInterval(this.typeT)
    this.bubble.classList.add('on'); this.bot.setAttribute('aria-expanded', 'true')
    this.$('.dock').classList.remove('tuck')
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

  close() { this.peekP = null; clearInterval(this.typeT); this.msg.style.whiteSpace = ''; this.svg.classList.remove('talk'); this.acts.style.visibility = ''; this.bubble.classList.remove('on'); this.bot.setAttribute('aria-expanded', 'false'); if (this.phone && this.mode === 'greet') this.$('.dock').classList.add('tuck'); this.mode = null }

  autoHide(ms) { clearTimeout(this.hideT); this.hideT = setTimeout(() => { if (!this.bubble.matches(':hover')) this.close() }, ms) }

  card(p, intro) {
    return `${intro ? esc(intro) + '<br>' : ''}<span class="k">${esc(KINDS[p.k])}</span><br><strong>${esc(p.t)}</strong>: ${esc(p.d)}`
  }

  greet() {
    this.anim('wave', 1900)
    if (here && here.k !== 'page') {
      this.say(this.card(here, "Hi, I'm Hassan from BrightStack. You're looking at:"), [
        { label: 'Show me another', a: 'random', main: true },
        { label: 'Search projects', a: 'search' },
        { label: 'Hire us', a: 'hire' },
      ], 'greet')
    } else if (isHome) {
      this.say(`Hi, I'm <strong>Hassan</strong> from BrightStack. Point at any project on this page and I'll tell you what it does. Or let me pick one for you.`, [
        { label: 'Pick a project', a: 'random', main: true },
        { label: 'Search', a: 'search' },
      ], 'greet')
    } else {
      this.say(`Hi, I'm <strong>Hassan</strong> from BrightStack. I can tell you about any of our ${demos.length} projects, or find one for you.`, [
        { label: 'Pick a project', a: 'random', main: true },
        { label: 'Search', a: 'search' },
      ], 'greet')
    }
    this.autoHide(matchMedia('(max-width: 700px)').matches ? 6000 : 9000)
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

  // Hovering (or focusing) a link to a project shows its details.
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

if (!customElements.get('bs-guide')) {
  customElements.define('bs-guide', Assistant)
  const mount = () => document.body.appendChild(document.createElement('bs-guide'))
  document.body ? mount() : addEventListener('DOMContentLoaded', mount)
}
