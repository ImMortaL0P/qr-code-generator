/* ============================================================
   Codes — Kraft Studios
   Bespoke + suite sections: hand-drawn example codes, the brief
   form and its live ticket, the CUSTOM type wall, the pill nav
   highlight, and the three suite demos (sharpen, scrape, Brush Art wall).
   Depends on qrcode-generator and js/qr-style.js (KraftQR).
   ============================================================ */
(function () {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const f = (n) => Math.round(n * 10) / 10;
  const STUDIO_EMAIL = 'hello@kraftstudios.site';

  let toastTimer = 0;
  function toast(msg) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-on'), 2600);
  }

  function qrMatrix(text, ecc) {
    const q = window.qrcode(0, ecc);
    q.addData(text, 'Byte');
    q.make();
    const count = q.getModuleCount();
    const matrix = [];
    for (let r = 0; r < count; r++) {
      const row = [];
      for (let c = 0; c < count; c++) row.push(q.isDark(r, c));
      matrix.push(row);
    }
    return { count, matrix };
  }

  // Place a KraftQR drawing inside a larger SVG as a nested <svg>.
  function nestQr(opts, x, y, w, h) {
    const res = window.KraftQR.build(opts);
    return res.svg.replace(/^<svg[^>]*?viewBox="([^"]+)"[^>]*>/, (m, vb) =>
      `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${vb}" preserveAspectRatio="xMidYMid meet">`);
  }

  // ---------------------------------------------------------------------------
  // Hand-drawn helpers: seeded jitter, two-pass strokes, riso offset fills
  // ---------------------------------------------------------------------------
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function rough(pts, closed, rnd, j = 1.3, passes = 2) {
    let d = '';
    for (let p = 0; p < passes; p++) {
      const P = pts.map(([x, y]) => [x + (rnd() - 0.5) * j * 2, y + (rnd() - 0.5) * j * 2]);
      if (closed) P.push([P[0][0] + (rnd() - 0.5) * j, P[0][1] + (rnd() - 0.5) * j]);
      d += `M${f(P[0][0])} ${f(P[0][1])}`;
      for (let i = 1; i < P.length; i++) {
        const [x0, y0] = P[i - 1];
        const [x1, y1] = P[i];
        const mx = (x0 + x1) / 2 + (rnd() - 0.5) * j * 1.6;
        const my = (y0 + y1) / 2 + (rnd() - 0.5) * j * 1.6;
        d += `Q${f(mx)} ${f(my)} ${f(x1)} ${f(y1)}`;
      }
    }
    return d;
  }

  const ring = (cx, cy, r, n = 22) => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  });
  const poly = (pts) => 'M' + pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L') + 'Z';
  const circ = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;

  function wobble(id, seed) {
    return `<filter id="${id}" x="-5%" y="-5%" width="110%" height="110%">` +
      `<feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="${seed}"/>` +
      `<feDisplacementMap in="SourceGraphic" scale="3.4" xChannelSelector="R" yChannelSelector="G"/></filter>`;
  }

  // One sketch = flat riso fills (shifted off-register) + wobbly ink line art + a clean, scannable code.
  function sketchSvg(i, bg, fills, inkD, ink, extra, qr, blend = 'multiply') {
    const id = `wb${i}`;
    return `<svg viewBox="0 0 300 340" role="img" aria-hidden="true">` +
      `<defs>${wobble(id, i * 7 + 3)}</defs>` +
      `<rect width="300" height="340" fill="${bg}"/>` +
      `<g transform="translate(4 3)" style="mix-blend-mode:${blend}">${fills}</g>` +
      `<path d="${inkD}" fill="none" stroke="${ink}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" filter="url(#${id})"/>` +
      (extra || '') + qr + `</svg>`;
  }

  const SKETCH_URL = 'https://kraftstudios.site/custom';

  function buildSketches() {
    const host = $('#sketches');
    if (!host || !window.KraftQR || typeof window.qrcode !== 'function') return;
    let data;
    try { data = qrMatrix(SKETCH_URL, 'H'); } catch (e) { return; }
    const base = { count: data.count, matrix: data.matrix, margin: 1, size: 120 };
    const out = [];

    // 1 — café cup sleeve
    {
      const r = rng(11);
      const cup = [[70, 112], [230, 112], [210, 312], [90, 312]];
      const sleeve = [[75, 162], [225, 162], [214, 276], [86, 276]];
      const lid = [[60, 92], [240, 92], [240, 112], [60, 112]];
      const cap = [[84, 74], [216, 74], [226, 92], [74, 92]];
      const steam = [0, 1, 2].map((k) => {
        const x = 118 + k * 32;
        return [[x, 66], [x - 9, 54], [x + 6, 42], [x - 6, 30], [x + 4, 18]];
      });
      const fills = `<path d="${poly(cup)}" fill="#fffaf2"/><path d="${poly(sleeve)}" fill="#c9955b"/>` +
        `<path d="${poly(lid)}" fill="#2e6b4f"/><path d="${poly(cap)}" fill="#3f8a67"/>`;
      const ink = rough(cup, true, r) + rough(sleeve, true, r) + rough(lid, true, r) + rough(cap, true, r) +
        steam.map((s) => rough(s, false, r, 1.1, 1)).join('');
      const qr = nestQr({ ...base, fg: '#3b2516', bg: '#fbf3e6', body: 'liquid', eyeFrame: 'rounded', eyeBall: 'rounded' }, 104, 172, 92, 92);
      out.push({ svg: sketchSvg(1, '#f6efe3', fills, ink, '#2a1d12', '', qr), brand: 'Corner Café — cup sleeve', note: 'steam is just for show, the code sits flat on the sleeve', r: -3, tape: '#f3d58a' });
    }

    // 2 — night market poster, the badge is the sun
    {
      const r = rng(23);
      let rays = '';
      let rayFill = '';
      for (let k = 0; k < 18; k++) {
        const a = (k / 18) * Math.PI * 2 + 0.09;
        const a1 = a - 0.07, a2 = a + 0.07;
        const p = [[150 + Math.cos(a1) * 108, 158 + Math.sin(a1) * 108], [150 + Math.cos(a) * (Math.sin(a) > 0.6 ? 126 : 140), 158 + Math.sin(a) * (Math.sin(a) > 0.6 ? 126 : 140)], [150 + Math.cos(a2) * 108, 158 + Math.sin(a2) * 108]];
        rays += rough(p, false, r, 1, 1);
        rayFill += `<path d="${poly(p)}" fill="#f2a93b"/>`;
      }
      const stars = [[34, 40], [266, 52], [40, 262], [258, 246], [282, 304]].map(([x, y]) =>
        rough([[x, y - 9], [x + 2, y - 2], [x + 9, y], [x + 2, y + 2], [x, y + 9], [x - 2, y + 2], [x - 9, y], [x - 2, y - 2]], true, r, 0.6, 1)).join('');
      const extra = `<text x="150" y="326" text-anchor="middle" font-family="Anton, Impact, sans-serif" font-size="32" letter-spacing="2" fill="#f2a93b">NIGHT MARKET</text>`;
      const qr = nestQr({ ...base, fg: '#1f2a5a', bg: '#fdf3dc', body: 'dots', eyeFrame: 'circle', eyeBall: 'circle', frame: { style: 'circle', label: 'Fridays · Pier 9 · Fridays', color: '#f2a93b', labelColor: '#1f2a5a' } }, 52, 60, 196, 196);
      out.push({ svg: sketchSvg(2, '#1f2a5a', rayFill, rays + stars, '#fdf3dc', extra, qr, 'normal'), brand: 'Night Market — poster', note: 'the badge ring doubles as the sun', r: 2.2, tape: '#e9e2d3' });
    }

    // 3 — florist hang tag
    {
      const r = rng(37);
      const tag = [[86, 74], [150, 30], [214, 74], [214, 318], [86, 318]];
      const flower = (cx, cy, s) => [0, 1, 2, 3, 4].map((k) => {
        const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
        return [cx + Math.cos(a) * 7 * s, cy + Math.sin(a) * 7 * s];
      });
      const blooms = [[112, 284, 1.1], [150, 296, 1.25], [190, 280, 1]];
      let fills = `<path d="${poly(tag)}" fill="#f6d6dc"/>`;
      let ink = rough(tag, true, r) + rough(ring(150, 58, 8, 12), true, r, 0.7) +
        rough([[150, 50], [176, 24], [214, 14], [250, 22]], false, r, 0.8, 1);
      blooms.forEach(([cx, cy, s]) => {
        ink += rough([[cx, cy + 6], [cx + (cx - 150) * 0.15, cy + 18], [cx, 316]], false, r, 0.6, 1);
        flower(cx, cy, s).forEach(([px, py]) => {
          fills += `<path d="${circ(px, py, 6.5 * s)}" fill="#e98aa0"/>`;
          ink += rough(ring(px, py, 6.5 * s, 10), true, r, 0.5, 1);
        });
        fills += `<path d="${circ(cx, cy, 4.2 * s)}" fill="#f2c14e"/>`;
      });
      [[98, 304, -1], [202, 300, 1]].forEach(([x, y, d]) => {
        const leaf = [[x, y], [x + d * 10, y - 12], [x + d * 22, y - 10], [x + d * 12, y + 2]];
        fills += `<path d="${poly(leaf)}" fill="#7fb069"/>`;
        ink += rough(leaf, true, r, 0.6, 1);
      });
      const extra = `<text x="150" y="250" text-anchor="middle" font-family="Caveat, 'Comic Sans MS', cursive" font-weight="700" font-size="30" fill="#1f6b45">Bloom &amp; Co.</text>`;
      const qr = nestQr({ ...base, fg: '#1f6b45', bg: '#fffaf6', body: 'classy', eyeFrame: 'leaf', eyeBall: 'leaf', eyeColor: '#d6457a' }, 98, 106, 104, 104);
      out.push({ svg: sketchSvg(3, '#efe7dd', fills, ink, '#2b2a28', extra, qr), brand: 'Bloom & Co. — hang tag', note: 'petals stay clear of the quiet zone', r: -1.6, tape: '#bfe0d4' });
    }

    // 4 — record label
    {
      const r = rng(53);
      const sleeve = [[14, 46], [196, 46], [196, 296], [14, 296]];
      const fills = `<path d="${poly(sleeve)}" fill="#f2a93b"/>`;
      const disc = `<circle cx="178" cy="171" r="114" fill="#1b1b1b"/>` +
        [104, 92, 80].map((rr) => `<circle cx="178" cy="171" r="${rr}" fill="none" stroke="#3b3b3b" stroke-width="1.2"/>`).join('') +
        `<circle cx="178" cy="171" r="66" fill="#e23b2f"/>`;
      const ink = rough(sleeve, true, r) + rough(ring(178, 171, 114, 28), true, r, 1.1) + rough(ring(178, 171, 66, 20), true, r, 0.9);
      const extra = `<text x="32" y="282" font-family="Anton, Impact, sans-serif" font-size="34" fill="#161616" transform="rotate(-90 32 282)">SIDE A</text>`;
      const qr = nestQr({ ...base, fg: '#161616', bg: '#ffffff', body: 'rounded', eyeFrame: 'circle', eyeBall: 'circle' }, 140, 133, 76, 76);
      const svg = sketchSvg(4, '#e8e2d6', fills + disc, ink, '#161616', '', extra + qr);
      out.push({ svg, brand: 'Lo-fi Records — label', note: 'spin it, it still scans', r: 2.8, tape: '#f0c3b5' });
    }

    host.innerHTML = out.map((s, i) =>
      `<figure class="sketch reveal" style="--r:${s.r}deg;--tape:${s.tape};--d:${(i * 0.08).toFixed(2)}s">` +
      `<div class="sketch__paper">${s.svg}<figcaption><span class="sketch__brand mono">${s.brand.replace('&', '&amp;')}</span>` +
      `<span class="sketch__note">${s.note}</span></figcaption></div></figure>`).join('');
  }

  // ---------------------------------------------------------------------------
  // Brief form + live ticket
  // ---------------------------------------------------------------------------
  const PICK_ICONS = {
    illus: '<path d="M7 9h14l-2 13H9z"/><path d="M10 6c0-2 2-2 2-4M15 6c0-2 2-2 2-4"/>',
    logo: '<circle cx="14" cy="14" r="10"/><path d="M10 18V10l8 8V10"/>',
    photo: '<rect x="4" y="6" width="20" height="16" rx="2"/><path d="M4 19l6-6 5 5 3-3 6 6"/><circle cx="19" cy="11" r="2"/>',
    pattern: '<circle cx="8" cy="8" r="2"/><circle cx="14" cy="8" r="2"/><circle cx="20" cy="8" r="2"/><circle cx="8" cy="14" r="2"/><circle cx="20" cy="14" r="2"/><circle cx="8" cy="20" r="2"/><circle cx="14" cy="20" r="2"/>'
  };

  function initBrief() {
    const form = $('#briefForm');
    if (!form) return;
    $$('.pick__ico', form).forEach((el) => {
      el.innerHTML = `<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${PICK_ICONS[el.dataset.ico] || ''}</svg>`;
    });

    const steps = $$('.brief__step', form);
    const dots = $$('.brief__dots li', form);
    const bar = $('#briefBar');
    const back = $('#briefBack');
    const next = $('#briefNext');
    const err = $('#briefErr');
    const done = $('#briefDone');
    const rows = $('#ticketRows');
    const qrHost = $('#ticketQr');
    const endpoint = form.dataset.endpoint || `https://formsubmit.co/ajax/${STUDIO_EMAIL}`;
    let no = '';
    const newNo = () => { no = String(Math.floor(1000 + Math.random() * 9000)); $('#briefNo').textContent = no; };
    newNo();
    let step = 0;
    let sending = false;

    const vals = () => {
      const fd = new FormData(form);
      const due = fd.get('due');
      return {
        use: fd.getAll('use'),
        count: fd.get('count') || '',
        look: fd.getAll('look'),
        budget: fd.get('budget') || '',
        due: due ? new Date(due + 'T00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '',
        name: (fd.get('name') || '').trim(),
        email: (fd.get('email') || '').trim(),
        brand: (fd.get('brand') || '').trim(),
        msg: (fd.get('msg') || '').trim()
      };
    };

    const subjectOf = (v) => `Custom QR brief #${no}` + (v.brand || v.name ? ` — ${v.brand || v.name}` : '');
    // Field names become the rows of the email the studio receives.
    const payloadOf = (v) => ({
      _subject: subjectOf(v),
      _template: 'table',
      _captcha: 'false',
      _replyto: v.email,
      _honey: (form.elements._honey && form.elements._honey.value) || '',
      Brief: `#${no}`,
      Name: v.name,
      Email: v.email,
      Brand: v.brand || '—',
      'Code lives on': v.use.join(', ') || 'Not sure yet',
      Designs: v.count,
      Direction: v.look.join(', ') || 'Open to ideas',
      Budget: v.budget,
      'Needed by': v.due || '—',
      Message: v.msg || '—',
      'Sent from': location.href.split('#')[0]
    });

    // The ticket QR opens this page on a phone with the answers so far filled in.
    const FIELDS = ['use', 'count', 'look', 'budget', 'due', 'name', 'email', 'brand'];
    const MULTI = ['use', 'look'];
    const handoffOf = () => {
      const fd = new FormData(form);
      const state = {};
      FIELDS.forEach((k) => {
        const all = fd.getAll(k).map(String).filter(Boolean);
        if (all.length) state[k] = MULTI.includes(k) ? all : all[0];
      });
      return `${location.href.split('#')[0]}#brief=${encodeURIComponent(JSON.stringify(state))}`;
    };
    const restoreHandoff = () => {
      const m = location.hash.match(/^#brief=(.+)$/);
      if (!m) return false;
      let state;
      try { state = JSON.parse(decodeURIComponent(m[1])); } catch (e) { return false; }
      if (!state || typeof state !== 'object') return false;
      FIELDS.forEach((k) => {
        if (!(k in state)) return;
        const want = [].concat(state[k]).map(String);
        $$(`[name="${k}"]`, form).forEach((el) => {
          if (el.type === 'checkbox' || el.type === 'radio') el.checked = want.includes(el.value);
          else el.value = want[0] || '';
        });
      });
      try { history.replaceState(null, '', location.pathname + location.search + '#custom'); } catch (e) { /* ignore */ }
      return true;
    };

    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    let qrTimer = 0;
    let lastQr = '';
    function renderTicket() {
      const v = vals();
      const row = (k, val) => `<div><dt>${k}</dt><dd${val ? '' : ' class="is-empty"'}>${val ? esc(val) : '—'}</dd></div>`;
      rows.innerHTML = row('For', v.use.join(', ')) + row('Designs', v.count) + row('Direction', v.look.join(', ')) +
        row('Budget', v.budget) + row('Needed by', v.due) + row('From', [v.name, v.brand].filter(Boolean).join(' · '));
      clearTimeout(qrTimer);
      qrTimer = setTimeout(() => {
        const text = handoffOf();
        if (text === lastQr || !window.KraftQR) return;
        lastQr = text;
        try {
          const d = qrMatrix(text, 'L');
          qrHost.innerHTML = window.KraftQR.build({ count: d.count, matrix: d.matrix, margin: 1, fg: '#161616', bg: '#fffdf8', body: 'rounded', eyeFrame: 'rounded', eyeBall: 'rounded', eyeColor: '#e23b2f', size: 120 }).svg;
        } catch (e) { /* too long: keep the previous code */ }
      }, 140);
    }

    function show(n) {
      step = n;
      const finished = n >= steps.length;
      steps.forEach((s, i) => s.classList.toggle('is-on', i === n));
      dots.forEach((d, i) => { d.classList.toggle('is-on', i === n); d.classList.toggle('is-done', i < n); });
      done.hidden = !finished;
      form.classList.toggle('is-finished', finished);
      bar.style.transform = `scaleX(${finished ? 1 : (n + 1) / (steps.length + 1)})`;
      back.disabled = n === 0 || finished;
      next.hidden = finished;
      back.hidden = finished;
      next.textContent = n === steps.length - 1 ? 'Send brief →' : 'Next →';
      err.textContent = '';
    }

    function validate(n) {
      const v = vals();
      if (n === 0 && !v.use.length) return 'Pick at least one, or “Something else”.';
      if (n === 2) {
        if (!v.name) { form.elements.name.focus(); return 'Add your name so we know who to reply to.'; }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) { form.elements.email.focus(); return 'That email doesn’t look right.'; }
      }
      return '';
    }

    function fail(msg) {
      err.textContent = msg;
      form.classList.remove('is-shake');
      void form.offsetWidth;
      form.classList.add('is-shake');
    }

    function setSending(on) {
      sending = on;
      form.classList.toggle('is-sending', on);
      form.setAttribute('aria-busy', on ? 'true' : 'false');
      next.disabled = on;
      back.disabled = on;
      if (on) { next.textContent = 'Sending…'; err.textContent = ''; }
    }

    async function send() {
      const v = vals();
      setSending(true);
      try {
        const ctl = 'AbortController' in window ? new AbortController() : null;
        const timer = ctl && setTimeout(() => ctl.abort(), 20000);
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(payloadOf(v)),
          signal: ctl ? ctl.signal : undefined
        });
        if (timer) clearTimeout(timer);
        const data = await res.json().catch(() => ({}));
        if (!res.ok || data.success === false || data.success === 'false') throw new Error(data.message || `HTTP ${res.status}`);
        setSending(false);
        $('#briefSentNo').textContent = no;
        $('#briefSentTo').textContent = v.email;
        show(steps.length);
      } catch (e) {
        console.warn('Brief not sent:', e && e.message);
        setSending(false);
        show(steps.length - 1);
        fail(navigator.onLine === false
          ? 'You look offline. Reconnect and press Send again.'
          : 'Couldn’t send just now. Press Send to try again.');
      }
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (sending) return;
      const problem = validate(step);
      if (problem) { fail(problem); return; }
      if (step < steps.length - 1) { show(step + 1); return; }
      send();
    });
    back.addEventListener('click', () => show(Math.max(0, step - 1)));
    form.addEventListener('input', renderTicket);
    form.addEventListener('change', () => { renderTicket(); if (err.textContent && !validate(step)) err.textContent = ''; });

    $('#briefAgain').addEventListener('click', () => { form.reset(); newNo(); renderTicket(); show(0); });

    if (restoreHandoff()) {
      // Opened from the ticket QR: land on the brief, at the contact step if the
      // project answers are already in.
      renderTicket();
      show(vals().use.length ? 2 : 0);
      setTimeout(() => {
        if (window.KraftMotion && window.KraftMotion.scrollTo) window.KraftMotion.scrollTo(form);
        else form.scrollIntoView();
      }, 400);
      return;
    }

    renderTicket();
    show(0);
  }

  // ---------------------------------------------------------------------------
  // CUSTOM type wall: per-letter parallax at different speeds
  // ---------------------------------------------------------------------------
  function initWall() {
    const sec = $('.custom');
    if (!sec || reduce) return;
    let queued = false;
    const update = () => {
      queued = false;
      const r = sec.getBoundingClientRect();
      const vh = window.innerHeight;
      if (r.bottom < -100 || r.top > vh + 100) return;
      const p = clamp((r.top + Math.min(r.height, vh) / 2 - vh / 2) / vh, -1.2, 1.2);
      sec.style.setProperty('--p', p.toFixed(3));
    };
    const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    update();
  }

  // ---------------------------------------------------------------------------
  // Pill nav: highlight the section in view
  // ---------------------------------------------------------------------------
  function initNavSpy() {
    const links = $$('.nav__links a[href^="#"]');
    if (!links.length || !('IntersectionObserver' in window)) return;
    const map = new Map();
    links.forEach((a) => { const s = $(a.getAttribute('href')); if (s) map.set(s, a); });
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        links.forEach((a) => a.classList.toggle('is-active', a === map.get(e.target)));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    map.forEach((a, s) => io.observe(s));
  }

  // ---------------------------------------------------------------------------
  // Suite: sharpen compare, Brush Art wall, tool links
  // ---------------------------------------------------------------------------
  function sharpScene() {
    let trees = '';
    for (let i = 0; i < 22; i++) {
      const x = i * 15 + 4, h = 26 + ((i * 37) % 17);
      trees += `<path d="M${x} 232 l7 ${-h} l7 ${h}z" fill="${i % 2 ? '#1f4d3c' : '#2a6650'}"/>`;
    }
    let windows = '';
    for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) windows += `<rect x="${236 + c * 11}" y="${120 + r * 16}" width="6" height="9" fill="${(r + c) % 3 ? '#ffd88a' : '#3b3355'}"/>`;
    return `<svg viewBox="0 0 320 240" preserveAspectRatio="xMidYMid slice" width="100%" height="100%">` +
      `<defs><linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6b38f"/><stop offset="1" stop-color="#fbe6c8"/></linearGradient></defs>` +
      `<rect width="320" height="240" fill="url(#skyG)"/><circle cx="96" cy="96" r="34" fill="#e23b2f"/>` +
      `<path d="M0 190 L60 120 L110 170 L170 96 L230 180 L320 130 L320 240 L0 240Z" fill="#7a6f9b"/>` +
      `<path d="M0 214 L80 168 L150 206 L220 160 L320 200 L320 240 L0 240Z" fill="#4b4470"/>` +
      `<rect x="228" y="108" width="52" height="132" fill="#2b2540"/>${windows}${trees}` +
      `<rect x="20" y="20" width="118" height="22" rx="3" fill="#161616"/><text x="79" y="35.5" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10" fill="#f4f1ea" letter-spacing="1.5">KRAFT · 2026</text></svg>`;
  }

  function initSharp() {
    const demo = $('#sharpDemo');
    if (!demo) return;
    $$('.sharp__img', demo).forEach((el) => { el.innerHTML = sharpScene(); });
    const range = $('.sharp__range', demo);
    let touched = false;
    const set = (v) => demo.style.setProperty('--x', v + '%');
    range.addEventListener('input', () => { touched = true; set(range.value); });
    if (reduce || !('IntersectionObserver' in window)) return;
    let visible = false;
    let t0 = 0;
    const tick = (now) => {
      if (touched || !visible) return;
      if (!t0) t0 = now;
      const v = 50 + Math.sin((now - t0) / 900) * 30;
      set(v.toFixed(1));
      range.value = Math.round(v);
      requestAnimationFrame(tick);
    };
    new IntersectionObserver(([e]) => {
      const was = visible;
      visible = e.isIntersecting;
      if (visible && !was) { t0 = 0; requestAnimationFrame(tick); }
    }).observe(demo);
  }

  // Brush Art wall: posters drift a little against the pointer.
  function initBrushWall() {
    const wall = $('#brushWall');
    if (!wall || reduce || !window.matchMedia('(hover: hover)').matches) return;
    let raf = 0, mx = 0, my = 0;
    const apply = () => { raf = 0; wall.style.setProperty('--mx', mx.toFixed(3)); wall.style.setProperty('--my', my.toFixed(3)); };
    wall.addEventListener('pointermove', (e) => {
      const b = wall.getBoundingClientRect();
      mx = (e.clientX - b.left) / b.width * 2 - 1;
      my = (e.clientY - b.top) / b.height * 2 - 1;
      if (!raf) raf = requestAnimationFrame(apply);
    });
    wall.addEventListener('pointerleave', () => { mx = 0; my = 0; if (!raf) raf = requestAnimationFrame(apply); });
  }

  function initToolLinks() {
    $$('.tool__link').forEach((a) => {
      const href = a.dataset.href;
      if (href) { a.href = href; a.target = '_blank'; a.rel = 'noopener'; return; }
      a.addEventListener('click', (e) => { e.preventDefault(); toast(`${a.dataset.tool} — opening soon`); });
    });
  }

  function boot() {
    buildSketches();
    initBrief();
    initWall();
    initNavSpy();
    initSharp();
    initBrushWall();
    initToolLinks();
  }

  // Loaded at the end of <body>, so the DOM is ready. Running now (before
  // motion.js boots on DOMContentLoaded) lets the sketches get reveal treatment.
  boot();
})();
