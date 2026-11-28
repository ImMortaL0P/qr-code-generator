/* ============================================================
   Codes — Kraft Studios · immersive layer
   Intro curtain, theme ink-spill, section scan lines, decoding
   labels, scroll-speed skew, pixel trail and bursts, stretching
   footer wordmark and a section rail.

   Everything here is decoration: it never touches the generator,
   and with reduced motion only the (static) section rail remains.
   ============================================================ */
(function () {
  'use strict';

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(pointer: fine)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const scrollToEl = (el) => {
    if (window.KraftMotion && window.KraftMotion.scrollTo) window.KraftMotion.scrollTo(el);
    else el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  };
  const API = (window.KraftImmersive = {});

  // ---------------------------------------------------------------------------
  // Theme ink-spill: the new theme grows out of the toggle as a circle.
  // ---------------------------------------------------------------------------
  API.themeWipe = function (origin, apply) {
    if (reduce || typeof document.startViewTransition !== 'function' || !origin) { apply(); return; }
    const r = origin.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.documentElement.classList.add('is-theme-wipe');
    let t;
    try { t = document.startViewTransition(apply); } catch (e) { apply(); document.documentElement.classList.remove('is-theme-wipe'); return; }
    t.ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 720, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::view-transition-new(root)' }
      );
    }).catch(() => {});
    t.finished.finally(() => document.documentElement.classList.remove('is-theme-wipe'));
  };

  // ---------------------------------------------------------------------------
  // Intro curtain: three finder squares lock in, then the sheet lifts.
  // Once per tab session, never blocks input.
  // ---------------------------------------------------------------------------
  function initIntro() {
    let seen = false;
    try { seen = sessionStorage.getItem('kraft_intro') === '1'; sessionStorage.setItem('kraft_intro', '1'); } catch (e) { /* private mode */ }
    if (seen || location.hash) return;
    const el = document.createElement('div');
    el.className = 'intro';
    el.setAttribute('aria-hidden', 'true');
    const finder = '<svg viewBox="0 0 7 7"><path fill-rule="evenodd" d="M0 0h7v7H0zM1 1v5h5V1z"/><rect x="2" y="2" width="3" height="3"/></svg>';
    el.innerHTML = `<div class="intro__mark"><i>${finder}</i><i>${finder}</i><i>${finder}</i><b class="intro__dot"></b></div><p class="intro__word">Codes<span>Kraft Studios</span></p>`;
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add('is-on'));
    setTimeout(() => el.classList.add('is-out'), 900);
    setTimeout(() => el.remove(), 1700);
  }

  // ---------------------------------------------------------------------------
  // Scramble-decode: mono labels resolve out of block glyphs on entry.
  // ---------------------------------------------------------------------------
  const GLYPHS = '▚▞▙▟█▓▒░01#/';
  function scramble(el) {
    const nodes = [];
    const walk = (n) => n.childNodes.forEach((c) => {
      if (c.nodeType === 3 && c.textContent.trim()) nodes.push({ n: c, final: c.textContent });
      else if (c.nodeType === 1 && !c.matches('svg, img')) walk(c);
    });
    walk(el);
    if (!nodes.length) return;
    if (!el.hasAttribute('aria-label') && !el.closest('[aria-hidden="true"]')) el.setAttribute('aria-label', el.textContent.trim());
    const start = performance.now();
    const dur = 650;
    const step = (now) => {
      const t = clamp((now - start) / dur, 0, 1);
      nodes.forEach(({ n, final }) => {
        const keep = Math.floor(final.length * t);
        let s = final.slice(0, keep);
        for (let i = keep; i < final.length; i++) s += final[i] === ' ' ? ' ' : GLYPHS[(Math.random() * GLYPHS.length) | 0];
        n.textContent = s;
      });
      if (t < 1) requestAnimationFrame(step);
      else nodes.forEach(({ n, final }) => { n.textContent = final; });
    };
    requestAnimationFrame(step);
  }

  // ---------------------------------------------------------------------------
  // Scan line: section titles get read like a code when they enter.
  // ---------------------------------------------------------------------------
  function scanSweep(el) {
    const line = document.createElement('span');
    line.className = 'scanline';
    line.setAttribute('aria-hidden', 'true');
    line.style.setProperty('--scan-h', el.offsetHeight + 'px');
    el.appendChild(line);
    el.classList.add('is-scanned');
    line.addEventListener('animationend', () => line.remove(), { once: true });
    setTimeout(() => line.remove(), 2000);
  }

  function initEntryTriggers() {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        const el = en.target;
        if (el.matches('.section-head, .custom__head')) setTimeout(() => scanSweep(el), 250);
        else setTimeout(() => scramble(el), 120);
      });
    }, { threshold: 0.55 });
    $$('.section-head, .custom__head').forEach((el) => io.observe(el));
    $$('.eyebrow, .tool__n, .exports__label, .design__label').forEach((el) => io.observe(el));
  }

  // ---------------------------------------------------------------------------
  // Scroll-speed skew on big type + stretching footer wordmark.
  // ---------------------------------------------------------------------------
  function initScrollType() {
    const skewers = $$('.display--sm, .custom__title');
    const mega = $('.footer__mega');
    const footer = $('.footer');
    let lastY = window.scrollY;
    let v = 0;
    let lastSkew = 0;
    let lastMega = '';
    const visible = new Set();
    const io = new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? visible.add(e.target) : visible.delete(e.target))));
    skewers.forEach((el) => io.observe(el));

    const tick = () => {
      const y = window.scrollY;
      v += (y - lastY - v) * 0.16;
      lastY = y;
      const skew = Math.abs(v) < 0.05 ? 0 : clamp(v * -0.09, -5, 5);
      if (Math.abs(skew - lastSkew) > 0.02) {
        lastSkew = skew;
        visible.forEach((el) => { el.style.transform = skew ? `skewY(${skew.toFixed(2)}deg)` : ''; });
      }
      if (mega && footer) {
        const r = footer.getBoundingClientRect();
        const p = clamp((innerHeight - r.top) / Math.max(1, r.height), 0, 1);
        const s = (0.5 + 0.5 * (1 - Math.pow(1 - p, 3))).toFixed(3);
        if (s !== lastMega) { lastMega = s; mega.style.transform = `scaleY(${s})`; }
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  // ---------------------------------------------------------------------------
  // Pixel trail + click bursts: little modules shed from the pointer.
  // ---------------------------------------------------------------------------
  function initPixels() {
    const layer = document.createElement('div');
    layer.className = 'px-layer';
    layer.setAttribute('aria-hidden', 'true');
    document.body.appendChild(layer);
    const pool = [];
    for (let i = 0; i < 48; i++) { const s = document.createElement('i'); layer.appendChild(s); pool.push(s); }
    let k = 0;
    const GRID = 14;
    const spawn = (x, y, dx, dy, size, life, red) => {
      const s = pool[k++ % pool.length];
      s.getAnimations().forEach((a) => a.cancel());
      s.className = red ? 'is-red' : '';
      s.style.width = s.style.height = size + 'px';
      s.style.left = x + 'px';
      s.style.top = y + 'px';
      s.animate(
        [{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0) rotate(${(Math.random() * 180 - 90) | 0}deg)`, opacity: 0 }],
        { duration: life, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'forwards' }
      );
    };

    if (fine) {
      const zones = '.hero, .marquee, .statement, .formats, .footer';
      let lx = -99, ly = -99;
      window.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return;
        if (!e.target.closest || !e.target.closest(zones) || e.target.closest('a, button, input, .hero__stage')) return;
        const gx = Math.round(e.clientX / GRID) * GRID;
        const gy = Math.round(e.clientY / GRID) * GRID;
        if (Math.hypot(gx - lx, gy - ly) < GRID * 2) return;
        lx = gx; ly = gy;
        spawn(gx, gy, (Math.random() - 0.5) * 30, 18 + Math.random() * 24, GRID - 3, 700, Math.random() < 0.22);
      }, { passive: true });
    }

    document.addEventListener('pointerdown', (e) => {
      if (!e.target.closest || e.target.closest('input, textarea, select, .preview__stage, .tool__demo')) return;
      const n = 12;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
        const d = 40 + Math.random() * 46;
        spawn(e.clientX, e.clientY, Math.cos(a) * d, Math.sin(a) * d, 5 + Math.random() * 6, 620 + Math.random() * 240, i % 3 === 0);
      }
    }, { passive: true });
  }

  // ---------------------------------------------------------------------------
  // Section rail: where you are, where you can jump.
  // ---------------------------------------------------------------------------
  function initRail() {
    const defs = [['.hero', 'Top'], ['#studio', 'Studio'], ['#custom', 'Custom'], ['#types', 'Types'], ['#how', 'Process'], ['#formats', 'Formats'], ['#suite', 'Tools']];
    const items = defs.map(([sel, label]) => ({ el: $(sel), label })).filter((d) => d.el);
    if (items.length < 3) return;
    const rail = document.createElement('nav');
    rail.className = 'rail';
    rail.setAttribute('aria-label', 'Sections');
    rail.innerHTML = items.map((d, i) => `<button type="button" data-i="${i}"><span>${d.label}</span></button>`).join('');
    document.body.appendChild(rail);
    const btns = $$('button', rail);
    btns.forEach((b, i) => b.addEventListener('click', () => scrollToEl(items[i].el)));
    const setActive = (i) => btns.forEach((b, j) => {
      b.classList.toggle('is-active', i === j);
      if (i === j) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
    setActive(0);
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) setActive(items.findIndex((d) => d.el === e.target)); });
    }, { rootMargin: '-45% 0px -50% 0px' });
    items.forEach((d) => io.observe(d.el));
    // The rail hides over the full-bleed hero and fades in once you scroll.
    const hero = items[0].el;
    new IntersectionObserver(([e]) => rail.classList.toggle('is-shown', !e.isIntersecting), { threshold: 0.35 }).observe(hero);
  }

  function boot() {
    initRail();
    if (reduce) return;
    initIntro();
    initEntryTriggers();
    initScrollType();
    initPixels();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
