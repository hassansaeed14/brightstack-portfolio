/* WFC Mansehra website logic. Menu and settings live in menu.js. */
{
  const C = window.WFC_CONFIG;
  const MENU = window.WFC_MENU;
  const VIEWS = ['home', 'menu', 'cart', 'checkout', 'contact'];
  const KEY_CART = 'wfc-cart-v1', KEY_FORM = 'wfc-checkout-v1', KEY_THEME = 'wfc-theme', KEY_BAR = 'wfc-ph-bar-hidden';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
    del(k) { try { localStorage.removeItem(k); } catch {} }
  };
  const hasPrice = i => typeof i.price === 'number' && isFinite(i.price) && i.price >= 0;
  const money = n => `${C.currency} ${Math.round(n).toLocaleString('en-US')}`;
  const byId = new Map(MENU.map(i => [i.id, i]));
  const cssId = s => (window.CSS && CSS.escape) ? CSS.escape(s) : String(s).replace(/["\\]/g, '\\$&');
  const safePlay = (v, onFail) => { try { const p = v.play(); if (p && p.catch) p.catch(() => onFail && onFail()); } catch { onFail && onFail(); } };
  const live = msg => { const el = $('#live'); el.textContent = ''; setTimeout(() => { el.textContent = msg; }, 30); };

  /* ---------- Icons ---------- */
  const ICON = {
    Chicken: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M40 8c-9 0-18 7-18 17 0 4 1 7 3 9L13 46a5 5 0 1 0 5 5l12-12c2 2 5 3 9 3 10 0 17-9 17-18S49 8 40 8Z" fill="#D9822B"/><path d="M40 13c-6 0-12 5-12 12" stroke="#FFC21A" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="12" cy="52" r="5" fill="#FFF7EC" stroke="#8E0E15" stroke-width="2"/></svg>',
    Burgers: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M8 28C8 16 20 10 32 10s24 6 24 18Z" fill="#E59A2F"/><path d="M6 33h52" stroke="#3E9B3A" stroke-width="5" stroke-linecap="round"/><rect x="7" y="36" width="50" height="8" rx="4" fill="#9A4A1E"/><path d="M8 47h48v3a6 6 0 0 1-6 6H14a6 6 0 0 1-6-6Z" fill="#E59A2F"/><circle cx="24" cy="19" r="1.6" fill="#FFF7EC"/><circle cx="34" cy="16" r="1.6" fill="#FFF7EC"/><circle cx="42" cy="21" r="1.6" fill="#FFF7EC"/></svg>',
    Pizza: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 58 6 14c16-9 36-9 52 0Z" fill="#FFC21A"/><path d="M6 14c16-9 36-9 52 0l-3 5c-14-7-32-7-46 0Z" fill="#D9822B"/><circle cx="28" cy="27" r="4" fill="#B3121B"/><circle cx="40" cy="30" r="3.5" fill="#B3121B"/><circle cx="32" cy="42" r="3.5" fill="#B3121B"/></svg>',
    Sides: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M20 22 18 8M28 22l-1-16M36 22l1-15M44 22l3-13" stroke="#FFC21A" stroke-width="5" stroke-linecap="round"/><path d="M12 22h40l-5 36H17Z" fill="#B3121B"/><path d="M22 34c3 4 17 4 20 0" stroke="#FFF7EC" stroke-width="3" fill="none" stroke-linecap="round"/></svg>'
  };
  const ic = {
    plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    minus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg>',
    replay: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>',
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5l12 7-12 7Z"/></svg>',
    phone: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1L6.6 10.8Z"/></svg>',
    wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7a11.5 11.5 0 0 1-4.5-4c-.6-.8-1.1-2-1.1-3a3.2 3.2 0 0 1 1-2.4 1 1 0 0 1 .8-.4h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6-.4.4c-.1.2-.3.3-.1.6a8.6 8.6 0 0 0 1.6 2 7.8 7.8 0 0 0 2.3 1.4c.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.6-.1l2 1c.3.1.5.2.5.3a2.4 2.4 0 0 1-.1 1Z"/></svg>',
    ig: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 2h9A5.5 5.5 0 0 1 22 7.5v9a5.5 5.5 0 0 1-5.5 5.5h-9A5.5 5.5 0 0 1 2 16.5v-9A5.5 5.5 0 0 1 7.5 2Zm0 2A3.5 3.5 0 0 0 4 7.5v9A3.5 3.5 0 0 0 7.5 20h9a3.5 3.5 0 0 0 3.5-3.5v-9A3.5 3.5 0 0 0 16.5 4h-9ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm5.3-3.3a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4Z"/></svg>',
    pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12Zm0-9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5Z"/></svg>'
  };

  /* ---------- Links ---------- */
  const telHref = `tel:${C.phoneTel}`;
  const waBase = `https://wa.me/${C.whatsappNumber}`;
  const igHref = `https://www.instagram.com/${C.instagram}/`;

  /* ---------- Cart state ---------- */
  function cleanCart(o) {
    const r = {};
    if (o && typeof o === 'object' && !Array.isArray(o)) {
      for (const [id, q] of Object.entries(o)) {
        const n = Math.floor(Number(q));
        if (byId.has(id) && n > 0) r[id] = Math.min(n, 99);
      }
    }
    return r;
  }
  let cart = cleanCart(store.get(KEY_CART, {}));
  const qty = id => cart[id] || 0;
  function count() { return Object.values(cart).reduce((a, b) => a + b, 0); }
  function lines() { return Object.entries(cart).map(([id, q]) => ({ item: byId.get(id), q })); }
  function totals() {
    let sum = 0, unpriced = 0;
    for (const { item, q } of lines()) { if (hasPrice(item)) sum += item.price * q; else unpriced += q; }
    return { sum, unpriced, count: count() };
  }
  function setQty(id, n) {
    const item = byId.get(id); if (!item) return;
    n = Math.max(0, Math.min(99, n | 0));
    const before = qty(id);
    if (n === 0) delete cart[id]; else cart[id] = n;
    store.set(KEY_CART, cart);
    if (n > before) live(`${item.name} added. ${n} in cart.`);
    else if (n === 0) live(`${item.name} removed from cart.`);
    else live(`${item.name}: ${n} in cart.`);
    refreshCartUI(id);
  }

  /* ---------- Theme ---------- */
  function applyTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    const btn = $('#themeBtn');
    btn.setAttribute('aria-label', t === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    const meta = $('meta[name="theme-color"]'); if (meta) meta.content = t === 'dark' ? '#170E0B' : '#B3121B';
  }
  applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');
  $('#themeBtn').addEventListener('click', () => {
    const t = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(t); try { localStorage.setItem(KEY_THEME, t); } catch {}
  });

  /* ---------- Static bits: logo, phone, footer, placeholder bar ---------- */
  const logoSlot = $('#logoSlot');
  const mark = C.logoMark || C.logo;
  if (mark) { logoSlot.innerHTML = `<img src="${esc(mark)}" alt="" width="42" height="42">`; logoSlot.classList.add('has-logo'); }
  else { logoSlot.textContent = 'logo'; logoSlot.classList.add('ph-logo'); logoSlot.title = 'Logo placeholder'; }
  if (C.logo) {
    $('#brandStrip').innerHTML = `<img src="${esc(C.logo)}" alt="Wajid Shah Bakers logo" width="160" height="160"><p>Pick your food here, then send the order to us on WhatsApp.</p>`;
    $('#footLogo').innerHTML = `<img class="foot-logo" src="${esc(C.logo)}" alt="" width="72" height="72">`;
  }

  $('#callBtn').href = telHref;
  $$('[data-phone]').forEach(e => e.textContent = C.phoneDisplay);
  $$('[data-wa-display]').forEach(e => e.textContent = C.whatsappDisplay);
  $('#footLinks').innerHTML =
    `<a href="${esc(telHref)}">Call ${esc(C.phoneDisplay)}</a>` +
    `<a href="${esc(waBase)}" target="_blank" rel="noopener">WhatsApp</a>` +
    `<a href="${esc(igHref)}" target="_blank" rel="noopener">Instagram @${esc(C.instagram)}</a>`;

  const missing = [];
  if (!C.logo) missing.push('logo');
  if (MENU.some(i => i.sample)) missing.push('menu items');
  if (MENU.some(i => !hasPrice(i))) missing.push('some prices');
  if (MENU.some(i => !i.photo)) missing.push('some photos');
  if (!C.address) missing.push('street address');
  if (!C.mapEmbedUrl) missing.push('map');
  if (missing.length) {
    const list = missing.length > 1 ? `${missing.slice(0, -1).join(', ')} and ${missing[missing.length - 1]}` : missing[0];
    const ai = MENU.some(i => i.aiPhoto) ? ' Menu photos are demo pictures (AI and free stock), not WFC\'s own.' : '';
    $('#phBarText').innerHTML = `<b>Preview.</b> Still placeholders: ${esc(list)}.${ai}`;
    if (!store.get(KEY_BAR, false)) $('#phBar').hidden = false;
  }
  $('#phBarClose').addEventListener('click', () => { $('#phBar').hidden = true; store.set(KEY_BAR, true); });

  /* ---------- Hero video (plays once, muted, with replay) ---------- */
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const heroMedia = $('#heroMedia');
  const videoSources = [].concat(C.heroVideo || []).filter(Boolean);

  function replayButton(label, onClick) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'replay'; b.innerHTML = ic.replay + `<span>${esc(label)}</span>`;
    b.addEventListener('click', onClick);
    heroMedia.appendChild(b);
    return b;
  }

  function showAnimation() {
    heroMedia.innerHTML = `
      <div class="anim" role="img" aria-label="Animated burger being stacked layer by layer">
        <svg viewBox="0 0 400 250" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
          <ellipse class="shadow" cx="200" cy="222" rx="120" ry="12" fill="rgba(0,0,0,.25)"/>
          <path class="layer l1" d="M92 190h216v8a20 20 0 0 1-20 20H112a20 20 0 0 1-20-20Z" fill="#E59A2F"/>
          <path class="layer l2" d="M84 180c20-10 30 8 46-2s28 8 44-2 30 8 46-2 30 8 46-2 22 4 26 6v8H84Z" fill="#4CAF50"/>
          <rect class="layer l3" x="86" y="150" width="228" height="34" rx="16" fill="#C8691F"/>
          <path class="layer l4" d="M90 146h220l-20 18-16-12-18 14-18-14-18 14-18-14-18 14-18-14-18 14-18-14-16 12Z" fill="#FFC21A"/>
          <path class="layer l5" d="M96 136h208a8 8 0 0 1 0 12H96a8 8 0 0 1 0-12Z" fill="#E8412F"/>
          <g class="layer l6"><path d="M90 130c0-48 48-72 110-72s110 24 110 72Z" fill="#E59A2F"/>
            <g fill="#FFF7EC"><ellipse cx="160" cy="90" rx="5" ry="3"/><ellipse cx="200" cy="78" rx="5" ry="3"/><ellipse cx="240" cy="92" rx="5" ry="3"/><ellipse cx="180" cy="108" rx="5" ry="3"/><ellipse cx="224" cy="110" rx="5" ry="3"/></g></g>
        </svg>
      </div>`;
    const anim = $('.anim', heroMedia);
    if (reduceMotion) return;
    const btn = replayButton('Replay', () => { btn.hidden = true; anim.classList.remove('play'); void anim.offsetWidth; anim.classList.add('play'); });
    btn.hidden = true;
    anim.querySelector('.l6').addEventListener('animationend', () => { btn.hidden = false; });
    anim.classList.add('play');
  }

  function showVideo() {
    const v = document.createElement('video');
    v.muted = true; v.defaultMuted = true; v.playsInline = true;
    v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
    v.preload = 'auto';
    v.setAttribute('aria-label', 'WFC ad: fresh ingredients, crispy chicken being fried and a cheesy chicken burger, ending on the logo');
    if (C.heroPoster) v.poster = C.heroPoster;
    let i = 0, failed = false, viaBlob = false;
    function tryPlay(force) { v.muted = true; safePlay(v); }
    const start = src => { v.src = src; v.load(); tryPlay(); };
    let triedData = false;
    const giveUp = () => { failed = true; showAnimation(); };
    const lastResort = () => {
      // Final backup: the same video embedded in a script file as a data URI.
      if (triedData || !C.heroVideoBackupScript) return giveUp();
      triedData = true;
      const s = document.createElement('script');
      s.src = C.heroVideoBackupScript;
      s.onload = () => window.WFC_PROMO_DATA ? start(window.WFC_PROMO_DATA) : giveUp();
      s.onerror = giveUp;
      document.head.appendChild(s);
    };
    const next = () => {
      if (failed) return;
      if (triedData) return giveUp();
      viaBlob = false;
      if (++i < videoSources.length) start(videoSources[i]); else lastResort();
    };
    // Some hosts (and the claude.ai preview frame) won't stream a video file directly.
    // Then fetch the whole file and play it from memory before giving up.
    const fail = () => {
      if (failed) return;
      if (triedData || viaBlob || !window.fetch || !window.URL || /^blob:/.test(v.src)) return next();
      viaBlob = true;
      fetch(videoSources[i]).then(r => r.ok ? r.blob() : Promise.reject())
        .then(b => start(URL.createObjectURL(b.type ? b : new Blob([b], { type: 'video/mp4' }))))
        .catch(next);
    };
    v.addEventListener('error', fail);
    setTimeout(() => { if (!failed && v.readyState === 0 && !viaBlob && !triedData) fail(); }, 5000);
    v.src = videoSources[0];
    heroMedia.innerHTML = '';
    heroMedia.appendChild(v);
    const loop = C.heroVideoLoop !== false;
    if (loop) { v.loop = true; v.setAttribute('loop', ''); }
    v.autoplay = true; v.setAttribute('autoplay', '');
    // One small Pause/Play button (moving content that runs longer than 5 seconds needs a way to stop it).
    let userPaused = false;
    const btn = replayButton('Pause', () => {
      if (v.paused || v.ended) { userPaused = false; if (v.ended) v.currentTime = 0; tryPlay(true); }
      else { userPaused = true; v.pause(); }
    });
    btn.classList.add('vid-toggle');
    const sync = () => {
      const playing = !v.paused && !v.ended;
      btn.innerHTML = (playing ? ic.pause : (v.ended ? ic.replay : ic.play)) + `<span>${playing ? 'Pause' : (v.ended ? 'Replay' : 'Play video')}</span>`;
      btn.setAttribute('aria-label', playing ? 'Pause video' : 'Play video');
    };
    ['play', 'playing', 'pause', 'ended'].forEach(e => v.addEventListener(e, sync));
    v.addEventListener('ended', () => { if (loop) { v.currentTime = 0; tryPlay(); } });
    // Start as soon as there is something to play, and again once more data arrives.
    ['loadedmetadata', 'canplay'].forEach(e => v.addEventListener(e, () => { if (v.paused && !userPaused) tryPlay(); }));
    // If the browser still blocks it (for example battery saver), start on the first tap, key or scroll.
    const kick = () => { if (v.paused && !userPaused) tryPlay(); ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach(e => removeEventListener(e, kick, true)); };
    ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach(e => addEventListener(e, kick, { capture: true, passive: true }));
    sync();
    tryPlay();
  }
  if (videoSources.length) showVideo(); else showAnimation();

  /* ---------- Home category tiles ---------- */
  const CATS = C.categories.filter(c => MENU.some(i => i.category === c));
  $('#catTiles').innerHTML = CATS.map(c => {
    const n = MENU.filter(i => i.category === c).length;
    const g = new Set(MENU.filter(i => i.category === c).map(i => i.group || i.id)).size;
    return `<a class="cat-tile" href="#menu" data-go-cat="${esc(c)}">${ICON[c] || ''}<b>${esc(c)}</b><span>${g} item${g === 1 ? '' : 's'}</span></a>`;
  }).join('');

  /* ---------- Menu ---------- */
  let activeCat = 'All', query = '';
  $('#catChips').innerHTML = ['All', ...CATS].map(c =>
    `<button type="button" class="chip" data-cat="${esc(c)}" aria-pressed="${c === activeCat}">${esc(c)}</button>`).join('');
  $('#sampleNote').hidden = !MENU.some(i => i.sample || !hasPrice(i));

  function photoHTML(item) {
    if (item.photo) return `<div class="photo"><img src="${esc(item.photo)}" alt="${esc(item.name)}" decoding="async" width="300" height="300"></div>`;
    return `<div class="photo ph-photo">${ICON[item.category] || ''}<small>Photo<br>placeholder</small></div>`;
  }
  function priceHTML(item) {
    return hasPrice(item) ? `<span class="price">${money(item.price)}</span>` : `<span class="price tbc">Price TBC</span>`;
  }
  function ctlHTML(item) {
    const q = qty(item.id);
    if (!q) return `<button type="button" class="add" data-act="add" data-id="${esc(item.id)}" aria-label="Add ${esc(item.name)} to cart">${ic.plus}Add</button>`;
    return `<span class="stepper" role="group" aria-label="${esc(item.name)} quantity">
      <button type="button" data-act="dec" data-id="${esc(item.id)}" aria-label="Remove one ${esc(item.name)}">${ic.minus}</button>
      <output aria-live="off">${q}</output>
      <button type="button" data-act="inc" data-id="${esc(item.id)}" aria-label="Add one more ${esc(item.name)}">${ic.plus}</button></span>`;
  }
  function cardHTML(item) {
    return `<article class="card" data-card="${esc(item.id)}">
      ${photoHTML(item)}
      <div class="card-body">
        <h3>${esc(item.name)}</h3>
        ${item.desc ? `<p class="desc">${esc(item.desc)}</p>` : ''}
        <div class="card-foot">${priceHTML(item)}<span class="ctl" data-ctl="${esc(item.id)}">${ctlHTML(item)}</span></div>
      </div></article>`;
  }
  function groupHTML(g) {
    const first = g.items[0];
    return `<article class="card group-card">
      ${photoHTML({ ...first, name: g.group })}
      <div class="card-body">
        <h3>${esc(g.group)}</h3>
        <ul class="sizes">${g.items.map(i => `<li><span class="size">${esc(i.size || i.name)}</span>${priceHTML(i)}<span class="ctl" data-ctl="${esc(i.id)}">${ctlHTML(i)}</span></li>`).join('')}</ul>
      </div></article>`;
  }
  // Search: every word must match (any order), and small typos are forgiven ("zingr", "burgr").
  const norm = s => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim();
  const stem = w => w.length > 3 ? w.replace(/(es|s)$/, '') : w;
  const near = (x, y) => { // edit distance of at most 1
    if (Math.abs(x.length - y.length) > 1) return false;
    let i = 0, j = 0, edits = 0;
    while (i < x.length && j < y.length) {
      if (x[i] === y[j]) { i++; j++; continue; }
      if (++edits > 1) return false;
      if (x.length > y.length) i++; else if (y.length > x.length) j++; else { i++; j++; }
    }
    return edits + (x.length - i) + (y.length - j) <= 1;
  };
  const wordHit = (qw, words) => words.some(w => w.startsWith(qw) || (qw.length > 2 && w.includes(qw)) ||
    stem(w) === stem(qw) || (qw.length > 3 && (near(stem(qw), stem(w)) || near(qw, w.slice(0, qw.length)))));
  const itemWords = i => norm(`${i.name} ${i.group || ''} ${i.desc || ''} ${i.category} ${i.size || ''}`).split(' ');
  function itemMatches(i, q) {
    if (!q) return true;
    const words = itemWords(i);
    return norm(q).split(' ').filter(Boolean).every(qw => wordHit(qw, words));
  }

  // The whole menu is drawn once. Search and the category chips only show or hide cards,
  // so photos are not reloaded (no blank boxes) while someone types.
  let menuBuilt = false;
  function buildMenu() {
    $('#menuList').innerHTML = CATS.map(c => {
      const items = MENU.filter(i => i.category === c);
      const blocks = [], groups = new Map();
      for (const i of items) {
        if (!i.group) { blocks.push(i); continue; }
        if (!groups.has(i.group)) { const g = { group: i.group, items: [] }; groups.set(i.group, g); blocks.push(g); }
        groups.get(i.group).items.push(i);
      }
      const ids = b => (b.items ? b.items.map(i => i.id) : [b.id]).join(' ');
      return `<section class="menu-cat" data-sec="${esc(c)}" aria-labelledby="cat-${esc(c)}"><h2 id="cat-${esc(c)}">${esc(c)}</h2><div class="grid">${blocks.map(b => `<div class="cell" data-ids="${esc(ids(b))}">${b.items ? groupHTML(b) : cardHTML(b)}</div>`).join('')}</div></section>`;
    }).join('');
    menuBuilt = true;
  }
  function renderMenu() {
    if (!menuBuilt) buildMenu();
    const q = query.trim();
    const byId = new Map(MENU.map(i => [i.id, i]));
    let shown = 0;
    document.querySelectorAll('#menuList .menu-cat').forEach(sec => {
      const inCat = activeCat === 'All' || sec.dataset.sec === activeCat;
      let n = 0;
      sec.querySelectorAll('.cell').forEach(cell => {
        const ok = inCat && cell.dataset.ids.split(' ').some(id => itemMatches(byId.get(id), q));
        cell.hidden = !ok; if (ok) n++;
      });
      sec.hidden = n === 0; shown += n;
    });
    const empty = $('#menuEmpty');
    empty.hidden = shown > 0;
    if (!shown) empty.textContent = q ? `Nothing on the menu matches "${q}". Try another word or pick All.` : 'No items in this category yet.';
  }
  $('#catChips').addEventListener('click', e => {
    const b = e.target.closest('[data-cat]'); if (!b) return;
    activeCat = b.dataset.cat;
    $$('#catChips .chip').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    renderMenu();
  });
  $('#menuSearch').addEventListener('input', e => { query = e.target.value; renderMenu(); });
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-go-cat]'); if (!t) return;
    activeCat = t.dataset.goCat; query = ''; $('#menuSearch').value = '';
    $$('#catChips .chip').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.cat === activeCat)));
    renderMenu();
  });

  /* ---------- Add / remove (menu and cart share this) ---------- */
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const id = b.dataset.id, act = b.dataset.act;
    if (!byId.has(id)) return;
    if (act === 'add' || act === 'inc') setQty(id, qty(id) + 1);
    else if (act === 'dec') setQty(id, qty(id) - 1);
    else if (act === 'remove') setQty(id, 0);
  });

  function refreshCartUI(changedId) {
    const focused = document.activeElement;
    const fAct = focused?.dataset?.act, fId = focused?.dataset?.id, inCart = !!focused?.closest?.('#cartBody');
    // menu controls
    if (changedId) {
      const item = byId.get(changedId);
      $$(`[data-ctl="${cssId(changedId)}"]`).forEach(el => { el.innerHTML = ctlHTML(item); });
    }
    // counts
    const n = count();
    $$('[data-count]').forEach(el => { el.textContent = n; if (el.classList.contains('badge')) el.hidden = n === 0; });
    $$('.nav-wide [data-nav="cart"], .tabbar [data-nav="cart"]').forEach(a => a.setAttribute('aria-label', `Cart, ${n} item${n === 1 ? '' : 's'}`));
    $('#cartBarWord').textContent = n === 1 ? 'item' : 'items';
    updateCartBar();
    if (current === 'cart') renderCart();
    if (current === 'checkout') renderCheckout();
    // keep keyboard focus in a sensible place
    if (fId && fId === changedId) {
      const scope = inCart ? $('#cartBody') : document;
      const same = $(`[data-act="${fAct}"][data-id="${cssId(fId)}"]`, scope);
      const other = $(`[data-id="${cssId(fId)}"]`, scope);
      if (same && same !== focused) same.focus();
      else if (!document.contains(focused)) (other || (inCart ? ($('#cartBody button, #cartBody a')) : null) || $(`#h-${current}`))?.focus();
    }
  }
  function updateCartBar() { $('#cartBar').hidden = !(current === 'menu' && count() > 0); }

  /* ---------- Cart page ---------- */
  function totalsHTML() {
    const t = totals();
    const allTbc = t.sum === 0 && t.unpriced > 0;
    return `<div class="totals" aria-live="polite">
      <div class="row"><span>Items</span><span>${t.count}</span></div>
      <div class="row grand"><span>Total</span><span>${allTbc ? 'TBC' : money(t.sum)}</span></div>
      ${t.unpriced ? `<p class="note">${t.unpriced} item${t.unpriced === 1 ? ' has' : 's have'} no price yet. WFC will confirm the final total on WhatsApp.</p>` : ''}
      <p class="note">Delivery charges, if any, are confirmed by WFC on WhatsApp.</p>
    </div>`;
  }
  function renderCart() {
    const body = $('#cartBody');
    if (!count()) {
      body.innerHTML = `<p class="empty">Your cart is empty.</p><a class="btn btn-red" href="#menu">Browse the menu</a>`;
      return;
    }
    body.innerHTML = `<ul class="lines">${lines().map(({ item, q }) => `
      <li class="line">
        <div><h3>${esc(item.name)}</h3><span class="each">${hasPrice(item) ? `${money(item.price)} each` : 'Price TBC'}</span></div>
        <span class="sub">${hasPrice(item) ? money(item.price * q) : 'TBC'}</span>
        <div class="ctl-row">
          <span class="stepper" role="group" aria-label="${esc(item.name)} quantity">
            <button type="button" data-act="dec" data-id="${esc(item.id)}" aria-label="Remove one ${esc(item.name)}">${ic.minus}</button>
            <output>${q}</output>
            <button type="button" data-act="inc" data-id="${esc(item.id)}" aria-label="Add one more ${esc(item.name)}">${ic.plus}</button>
          </span>
          <button type="button" class="remove" data-act="remove" data-id="${esc(item.id)}" aria-label="Remove ${esc(item.name)} from cart">Remove</button>
        </div>
      </li>`).join('')}</ul>
      ${totalsHTML()}
      <div class="cart-actions">
        <a class="btn btn-red btn-block" href="#checkout">Go to checkout</a>
        <a class="btn btn-ghost-dark btn-block" href="#menu">Add more items</a>
        <button type="button" class="link-btn" id="clearAsk">Empty the cart</button>
        <div class="confirm-clear" id="clearBox" hidden>
          <p><b>Remove everything from your cart?</b></p>
          <div class="row-btns"><button type="button" class="btn btn-red" id="clearYes">Yes, empty it</button><button type="button" class="btn btn-ghost-dark" id="clearNo">Keep my items</button></div>
        </div>
      </div>`;
  }
  $('#cartBody').addEventListener('click', e => {
    if (e.target.closest('#clearAsk')) { $('#clearBox').hidden = false; $('#clearNo').focus(); }
    else if (e.target.closest('#clearNo')) { $('#clearBox').hidden = true; $('#clearAsk').focus(); }
    else if (e.target.closest('#clearYes')) { cart = {}; store.set(KEY_CART, cart); live('Cart emptied.'); MENU.forEach(i => $$(`[data-ctl="${cssId(i.id)}"]`).forEach(el => el.innerHTML = ctlHTML(i))); refreshCartUI(); $('#h-cart').focus(); }
  });

  /* ---------- Checkout ---------- */
  const form = $('#coForm');
  const F = { name: $('#f-name'), phone: $('#f-phone'), address: $('#f-address'), note: $('#f-note') };
  const typeVal = () => (form.querySelector('input[name="type"]:checked') || {}).value || '';

  // Restore saved details (customer's own device only)
  const saved = store.get(KEY_FORM, {});
  if (saved && typeof saved === 'object') {
    for (const k of ['name', 'phone', 'address', 'note']) if (typeof saved[k] === 'string') F[k].value = saved[k];
    if (saved.type === 'delivery' || saved.type === 'pickup') $(`#f-${saved.type}`).checked = true;
  }
  const saveForm = () => store.set(KEY_FORM, { name: F.name.value, phone: F.phone.value, type: typeVal(), address: F.address.value, note: F.note.value });
  function syncAddress() { $('#addrField').hidden = typeVal() !== 'delivery'; }
  syncAddress();
  form.addEventListener('input', e => { saveForm(); if (e.target.name === 'type') syncAddress(); clearErr(e.target); });
  form.addEventListener('change', e => { if (e.target.name === 'type') { syncAddress(); saveForm(); clearErr(e.target); } });

  function normPhone(v) { return String(v).replace(/[\s\-().]/g, ''); }
  function validPhone(v) { return /^(?:\+92|0092|92|0)(?:3\d{9}|[1-9]\d{8,9})$/.test(normPhone(v)); }

  function validate() {
    const errs = [];
    const name = F.name.value.trim();
    if (name.length < 2 || !/\p{L}/u.test(name)) errs.push(['name', 'Enter your name.', F.name]);
    if (!F.phone.value.trim()) errs.push(['phone', 'Enter your phone number.', F.phone]);
    else if (!validPhone(F.phone.value)) errs.push(['phone', 'Enter a Pakistani number like 0300 1234567.', F.phone]);
    const type = typeVal();
    if (!type) errs.push(['type', 'Choose delivery or pickup.', $('#f-delivery')]);
    if (type === 'delivery') {
      const a = F.address.value.trim();
      if (!a) errs.push(['address', 'Enter your delivery address.', F.address]);
      else if (a.length < 10) errs.push(['address', 'Add more detail to the address, such as street, area and a landmark.', F.address]);
    }
    if (F.note.value.length > 300) errs.push(['note', 'Keep the note under 300 characters.', F.note]);
    return errs;
  }
  function clearErr(el) {
    if (!el) return;
    const key = el.name === 'type' ? 'type' : el.name;
    if (!key) return;
    const target = key === 'type' ? $('#typeSet') : el;
    if (target.getAttribute('aria-invalid') === 'true') { target.removeAttribute('aria-invalid'); $(`#e-${key}`).textContent = ''; }
  }
  function showErrors(errs) {
    ['name', 'phone', 'type', 'address', 'note'].forEach(k => { $(`#e-${k}`).textContent = ''; });
    [F.name, F.phone, F.address, F.note, $('#typeSet')].forEach(el => el.removeAttribute('aria-invalid'));
    const box = $('#errBox');
    if (!errs.length) { box.hidden = true; return; }
    for (const [k, msg] of errs) {
      $(`#e-${k}`).textContent = msg;
      (k === 'type' ? $('#typeSet') : F[k]).setAttribute('aria-invalid', 'true');
    }
    box.innerHTML = `<b>Please fix ${errs.length === 1 ? 'this' : `these ${errs.length} things`}:</b><ul>${errs.map(([k, msg]) => `<li><a href="#home" data-fix="${k}">${esc(msg)}</a></li>`).join('')}</ul>`;
    box.hidden = false;
    box.focus();
  }
  $('#errBox').addEventListener('click', e => {
    const a = e.target.closest('[data-fix]'); if (!a) return;
    e.preventDefault();
    const k = a.dataset.fix;
    (k === 'type' ? $('#f-delivery') : F[k]).focus();
  });

  function buildMessage() {
    const t = totals();
    const type = typeVal();
    const out = [];
    out.push(`*New order for ${C.short} ${C.city}*`, '');
    out.push(`Name: ${F.name.value.trim()}`);
    out.push(`Phone: ${F.phone.value.trim()}`);
    out.push(`Order type: ${type === 'delivery' ? 'Delivery' : 'Pickup'}`);
    if (type === 'delivery') out.push(`Address: ${F.address.value.split(/\n+/).map(x => x.trim().replace(/,+$/, '')).filter(Boolean).join(', ')}`);
    out.push('', '*Items*');
    for (const { item, q } of lines()) out.push(`- ${q} x ${item.name}: ${hasPrice(item) ? money(item.price * q) : 'price TBC'}`);
    out.push('');
    if (t.unpriced && t.sum) out.push(`*Total: ${money(t.sum)}* + ${t.unpriced} item${t.unpriced === 1 ? '' : 's'} with price TBC`);
    else if (t.unpriced) out.push('*Total: to be confirmed*');
    else out.push(`*Total: ${money(t.sum)}*`);
    const note = F.note.value.trim();
    if (note) out.push('', `Note: ${note}`);
    return out.join('\n');
  }
  function waUrl(msg) { return `${waBase}?text=${encodeURIComponent(msg)}`; }

  function renderCheckout() {
    const empty = !count();
    $('#checkoutEmpty').hidden = !empty;
    $('#checkoutMain').hidden = empty;
    if (empty) return;
    const t = totals();
    $('#coSummary').innerHTML = `<b>${t.count} item${t.count === 1 ? '' : 's'}</b>
      <ul>${lines().map(({ item, q }) => `<li>${q} x ${esc(item.name)}</li>`).join('')}</ul>
      <span class="tot">Total: ${t.sum ? money(t.sum) : 'TBC'}${t.unpriced && t.sum ? ' + items with price TBC' : ''}</span>
      &nbsp;<a href="#cart">Change</a>`;
    if (!$('#review').hidden) { const m = buildMessage(); $('#waPreview').textContent = m; $('#waLink').href = waUrl(m); }
  }

  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!count()) { renderCheckout(); return; }
    const errs = validate();
    showErrors(errs);
    if (errs.length) return;
    saveForm();
    const m = buildMessage();
    $('#waPreview').textContent = m;
    $('#waLink').href = waUrl(m);
    form.hidden = true;
    $('#review').hidden = false;
    $('#afterSend').hidden = true;
    $('#h-review').focus();
  });
  $('#editBtn').addEventListener('click', () => { $('#review').hidden = true; form.hidden = false; F.name.focus(); });
  $('#waLink').addEventListener('click', () => { $('#afterSend').hidden = false; });
  $('#copyBtn').addEventListener('click', async () => {
    const b = $('#copyBtn');
    try { await navigator.clipboard.writeText($('#waPreview').textContent); b.textContent = 'Copied'; }
    catch { b.textContent = 'Copy failed, select the text above'; }
    setTimeout(() => { b.textContent = 'Copy order text'; }, 2500);
  });
  $('#newOrderBtn').addEventListener('click', () => {
    cart = {}; store.set(KEY_CART, cart);
    F.note.value = ''; saveForm();
    MENU.forEach(i => $$(`[data-ctl="${cssId(i.id)}"]`).forEach(el => el.innerHTML = ctlHTML(i)));
    $('#review').hidden = true; form.hidden = false;
    refreshCartUI();
    live('New order started. Your cart is empty.');
    location.hash = 'menu';
  });

  /* ---------- Contact ---------- */
  $('#contactList').innerHTML = `
    <li><a href="${esc(telHref)}"><span class="ico">${ic.phone}</span><span><b>Call</b><span>${esc(C.phoneDisplay)}</span></span></a></li>
    <li><a href="${esc(waBase)}" target="_blank" rel="noopener"><span class="ico">${ic.wa}</span><span><b>WhatsApp</b><span>${esc(C.whatsappDisplay)}</span></span></a></li>
    <li><a href="${esc(igHref)}" target="_blank" rel="noopener"><span class="ico">${ic.ig}</span><span><b>Instagram</b><span>@${esc(C.instagram)}</span></span></a></li>`;
  $('#addrBlock').innerHTML = C.address
    ? `<p class="addr"><b>Address</b><br>${esc(C.address)}</p>`
    : `<p class="addr"><b>Address</b><br>Mansehra, Khyber Pakhtunkhwa. <span class="ph">Street address placeholder</span></p>`;
  const mapLink = C.mapLink ? `<p><a class="btn btn-ghost-dark" href="${esc(C.mapLink)}" target="_blank" rel="noopener">Open in Google Maps</a></p>` : '';
  $('#mapBlock').innerHTML = C.mapEmbedUrl
    ? `<div class="map"><iframe src="${esc(C.mapEmbedUrl)}" title="Map showing WFC in Mansehra" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe></div>${mapLink}`
    : `<div class="map ph-map">${ic.pin}<p><b>Map placeholder.</b> The map appears here once WFC's Google Maps location is added.</p></div>${mapLink}`;

  /* ---------- Router ---------- */
  let current = null;
  function route(focus) {
    const name = location.hash.replace(/^#/, '');
    const view = VIEWS.includes(name) ? name : 'home';
    current = view;
    $$('.view').forEach(v => { v.hidden = v.dataset.view !== view; });
    $$('[data-nav]').forEach(a => { if (a.dataset.nav === view) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    if (view === 'menu') renderMenu();
    if (view === 'cart') renderCart();
    if (view === 'checkout') { renderCheckout(); }
    updateCartBar();
    document.title = view === 'home' ? 'WFC Mansehra' : `${view[0].toUpperCase() + view.slice(1)} | WFC Mansehra`;
    if (focus) { window.scrollTo(0, 0); $(`#h-${view}`)?.focus({ preventScroll: true }); }
  }
  window.addEventListener('hashchange', () => route(true));
  $('#skipLink').addEventListener('click', e => { e.preventDefault(); $(`#h-${current}`)?.focus(); });

  refreshCartUI();
  route(false);

  // Exposed for automated tests only.
  window.__wfc = { buildMessage, waUrl, validate, validPhone, totals, getCart: () => ({ ...cart }) };
}
