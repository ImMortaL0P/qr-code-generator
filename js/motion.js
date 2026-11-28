/* ============================================================
   Codes — Kraft Studios · motion layer
   Smooth scroll, scroll-triggered reveals, kinetic type, click
   feedback and the generation animations for the live preview.

   Generation effects draw on a temporary overlay canvas or use CSS
   on the frame. The code's own SVG is never modified, so exports
   and scanning are unaffected.
   ============================================================ */
(function () {
  'use strict';

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeOutBack = (t) => { const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

  const API = { reduced: reduce };
  window.KraftMotion = API;

  // The animated hero plate replaces app.js's static one.
  API.heroReady = !reduce;

  if (!reduce) document.documentElement.classList.add('js-motion');

  // ---------------------------------------------------------------------------
  // Smooth scroll (Lenis)
  // ---------------------------------------------------------------------------
  let lenis = null;
  if (!reduce && typeof window.Lenis === 'function') {
    try {
      lenis = new window.Lenis({
        duration: 1.2,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        orientation: 'vertical',
        gestureOrientation: 'vertical',
        smoothWheel: true,
        wheelMultiplier: 1.05,
        touchMultiplier: 1.6,
        infinite: false,
        prevent: (node) => !!(node.closest && node.closest('textarea, select, input[type="range"], .preview__stage, [data-lenis-prevent]'))
      });
      window.lenis = lenis;
      API.lenis = lenis;
    } catch (e) {
      console.warn('Lenis initialization failed:', e);
      lenis = null;
    }
  }

  API.scrollTo = function (target, options = {}) {
    if (lenis) {
      const nav = document.querySelector('.nav');
      const navOffset = (nav && nav.offsetHeight) || 0;
      const offset = typeof target === 'number' ? 0 : (options.offset !== undefined ? options.offset : -navOffset);
      lenis.scrollTo(target, {
        offset,
        duration: options.duration || 1.25,
        easing: options.easing || ((t) => Math.min(1, 1.001 - Math.pow(2, -10 * t))),
        immediate: options.immediate || false,
        ...options
      });
      return;
    }
    if (typeof target === 'number') window.scrollTo({ top: target, behavior: reduce ? 'auto' : 'smooth' });
    else target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  };

  document.addEventListener('click', (e) => {
    if (e.defaultPrevented) return; // a component already handled this link
    const a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    const href = a.getAttribute('href');
    if (!href || href === '#') return;
    const el = href === '#top' ? 0 : document.querySelector(href);
    if (el === null) return;
    e.preventDefault();
    API.scrollTo(el);
  });

  // ---------------------------------------------------------------------------
  // Split headings into masked words
  // ---------------------------------------------------------------------------
  function splitWords(el) {
    let i = 0;
    const walk = (node) => {
      Array.from(node.childNodes).forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            const w = document.createElement('span');
            w.className = 'w';
            const inner = document.createElement('span');
            inner.className = 'w__i';
            inner.style.setProperty('--wi', i++);
            inner.textContent = part;
            w.appendChild(inner);
            frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') {
          walk(n);
        }
      });
    };
    walk(el);
    el.classList.add('is-split');
  }

  // ---------------------------------------------------------------------------
  // Scroll reveals with batched stagger
  // ---------------------------------------------------------------------------
  function initReveals() {
    $$('[data-split]').forEach(splitWords);

    // Stagger children of the type grid when the controls panel lands.
    $$('.type-grid .type').forEach((t, i) => t.style.setProperty('--ci', i));

    const targets = $$('.reveal, [data-split], [data-count], .step, .format, .footer__mega');
    if (!('IntersectionObserver' in window)) {
      targets.forEach((el) => el.classList.add('is-in'));
      return;
    }

    const io = new IntersectionObserver((entries) => {
      const incoming = entries
        .filter((en) => en.isIntersecting)
        .map((en) => en.target)
        .sort((a, b) => {
          const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
          return (ra.top - rb.top) || (ra.left - rb.left);
        });
      let n = 0;
      incoming.forEach((el) => {
        // Elements that already set their own delay keep it; siblings arriving
        // together cascade 70 ms apart.
        if (!el.style.getPropertyValue('--d') && (el.matches('.card, .step, .format'))) {
          el.style.setProperty('--d', `${n++ * 0.07}s`);
        }
        el.classList.add('is-in');
        if (el.hasAttribute('data-count')) countUp(el);
        io.unobserve(el);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });

    targets.forEach((el) => io.observe(el));
  }

  function countUp(el) {
    const end = parseInt(el.getAttribute('data-count'), 10) || 0;
    const delay = parseFloat(getComputedStyle(el.closest('.reveal') || el).getPropertyValue('--d')) || 0;
    const dur = 1400;
    el.textContent = '0';
    setTimeout(() => {
      const t0 = performance.now();
      const tick = (now) => {
        const t = clamp((now - t0) / dur, 0, 1);
        el.textContent = String(Math.round(end * (1 - Math.pow(2, -10 * t))));
        if (t < 1) requestAnimationFrame(tick);
        else el.textContent = String(end);
      };
      requestAnimationFrame(tick);
    }, delay * 1000 + 250);
  }

  // ---------------------------------------------------------------------------
  // Click feedback: ripples and export "drop"
  // ---------------------------------------------------------------------------
  const RIPPLE = '.btn, .type, .mode-switch__btn, .presets button, .nav__cta, .to-top';
  function initRipples() {
    document.addEventListener('pointerdown', (e) => {
      const hit = e.target.closest && e.target.closest(RIPPLE);
      if (!hit || hit.disabled) return;
      const host = hit.matches('.type') ? hit.querySelector('span') : hit;
      if (!host) return;
      const r = host.getBoundingClientRect();
      const size = Math.max(r.width, r.height) * 2.4;
      const dot = document.createElement('span');
      dot.className = 'ripple';
      dot.style.width = dot.style.height = `${size}px`;
      dot.style.left = `${e.clientX - r.left - size / 2}px`;
      dot.style.top = `${e.clientY - r.top - size / 2}px`;
      host.classList.add('has-ripple');
      host.appendChild(dot);
      dot.addEventListener('animationend', () => dot.remove(), { once: true });
    });

    document.addEventListener('click', (e) => {
      const b = e.target.closest && e.target.closest('.btn--file');
      if (!b || b.disabled) return;
      b.classList.remove('is-fired');
      void b.offsetWidth;
      b.classList.add('is-fired');
      setTimeout(() => b.classList.remove('is-fired'), 900);
    });
  }

  // ---------------------------------------------------------------------------
  // Pointer: smoothed glow, cursor ring, magnetic buttons, card tilt
  // ---------------------------------------------------------------------------
  const pointer = { x: innerWidth / 2, y: innerHeight / 2, gx: innerWidth / 2, gy: innerHeight / 2, rx: innerWidth / 2, ry: innerHeight / 2, active: false };
  let ring = null;

  function initPointer() {
    if (!finePointer) return;
    ring = document.createElement('div');
    ring.className = 'cursor-ring';
    ring.setAttribute('aria-hidden', 'true');
    document.body.appendChild(ring);

    window.addEventListener('pointermove', (e) => {
      pointer.x = e.clientX; pointer.y = e.clientY;
      if (!pointer.active) {
        pointer.active = true;
        pointer.gx = pointer.rx = e.clientX; pointer.gy = pointer.ry = e.clientY;
        document.body.classList.add('has-pointer');
      }
      const hot = e.target.closest && e.target.closest('a, button, label, select, summary, .card, [data-magnetic], input[type="range"], input[type="color"]');
      ring.classList.toggle('is-hot', !!hot);
    }, { passive: true });
    document.addEventListener('pointerleave', () => { pointer.active = false; document.body.classList.remove('has-pointer'); });
    window.addEventListener('pointerdown', () => ring.classList.add('is-down'));
    window.addEventListener('pointerup', () => ring.classList.remove('is-down'));

    // Magnetic elements drift toward the pointer with cached rects.
    $$('[data-magnetic]').forEach((el) => {
      const pull = parseFloat(el.getAttribute('data-magnetic')) || 0.3;
      let rect = null;
      el.addEventListener('pointerenter', () => { rect = el.getBoundingClientRect(); }, { passive: true });
      el.addEventListener('pointermove', (e) => {
        if (!rect) rect = el.getBoundingClientRect();
        const dx = e.clientX - (rect.left + rect.width * 0.5);
        const dy = e.clientY - (rect.top + rect.height * 0.5);
        el.style.transform = `translate3d(${(dx * pull).toFixed(1)}px, ${(dy * pull).toFixed(1)}px, 0)`;
      }, { passive: true });
      el.addEventListener('pointerleave', () => { rect = null; el.style.transform = ''; }, { passive: true });
    });

    // Cards tilt and carry a spotlight with cached geometry (zero layout thrashing).
    $$('.card').forEach((card) => {
      let rect = null;
      card.addEventListener('pointerenter', () => { rect = card.getBoundingClientRect(); }, { passive: true });
      card.addEventListener('pointermove', (e) => {
        if (!rect) rect = card.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width;
        const py = (e.clientY - rect.top) / rect.height;
        card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
        card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
        card.style.transform = `perspective(900px) translate3d(0, -8px, 0) rotateX(${((0.5 - py) * 6).toFixed(2)}deg) rotateY(${((px - 0.5) * 8).toFixed(2)}deg)`;
      }, { passive: true });
      card.addEventListener('pointerleave', () => { rect = null; card.style.transform = ''; }, { passive: true });
    });

    // Hero plate tilt toward the pointer.
    const hero = $('.hero');
    if (hero) {
      hero.addEventListener('pointermove', (e) => {
        heroTilt.x = (e.clientX / innerWidth - 0.5);
        heroTilt.y = (e.clientY / innerHeight - 0.5);
      }, { passive: true });
      hero.addEventListener('pointerleave', () => { heroTilt.x = 0; heroTilt.y = 0; }, { passive: true });
    }
  }

  // ---------------------------------------------------------------------------
  // Scroll-linked effects, one rAF loop (pure GPU transforms, zero getBoundingClientRect)
  // ---------------------------------------------------------------------------
  const heroTilt = { x: 0, y: 0, cx: 0, cy: 0 };
  let lastY = -1;
  let velocity = 0;
  let prevY = window.scrollY;
  let marqueeAnim = null;
  let lastPlaybackRate = 1;

  let fillWords = [];
  let fillHost = null;
  let fillHostTop = 0;
  let fillHostHeight = 0;
  let lastLit = -1;

  let numberHeads = [];
  let numberHeadOffsets = [];
  let cachedScrollHeight = 0;

  let progressBar = null;
  let heroCopy = null;
  let tiltEl = null;
  let glowEl = null;

  function measureLayout() {
    const scrollY = window.scrollY;
    cachedScrollHeight = document.documentElement.scrollHeight;
    if (fillHost) {
      const r = fillHost.getBoundingClientRect();
      fillHostTop = r.top + scrollY;
      fillHostHeight = r.height;
    }
    numberHeadOffsets = numberHeads.map((h) => ({
      el: h,
      top: h.getBoundingClientRect().top + scrollY
    }));
  }

  function initScrollFx() {
    fillHost = $('[data-fill]');
    if (fillHost) {
      splitWords(fillHost);
      fillWords = $$('.w', fillHost);
    }
    numberHeads = $$('[data-num]');
    progressBar = $('.scroll-progress');
    heroCopy = $('.hero__copy');
    tiltEl = $('.stage__tilt');
    glowEl = $('.cursor-glow');

    measureLayout();
    window.addEventListener('resize', measureLayout, { passive: true });
  }

  function frame(now) {
    if (lenis) lenis.raf(now);
    const y = window.scrollY;
    const vh = window.innerHeight;

    // Velocity smoothly drives marquee without frame stutter
    const dy = y - prevY;
    velocity += (dy - velocity) * 0.18;
    prevY = y;

    if (!marqueeAnim) {
      const track = $('.marquee__track');
      marqueeAnim = track && track.getAnimations ? track.getAnimations()[0] : null;
    }
    if (marqueeAnim) {
      const targetRate = clamp(1 + velocity * 0.2, -5, 6);
      if (Math.abs(targetRate - lastPlaybackRate) > 0.08) {
        marqueeAnim.playbackRate = targetRate;
        lastPlaybackRate = targetRate;
      }
    }

    if (y !== lastY) {
      lastY = y;
      const max = (cachedScrollHeight || document.documentElement.scrollHeight) - vh;
      if (progressBar && max > 0) {
        const ratio = clamp(y / max, 0, 1);
        progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
      }

      if (heroCopy && y < vh * 1.4) {
        heroCopy.style.transform = `translate3d(0, ${(y * 0.15).toFixed(1)}px, 0)`;
        heroCopy.style.opacity = Math.max(0, 1 - y / 1100).toFixed(3);
      }

      for (let i = 0; i < numberHeadOffsets.length; i++) {
        const item = numberHeadOffsets[i];
        const rTop = item.top - y;
        if (rTop < -250 || rTop > vh + 250) continue;
        item.el.style.setProperty('--p', `${((rTop - vh * 0.5) * -0.12).toFixed(1)}px`);
      }

      if (fillHost && fillWords.length) {
        const rTop = fillHostTop - y;
        const p = clamp((vh * 0.82 - rTop) / (fillHostHeight + vh * 0.25), 0, 1);
        const lit = Math.round(p * fillWords.length);
        if (lit !== lastLit) {
          lastLit = lit;
          for (let i = 0; i < fillWords.length; i++) {
            fillWords[i].classList.toggle('is-lit', i < lit);
          }
        }
      }
    }

    // Smoothed pointer followers (GPU translate3d without querySelector)
    if (pointer.active) {
      const dxG = pointer.x - pointer.gx;
      const dyG = pointer.y - pointer.gy;
      pointer.gx += dxG * 0.14;
      pointer.gy += dyG * 0.14;

      const dxR = pointer.x - pointer.rx;
      const dyR = pointer.y - pointer.ry;
      pointer.rx += dxR * 0.32;
      pointer.ry += dyR * 0.32;

      if (Math.abs(dxG) > 0.05 || Math.abs(dyG) > 0.05) {
        if (glowEl) glowEl.style.transform = `translate3d(${pointer.gx.toFixed(1)}px, ${pointer.gy.toFixed(1)}px, 0) translate3d(-50%, -50%, 0)`;
      }
      if (Math.abs(dxR) > 0.05 || Math.abs(dyR) > 0.05) {
        if (ring) ring.style.transform = `translate3d(${pointer.rx.toFixed(1)}px, ${pointer.ry.toFixed(1)}px, 0) translate3d(-50%, -50%, 0)`;
      }
    }

    // Hero plate: parallax + tilt (GPU translate3d)
    heroTilt.cx += (heroTilt.x - heroTilt.cx) * 0.08;
    heroTilt.cy += (heroTilt.y - heroTilt.cy) * 0.08;
    if (tiltEl && y < vh * 1.4) {
      tiltEl.style.transform = `translate3d(0, ${(-y * 0.12).toFixed(1)}px, 0) rotateX(${(-heroTilt.cy * 10).toFixed(2)}deg) rotateY(${(heroTilt.cx * 14).toFixed(2)}deg)`;
    }

    requestAnimationFrame(frame);
  }

  let rafLoopRunning = false;
  function startRaf() {
    if (!rafLoopRunning) {
      rafLoopRunning = true;
      requestAnimationFrame(frame);
    }
  }
  if (!reduce) startRaf();

  // ---------------------------------------------------------------------------
  // Hero plate: a live QR that re-encodes itself
  // ---------------------------------------------------------------------------
  const HERO_PAYLOADS = [
    ['https://kraftstudios.site', 'URL'],
    ['WIFI:T:WPA;S:Kraft Studio;P:make-it-yours;;', 'WI-FI'],
    ['mailto:hello@kraftstudios.site', 'EMAIL'],
    ['tel:+15550102048', 'PHONE'],
    ['geo:51.5072,-0.1276', 'LOCATION']
  ];

  function initHero() {
    const host = $('#heroPlate');
    if (!host || typeof window.qrcode !== 'function') { API.heroReady = false; return; }
    const VERSION = 5, N = 37, M = 2, T = N + M * 2;
    const matrixOf = (text) => {
      const q = window.qrcode(VERSION, 'H');
      q.addData(text, 'Byte');
      q.make();
      const m = [];
      for (let r = 0; r < N; r++) { m.push([]); for (let c = 0; c < N; c++) m[r].push(q.isDark(r, c)); }
      return m;
    };
    const isFinderZone = (r, c) => (r < 8 && c < 8) || (r < 8 && c >= N - 8) || (r >= N - 8 && c < 8);

    let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${T} ${T}" class="hero-qr">`;
    [[0, 0], [0, N - 7], [N - 7, 0]].forEach(([r, c], k) => {
      const x = c + M, y = r + M;
      svg += `<g class="hf" style="--k:${k}"><rect x="${x + 0.5}" y="${y + 0.5}" width="6" height="6" rx="1.7" fill="none" stroke-width="1"/><rect class="hf__eye" x="${x + 2}" y="${y + 2}" width="3" height="3" rx="0.9"/></g>`;
    });
    const cells = [];
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        if (isFinderZone(r, c)) continue;
        svg += `<rect class="hc" x="${c + M + 0.05}" y="${r + M + 0.05}" width="0.9" height="0.9" rx="0.3"/>`;
        cells.push([r, c]);
      }
    }
    svg += `</svg>`;
    host.innerHTML = svg + '<span class="plate__scan" aria-hidden="true"></span>';
    const rects = $$('.hc', host);
    const caption = $('#heroCaption');
    const plate = host;

    let idx = 0;
    let state = cells.map(() => false);

    function show(i, originR, originC, first) {
      const m = matrixOf(HERO_PAYLOADS[i][0]);
      rects.forEach((el, k) => {
        const [r, c] = cells[k];
        const on = m[r][c];
        if (on === state[k]) return;
        const dist = Math.hypot(r - originR, c - originC);
        const t = (first ? 380 : 0) + dist * (first ? 22 : 16) + Math.random() * 90;
        el.style.setProperty('--t', `${t.toFixed(0)}ms`);
        el.classList.toggle('on', on);
        if (on) {
          el.classList.add('hot');
          setTimeout(() => el.classList.remove('hot'), t + 260);
        }
        state[k] = on;
      });
      if (caption) caption.textContent = `QR · LEVEL H · ${HERO_PAYLOADS[i][1]}`;
      plate.classList.remove('is-scan');
      void plate.offsetWidth;
      plate.classList.add('is-scan');
    }

    // First build radiates from the centre once the plate has risen in.
    requestAnimationFrame(() => {
      plate.classList.add('is-live');
      show(0, N / 2, N / 2, true);
    });

    let visible = true;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(plate);
    }
    setInterval(() => {
      if (!visible || document.hidden) return;
      idx = (idx + 1) % HERO_PAYLOADS.length;
      const corners = [[0, 0], [0, N], [N, N], [N, 0]];
      const [or, oc] = corners[idx % 4];
      show(idx, or, oc, false);
    }, 4200);
  }

  // ---------------------------------------------------------------------------
  // Generation animations for the live preview
  // ---------------------------------------------------------------------------
  let lastQr = null;
  let pendingBuild = false;
  let buildRaf = 0;
  let lastBarcode = { key: '', at: 0 };

  function inView(el) {
    const r = el.getBoundingClientRect();
    return r.bottom > 0 && r.top < window.innerHeight;
  }

  function overlayFor(frameEl, svg) {
    const fr = frameEl.getBoundingClientRect();
    const sr = svg.getBoundingClientRect();
    const cv = document.createElement('canvas');
    cv.className = 'gen-fx';
    cv.setAttribute('aria-hidden', 'true');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(sr.width * dpr);
    cv.height = Math.round(sr.height * dpr);
    Object.assign(cv.style, {
      left: `${sr.left - fr.left - frameEl.clientLeft}px`,
      top: `${sr.top - fr.top - frameEl.clientTop}px`,
      width: `${sr.width}px`,
      height: `${sr.height}px`
    });
    frameEl.appendChild(cv);
    return cv;
  }

  function pulseStage(frameEl, cls, ms) {
    const stage = frameEl.parentElement;
    [frameEl, stage].forEach((el) => {
      if (!el) return;
      el.classList.remove(cls);
      void el.offsetWidth;
      el.classList.add(cls);
    });
    clearTimeout(frameEl['_t' + cls]);
    frameEl['_t' + cls] = setTimeout(() => {
      frameEl.classList.remove(cls);
      if (stage) stage.classList.remove(cls);
    }, ms);
  }

  function playQr(frameEl, info, mode, prevMatrix) {
    const svg = frameEl.querySelector('svg');
    if (!svg) return;
    cancelAnimationFrame(buildRaf);
    $$('.gen-fx', frameEl).forEach((c) => c.remove());

    // info.view gives the code's place inside the artwork (frames move it):
    // module (r, c) sits at (ox + c, oy + r) in a w × h viewBox.
    const { count, matrix } = info;
    const view = info.view || { w: count + info.margin * 2, h: count + info.margin * 2, ox: info.margin, oy: info.margin };
    const cv = overlayFor(frameEl, svg);
    const ctx = cv.getContext('2d');
    const cell = cv.width / view.w;
    const ex = (i) => Math.round((i + view.ox) * cell);
    const ey = (i) => Math.round((i + view.oy) * cell);
    const bg = getComputedStyle(frameEl).backgroundColor || '#fff';
    const RED = '226, 59, 47';

    // Per-cell start times. A build sweeps top-to-bottom behind a scan line;
    // an edit only flashes the modules that changed.
    const SWEEP = 620, CELL = 320;
    const delays = new Float32Array(count * count);
    const changed = new Uint8Array(count * count);
    let anyChange = false;
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        const k = r * count + c;
        delays[k] = (r / count) * SWEEP + Math.random() * 140;
        if (mode === 'diff' && prevMatrix[r][c] !== matrix[r][c]) { changed[k] = 1; anyChange = true; }
      }
    }
    if (mode === 'diff' && !anyChange) { cv.remove(); return; }

    if (mode === 'build') pulseStage(frameEl, 'is-building', 1300);
    else pulseStage(frameEl, 'is-editing', 500);

    const t0 = performance.now();
    const DUR = mode === 'build' ? SWEEP + 140 + CELL + 60 : 520;

    const draw = (now) => {
      const el = now - t0;
      ctx.clearRect(0, 0, cv.width, cv.height);

      if (mode === 'build') {
        for (let r = 0; r < count; r++) {
          for (let c = 0; c < count; c++) {
            const k = r * count + c;
            const t = (el - delays[k]) / CELL;
            if (t >= 1) continue;
            const x = ex(c), y = ey(r), w = ex(c + 1) - x, h = ey(r + 1) - y;
            if (t < 0) { ctx.fillStyle = bg; ctx.fillRect(x, y, w, h); continue; }
            if (!matrix[r][c]) continue;
            if (t < 0.55) {
              const s = easeOutBack(t / 0.55);
              ctx.fillStyle = bg; ctx.fillRect(x, y, w, h);
              ctx.fillStyle = `rgba(${RED}, 1)`;
              const sw = w * s, sh = h * s;
              ctx.fillRect(x + (w - sw) / 2, y + (h - sh) / 2, sw, sh);
            } else {
              ctx.fillStyle = `rgba(${RED}, ${(1 - (t - 0.55) / 0.45).toFixed(3)})`;
              ctx.fillRect(x, y, w, h);
            }
          }
        }
        // Scan line with a soft trailing glow.
        const sy = ey(0) + clamp(el / SWEEP, 0, 1.08) * (ey(count) - ey(0));
        if (el < SWEEP + 180) {
          const g = ctx.createLinearGradient(0, sy - cell * 5, 0, sy);
          g.addColorStop(0, `rgba(${RED}, 0)`);
          g.addColorStop(1, `rgba(${RED}, 0.22)`);
          ctx.fillStyle = g;
          ctx.fillRect(ex(0), sy - cell * 5, ex(count) - ex(0), cell * 5);
          ctx.fillStyle = `rgba(${RED}, 0.95)`;
          ctx.fillRect(ex(0), sy - 1, ex(count) - ex(0), Math.max(2, cell * 0.22));
        }
      } else {
        const t = clamp(el / DUR, 0, 1);
        const a = 1 - easeOut(t);
        for (let k = 0; k < changed.length; k++) {
          if (!changed[k]) continue;
          const r = (k / count) | 0, c = k % count;
          const x = ex(c), y = ey(r), w = ex(c + 1) - x, h = ey(r + 1) - y;
          ctx.fillStyle = `rgba(${RED}, ${(a * (matrix[r][c] ? 0.95 : 0.35)).toFixed(3)})`;
          const g = (1 - t) * w * 0.18;
          ctx.fillRect(x - g, y - g, w + g * 2, h + g * 2);
        }
      }

      if (el < DUR) buildRaf = requestAnimationFrame(draw);
      else cv.remove();
    };
    buildRaf = requestAnimationFrame(draw);
  }

  API.qrBuilt = function (frameEl, info) {
    const prev = lastQr;
    lastQr = { ...info, frameEl };
    if (reduce) return;
    const stage = frameEl.parentElement || frameEl;
    if (!inView(stage)) { pendingBuild = true; return; }
    const sameShape = prev && prev.count === info.count && prev.key === info.key;
    playQr(frameEl, info, sameShape ? 'diff' : 'build', sameShape ? prev.matrix : null);
  };

  API.barcodeBuilt = function (frameEl, info) {
    lastQr = null; // next QR render is a full build
    if (reduce) return;
    const stage = frameEl.parentElement || frameEl;
    if (!inView(stage)) { pendingBuild = true; lastBarcode = { key: info.key, at: 0 }; return; }
    const now = performance.now();
    const fmt = info.key.split('|')[0];
    const typing = lastBarcode.key.split('|')[0] === fmt && now - lastBarcode.at < 1400;
    lastBarcode = { key: info.key, at: now };
    pulseStage(frameEl, typing ? 'is-editing' : 'is-bc-building', typing ? 500 : 1100);
  };

  function watchPreview() {
    const stage = $('#previewStage');
    if (!stage || !('IntersectionObserver' in window)) return;
    new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting || !pendingBuild) return;
        pendingBuild = false;
        const frameEl = $('#previewFrame');
        // Wait for the panel's own reveal to settle before measuring.
        setTimeout(() => {
          if (lastQr && frameEl.querySelector('svg')) playQr(frameEl, lastQr, 'build', null);
          else if (frameEl.querySelector('svg')) pulseStage(frameEl, 'is-bc-building', 1100);
        }, 380);
      });
    }, { threshold: 0.35 }).observe(stage);
  }

  // ---------------------------------------------------------------------------
  // Boot
  // ---------------------------------------------------------------------------
  function boot() {
    if (reduce) return;
    initReveals();
    initRipples();
    initPointer();
    initScrollFx();
    initHero();
    watchPreview();
    startRaf();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
