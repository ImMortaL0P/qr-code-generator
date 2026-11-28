/* =============================================================================
   Kraft Studios — QR design engine
   Turns a QR module matrix plus a style object into one SVG string. The
   preview, the SVG export and the PNG/JPG/PDF rasters all come from this same
   SVG, so what you see is exactly what you download.

   Coordinates are measured in modules: module (r, c) of the code occupies
   [ox + c, ox + c + 1] × [oy + r, oy + r + 1] in the viewBox.

   Style options
     body      square | rounded | liquid | dots | micro | classy | diamond | vbars | hbars
     eyeFrame  square | rounded | circle | leaf
     eyeBall   square | rounded | circle | diamond | leaf
     fill      solid | linear | radial      (fg → fg2, angle in degrees)
     eyeColor  colour for finder eyes and alignment marks, or null to match fill
     logo      { kind: 'image', src, size } | { kind: 'text', text, size } | null
               size is the fraction of the code width (0.12–0.3)
     frame     { style: card | bubble | brackets | circle, label, color, labelColor } | null
     halftone  image data URL drawn under a halftone code, or null
   ========================================================================== */
(function () {
  'use strict';

  // Alignment pattern centres per version (ISO/IEC 18004, Annex E).
  const ALIGN = [
    [], [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46],
    [6, 28, 50], [6, 30, 54], [6, 32, 58], [6, 34, 62], [6, 26, 46, 66], [6, 26, 48, 70],
    [6, 26, 50, 74], [6, 30, 54, 78], [6, 30, 56, 82], [6, 30, 58, 86], [6, 34, 62, 90],
    [6, 28, 50, 72, 94], [6, 26, 50, 74, 98], [6, 30, 54, 78, 102], [6, 28, 54, 80, 106],
    [6, 32, 58, 84, 110], [6, 30, 58, 86, 114], [6, 34, 62, 90, 118], [6, 26, 50, 74, 98, 122],
    [6, 30, 54, 78, 102, 126], [6, 26, 52, 78, 104, 130], [6, 30, 56, 82, 108, 134],
    [6, 34, 60, 86, 112, 138], [6, 30, 58, 86, 114, 142], [6, 34, 62, 90, 118, 146],
    [6, 30, 54, 78, 102, 126, 150], [6, 24, 50, 76, 102, 128, 154], [6, 28, 54, 80, 106, 132, 158],
    [6, 32, 58, 84, 110, 136, 162], [6, 26, 54, 82, 110, 138, 166], [6, 30, 58, 86, 114, 142, 170]
  ];

  const LABEL_FONT = "'Arial Black','Helvetica Neue',Helvetica,Arial,sans-serif";
  let uid = 0;

  const f = (n) => +n.toFixed(3);
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  // ---- path primitives (all clockwise, so overlaps merge under nonzero) ----
  function rrect(x, y, w, h, rad) {
    const [tl, tr, br, bl] = Array.isArray(rad) ? rad : [rad, rad, rad, rad];
    const a = (r, ex, ey) => (r ? `A${f(r)} ${f(r)} 0 0 1 ${f(ex)} ${f(ey)}` : '');
    return `M${f(x + tl)} ${f(y)}H${f(x + w - tr)}${a(tr, x + w, y + tr)}` +
      `V${f(y + h - br)}${a(br, x + w - br, y + h)}H${f(x + bl)}${a(bl, x, y + h - bl)}` +
      `V${f(y + tl)}${a(tl, x + tl, y)}z`;
  }
  const circle = (cx, cy, r) =>
    `M${f(cx - r)} ${f(cy)}a${f(r)} ${f(r)} 0 1 1 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 1 ${f(-2 * r)} 0z`;
  const diamond = (cx, cy, r) =>
    `M${f(cx)} ${f(cy - r)}L${f(cx + r)} ${f(cy)}L${f(cx)} ${f(cy + r)}L${f(cx - r)} ${f(cy)}z`;

  // Concave fillet tucked into a light cell's corner between two dark
  // neighbours: the "liquid" look, where runs melt into each other.
  function fillet(x, y, corner, r) {
    switch (corner) {
      case 0: return `M${x} ${y}H${f(x + r)}A${r} ${r} 0 0 0 ${x} ${f(y + r)}z`;
      case 1: return `M${x + 1} ${y}V${f(y + r)}A${r} ${r} 0 0 0 ${f(x + 1 - r)} ${y}z`;
      case 2: return `M${x + 1} ${y + 1}H${f(x + 1 - r)}A${r} ${r} 0 0 0 ${x + 1} ${f(y + 1 - r)}z`;
      default: return `M${x} ${y + 1}V${f(y + 1 - r)}A${r} ${r} 0 0 0 ${f(x + r)} ${y + 1}z`;
    }
  }

  // ---- eyes ----------------------------------------------------------------
  // n = 7 for finder eyes, 5 for alignment marks. Ring thickness is one module.
  function eyeRing(x, y, n, style) {
    const i = n - 2;
    switch (style) {
      case 'rounded': return rrect(x, y, n, n, n * 0.3) + rrect(x + 1, y + 1, i, i, n * 0.17);
      case 'circle': return circle(x + n / 2, y + n / 2, n / 2) + circle(x + n / 2, y + n / 2, n / 2 - 1);
      case 'leaf': {
        const o = n * 0.42, k = n * 0.26;
        return rrect(x, y, n, n, [o, 0, o, 0]) + rrect(x + 1, y + 1, i, i, [k, 0, k, 0]);
      }
      default: return rrect(x, y, n, n, 0) + rrect(x + 1, y + 1, i, i, 0);
    }
  }
  function eyeBall(x, y, b, style) {
    switch (style) {
      case 'rounded': return rrect(x, y, b, b, b * 0.3);
      case 'circle': return circle(x + b / 2, y + b / 2, b / 2);
      case 'diamond': return diamond(x + b / 2, y + b / 2, b * 0.6);
      case 'leaf': return rrect(x, y, b, b, [b * 0.48, 0, b * 0.48, 0]);
      default: return rrect(x, y, b, b, 0);
    }
  }

  function alignmentCentres(count) {
    const v = (count - 17) / 4;
    const pos = ALIGN[v] || [];
    const out = [];
    pos.forEach((r) => pos.forEach((c) => {
      const nearFinder = (r < 9 && c < 9) || (r < 9 && c > count - 10) || (r > count - 10 && c < 9);
      if (!nearFinder) out.push([r, c]);
    }));
    return out;
  }

  // Deterministic pseudo-random for decorative filler modules.
  function hash(a, b) {
    let h = (a * 374761393 + b * 668265263) ^ 0x5bd1e995;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  // ---------------------------------------------------------------------------
  function build(o) {
    const id = `kq${++uid}`;
    const count = o.count;
    const matrix = o.matrix;
    const frame = o.frame && o.frame.style && o.frame.style !== 'none' ? o.frame : null;
    const margin = Math.max(frame && frame.style === 'circle' ? 1 : 0, +o.margin || 0);
    const body = o.body || 'square';
    const bg = o.bg || '#ffffff';
    const fg = o.fg || '#111111';
    const Q = count + margin * 2;
    const u = Q / 30;

    // ---- layout: where the code square sits inside the full artwork
    let W = Q, H = Q, qx = 0, qy = 0;
    let labelH = 0, t = 0, R = null;
    if (frame) {
      if (frame.style === 'card') {
        t = u * 1.3; labelH = u * 6.4;
        W = Q + t * 2; H = Q + t * 2 + labelH; qx = t; qy = t;
      } else if (frame.style === 'bubble') {
        t = u * 0.7; labelH = u * 6.4;
        const gap = u * 2.4;
        W = Q + t * 2; H = labelH + gap + Q + t * 2; qx = t; qy = labelH + gap + t;
      } else if (frame.style === 'brackets') {
        t = u * 2.2; labelH = u * 6;
        W = Q + t * 2; H = Q + t * 2 + labelH; qx = t; qy = t;
      } else if (frame.style === 'circle') {
        const Rd = (Q / 2) * Math.SQRT2 + 0.4;
        const band = Math.max(3.4, u * 3.9);
        R = { Rd, Ri: Rd + 0.9, Ro: Rd + 0.9 + band };
        W = H = R.Ro * 2; qx = qy = R.Ro - Q / 2;
      }
    }
    const ox = qx + margin, oy = qy + margin;

    // ---- reserved regions: finder eyes, alignment marks, logo hole
    const reserved = new Uint8Array(count * count);
    const mark = (r0, c0, n) => {
      for (let r = r0; r < r0 + n; r++) for (let c = c0; c < c0 + n; c++) {
        if (r >= 0 && c >= 0 && r < count && c < count) reserved[r * count + c] = 1;
      }
    };
    const finders = [[0, 0], [0, count - 7], [count - 7, 0]];
    finders.forEach(([r, c]) => mark(r, c, 7));
    const aligns = alignmentCentres(count);
    aligns.forEach(([r, c]) => mark(r - 2, c - 2, 5));

    const logo = o.logo && ((o.logo.kind === 'image' && o.logo.src) || (o.logo.kind === 'text' && o.logo.text)) ? o.logo : null;
    let hole = null;
    if (logo) {
      const s = Math.min(0.3, Math.max(0.12, +o.logo.size || 0.22));
      const side = count * s;
      const lw = logo.kind === 'text' ? Math.min(count * 0.42, side * 1.9) : side;
      const lh = side * (logo.kind === 'text' ? 0.62 : 1);
      hole = { x: (count - lw) / 2, y: (count - lh) / 2, w: lw, h: lh };
    }
    const cleared = new Uint8Array(count * count);
    if (hole) {
      for (let r = 0; r < count; r++) for (let c = 0; c < count; c++) {
        const k = r * count + c;
        if (reserved[k] && !isAlignCell(r, c)) continue;
        if (c + 1 > hole.x - 0.35 && c < hole.x + hole.w + 0.35 && r + 1 > hole.y - 0.35 && r < hole.y + hole.h + 0.35) cleared[k] = 1;
      }
    }
    function isAlignCell(r, c) {
      return aligns.some(([ar, ac]) => Math.abs(ar - r) <= 2 && Math.abs(ac - c) <= 2);
    }
    const alignVisible = aligns.filter(([r, c]) => !cleared[r * count + c]);

    // Dark lookup over an extended grid: real code inside, decorative filler
    // modules outside the quiet zone when the circular badge frame is on.
    const inCode = (r, c) => r >= 0 && c >= 0 && r < count && c < count;
    const fillerDark = (r, c) => {
      if (!R) return false;
      if (r >= -margin && c >= -margin && r < count + margin && c < count + margin) return false;
      const cx = ox + c + 0.5 - R.Ro, cy = oy + r + 0.5 - R.Ro;
      if (Math.hypot(cx, cy) > R.Rd - 0.55) return false;
      return hash(r + 97, c + 131) < 0.48;
    };
    const dark = (r, c) => {
      if (inCode(r, c)) {
        const k = r * count + c;
        return !!matrix[r][c] && !reserved[k] && !cleared[k];
      }
      return fillerDark(r, c);
    };

    // ---- grid range we have to walk (bigger for the badge frame)
    let r0 = 0, r1 = count, c0 = 0, c1 = count;
    if (R) {
      const ext = Math.ceil(R.Rd - Q / 2) + margin + 1;
      r0 = c0 = -ext; r1 = c1 = count + ext;
    }

    // ---- body modules
    const halftone = o.halftone || null;
    let bodyD = '';
    let lightD = '';
    const round = body === 'dots' || body === 'micro' || body === 'diamond';

    if (halftone) {
      // Image QR: every data module becomes a small dot over the picture;
      // dark ones in the ink, light ones in the paper colour.
      const s = 0.44;
      for (let r = 0; r < count; r++) for (let c = 0; c < count; c++) {
        const k = r * count + c;
        if (reserved[k] || cleared[k]) continue;
        const x = ox + c + 0.5, y = oy + r + 0.5;
        const p = round ? circle(x, y, s / 2 + 0.02) : rrect(x - s / 2, y - s / 2, s, s, body === 'square' ? 0 : s * 0.25);
        if (matrix[r][c]) bodyD += p; else lightD += p;
      }
    } else if (body === 'vbars' || body === 'hbars') {
      const vert = body === 'vbars';
      for (let a = (vert ? c0 : r0); a < (vert ? c1 : r1); a++) {
        let run = null;
        const lo = vert ? r0 : c0, hi = vert ? r1 : c1;
        for (let b = lo; b <= hi; b++) {
          const on = b < hi && (vert ? dark(b, a) : dark(a, b));
          if (on && run === null) run = b;
          if (!on && run !== null) {
            const len = b - run;
            bodyD += vert
              ? rrect(ox + a + 0.1, oy + run + 0.05, 0.8, len - 0.1, 0.4)
              : rrect(ox + run + 0.05, oy + a + 0.1, len - 0.1, 0.8, 0.4);
            run = null;
          }
        }
      }
    } else {
      for (let r = r0; r < r1; r++) for (let c = c0; c < c1; c++) {
        const x = ox + c, y = oy + r;
        if (!dark(r, c)) {
          if (body === 'liquid' && (inCode(r, c) ? !reserved[r * count + c] && !cleared[r * count + c] : true)) {
            const up = dark(r - 1, c), dn = dark(r + 1, c), lf = dark(r, c - 1), rt = dark(r, c + 1);
            if (up && lf) bodyD += fillet(x, y, 0, 0.5);
            if (up && rt) bodyD += fillet(x, y, 1, 0.5);
            if (dn && rt) bodyD += fillet(x, y, 2, 0.5);
            if (dn && lf) bodyD += fillet(x, y, 3, 0.5);
          }
          continue;
        }
        switch (body) {
          case 'dots': bodyD += circle(x + 0.5, y + 0.5, 0.46); break;
          case 'micro': bodyD += circle(x + 0.5, y + 0.5, 0.36); break;
          case 'diamond': bodyD += diamond(x + 0.5, y + 0.5, 0.56); break;
          case 'rounded':
          case 'liquid':
          case 'classy': {
            const up = dark(r - 1, c), dn = dark(r + 1, c), lf = dark(r, c - 1), rt = dark(r, c + 1);
            const k = body === 'rounded' ? 0.4 : 0.5;
            const rad = body === 'classy'
              ? [!up && !lf ? k : 0, 0, !dn && !rt ? k : 0, 0]
              : [!up && !lf ? k : 0, !up && !rt ? k : 0, !dn && !rt ? k : 0, !dn && !lf ? k : 0];
            bodyD += rrect(x, y, rt ? 1.02 : 1, dn ? 1.02 : 1, rad);
            break;
          }
          default: bodyD += `M${f(x)} ${f(y)}h1v1h-1z`;
        }
      }
    }

    // ---- eyes and alignment marks
    let ringD = '', ballD = '';
    finders.forEach(([r, c]) => {
      ringD += eyeRing(ox + c, oy + r, 7, o.eyeFrame);
      ballD += eyeBall(ox + c + 2, oy + r + 2, 3, o.eyeBall);
    });
    alignVisible.forEach(([r, c]) => {
      ringD += eyeRing(ox + c - 2, oy + r - 2, 5, o.eyeFrame);
      ballD += eyeBall(ox + c, oy + r, 1, o.eyeBall);
    });

    // ---- paints
    let defs = '';
    let paint = fg;
    if (o.fill === 'linear' || o.fill === 'radial') {
      const fg2 = o.fg2 || fg;
      const cx = ox + count / 2, cy = oy + count / 2;
      if (o.fill === 'linear') {
        const a = ((+o.angle || 0) * Math.PI) / 180;
        const L = (count / 2) * (Math.abs(Math.cos(a)) + Math.abs(Math.sin(a)));
        const dx = Math.cos(a) * L, dy = Math.sin(a) * L;
        defs += `<linearGradient id="${id}g" gradientUnits="userSpaceOnUse" x1="${f(cx - dx)}" y1="${f(cy - dy)}" x2="${f(cx + dx)}" y2="${f(cy + dy)}"><stop offset="0" stop-color="${fg}"/><stop offset="1" stop-color="${fg2}"/></linearGradient>`;
      } else {
        defs += `<radialGradient id="${id}g" gradientUnits="userSpaceOnUse" cx="${f(cx)}" cy="${f(cy)}" r="${f(count * 0.72)}"><stop offset="0" stop-color="${fg}"/><stop offset="1" stop-color="${fg2}"/></radialGradient>`;
      }
      paint = `url(#${id}g)`;
    }
    const eyePaint = o.eyeColor || paint;

    // ---- assemble
    const size = o.size || 512;
    const out = [];
    out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f(W)} ${f(H)}" width="${size}" height="${Math.round(size * H / W)}">`);
    if (defs || halftone || R) out.push(`<defs>${defs}${R ? `<path id="${id}arc" d="M${f(R.Ro - (R.Ri + R.Ro) / 2)} ${f(R.Ro)}A${f((R.Ri + R.Ro) / 2)} ${f((R.Ri + R.Ro) / 2)} 0 0 0 ${f(R.Ro + (R.Ri + R.Ro) / 2)} ${f(R.Ro)}"/>` : ''}</defs>`);

    const label = frame ? esc(String(frame.label || '').toUpperCase().slice(0, 22)) : '';
    const fcol = frame ? frame.color || '#161616' : '';
    const lcol = frame ? frame.labelColor || '#ffffff' : '';

    if (!frame) {
      out.push(`<rect width="${f(W)}" height="${f(H)}" fill="${bg}"/>`);
    } else if (frame.style === 'card') {
      out.push(rectEl(0, 0, W, H, u * 2.4, fcol));
      out.push(rectEl(qx, qy, Q, Q, u * 1.3, bg));
      if (label) out.push(textEl(W / 2, Q + t * 2 + labelH * 0.44, labelH * 0.5, lcol, label, W * 0.86));
    } else if (frame.style === 'bubble') {
      out.push(rectEl(0, 0, W, labelH, labelH / 2, fcol));
      out.push(`<path d="M${f(W / 2 - u * 1.6)} ${f(labelH - 0.05)}L${f(W / 2)} ${f(labelH + u * 1.9)}L${f(W / 2 + u * 1.6)} ${f(labelH - 0.05)}z" fill="${fcol}"/>`);
      out.push(rectEl(0, qy - t, W, Q + t * 2, u * 2, fcol));
      out.push(rectEl(qx, qy, Q, Q, u * 1.4, bg));
      if (label) out.push(textEl(W / 2, labelH / 2, labelH * 0.5, lcol, label, W * 0.82));
    } else if (frame.style === 'brackets') {
      out.push(`<rect width="${f(W)}" height="${f(H)}" fill="${bg}"/>`);
      const arm = u * 5.5, th = u * 0.9, bh = Q + t * 2;
      let d = '';
      d += `M0 0H${f(arm)}V${f(th)}H${f(th)}V${f(arm)}H0z`;
      d += `M${f(W)} 0V${f(arm)}H${f(W - th)}V${f(th)}H${f(W - arm)}V0z`;
      d += `M0 ${f(bh)}V${f(bh - arm)}H${f(th)}V${f(bh - th)}H${f(arm)}V${f(bh)}z`;
      d += `M${f(W)} ${f(bh)}H${f(W - arm)}V${f(bh - th)}H${f(W - th)}V${f(bh - arm)}H${f(W)}z`;
      out.push(`<path d="${d}" fill="${fcol}"/>`);
      if (label) out.push(textEl(W / 2, bh + labelH * 0.48, labelH * 0.56, fcol, label, W * 0.9));
    } else if (R) {
      out.push(`<path d="${circle(R.Ro, R.Ro, R.Ro)}${circle(R.Ro, R.Ro, R.Ri)}" fill="${fcol}" fill-rule="evenodd"/>`);
      out.push(`<circle cx="${f(R.Ro)}" cy="${f(R.Ro)}" r="${f(R.Ri + 0.02)}" fill="${bg}"/>`);
      if (label) {
        const fs = (R.Ro - R.Ri) * 0.58;
        out.push(`<text font-family="${LABEL_FONT}" font-weight="900" font-size="${f(fs)}" letter-spacing="${f(fs * 0.12)}" fill="${lcol}" text-anchor="middle"><textPath href="#${id}arc" startOffset="50%" dy="${f(fs * 0.36)}"><tspan dy="${f(fs * 0.36)}">${label}</tspan></textPath></text>`);
      }
    }

    if (halftone) {
      out.push(`<clipPath id="${id}c"><rect x="${f(ox)}" y="${f(oy)}" width="${count}" height="${count}"/></clipPath>`);
      out.push(`<image href="${esc(halftone)}" x="${f(ox)}" y="${f(oy)}" width="${count}" height="${count}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id}c)"/>`);
      // Finder eyes need clean paper around them to lock on.
      finders.forEach(([r, c]) => {
        const x = ox + Math.max(0, c - 1), y = oy + Math.max(0, r - 1);
        out.push(`<rect x="${f(x)}" y="${f(y)}" width="8" height="8" fill="${bg}"/>`);
      });
      alignVisible.forEach(([r, c]) => out.push(`<rect x="${f(ox + c - 2.5)}" y="${f(oy + r - 2.5)}" width="6" height="6" fill="${bg}"/>`));
      if (lightD) out.push(`<path d="${lightD}" fill="${bg}"/>`);
    }

    if (bodyD) out.push(`<path d="${bodyD}" fill="${paint}"${body === 'square' && !halftone ? ' shape-rendering="crispEdges"' : ''}/>`);
    out.push(`<path d="${ringD}" fill="${eyePaint}" fill-rule="evenodd"/>`);
    out.push(`<path d="${ballD}" fill="${eyePaint}"/>`);

    if (hole) {
      const hx = ox + hole.x, hy = oy + hole.y;
      if (halftone) out.push(rectEl(hx - 0.3, hy - 0.3, hole.w + 0.6, hole.h + 0.6, 0.8, bg));
      if (logo.kind === 'image') {
        const p = 0.25;
        out.push(`<image href="${esc(logo.src)}" x="${f(hx + p)}" y="${f(hy + p)}" width="${f(hole.w - p * 2)}" height="${f(hole.h - p * 2)}" preserveAspectRatio="xMidYMid meet"/>`);
      } else {
        const text = esc(String(logo.text).toUpperCase().slice(0, 12));
        out.push(textEl(hx + hole.w / 2, hy + hole.h / 2, hole.h * 0.78, o.eyeColor || paint, text, hole.w * 0.94));
      }
    }

    out.push('</svg>');
    return { svg: out.join(''), w: W, h: H, ox, oy, count };

    function rectEl(x, y, w, h, r, fill) {
      return `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${f(r)}" fill="${fill}"/>`;
    }
    // Text squeezed to fit its box. System fonts only: an SVG drawn into an
    // <img> for raster export cannot load web fonts.
    function textEl(cx, cy, fs, fill, txt, maxW) {
      const est = txt.length * fs * 0.72;
      const fit = est > maxW ? ` textLength="${f(maxW)}" lengthAdjust="spacingAndGlyphs"` : '';
      return `<text x="${f(cx)}" y="${f(cy)}" font-family="${LABEL_FONT}" font-weight="900" font-size="${f(fs)}" letter-spacing="${f(fs * 0.04)}" fill="${fill}" text-anchor="middle" dominant-baseline="central"${fit}>${txt}</text>`;
    }
  }

  // ---------------------------------------------------------------------------
  // Raster: draw the built SVG into a canvas of the given width.
  function rasterize(res, width, flatBg) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = width;
        c.height = Math.round((width * res.h) / res.w);
        const ctx = c.getContext('2d');
        if (flatBg) { ctx.fillStyle = flatBg; ctx.fillRect(0, 0, c.width, c.height); }
        ctx.drawImage(img, 0, 0, c.width, c.height);
        resolve(c);
      };
      img.onerror = () => reject(new Error('Could not render the design to an image'));
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(res.svg);
    });
  }

  // ---------------------------------------------------------------------------
  // Small icons for the style pickers.
  const SAMPLE = [
    [1, 1, 0, 1, 0],
    [1, 0, 0, 1, 1],
    [0, 1, 1, 1, 0],
    [1, 0, 1, 0, 0],
    [1, 1, 1, 0, 1]
  ];
  function icon(kind, value) {
    const wrap = (vb, inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" aria-hidden="true">${inner}</svg>`;
    if (kind === 'body') {
      const n = SAMPLE.length;
      const d = (r, c) => r >= 0 && c >= 0 && r < n && c < n && !!SAMPLE[r][c];
      let p = '';
      if (value === 'vbars' || value === 'hbars') {
        const vert = value === 'vbars';
        for (let a = 0; a < n; a++) {
          let run = null;
          for (let b = 0; b <= n; b++) {
            const on = b < n && (vert ? d(b, a) : d(a, b));
            if (on && run === null) run = b;
            if (!on && run !== null) {
              p += vert ? rrect(a + 0.1, run + 0.05, 0.8, b - run - 0.1, 0.4) : rrect(run + 0.05, a + 0.1, b - run - 0.1, 0.8, 0.4);
              run = null;
            }
          }
        }
      } else {
        for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
          if (!d(r, c)) {
            if (value === 'liquid') {
              const up = d(r - 1, c), dn = d(r + 1, c), lf = d(r, c - 1), rt = d(r, c + 1);
              if (up && lf) p += fillet(c, r, 0, 0.5);
              if (up && rt) p += fillet(c, r, 1, 0.5);
              if (dn && rt) p += fillet(c, r, 2, 0.5);
              if (dn && lf) p += fillet(c, r, 3, 0.5);
            }
            continue;
          }
          const up = d(r - 1, c), dn = d(r + 1, c), lf = d(r, c - 1), rt = d(r, c + 1);
          if (value === 'dots') p += circle(c + 0.5, r + 0.5, 0.46);
          else if (value === 'micro') p += circle(c + 0.5, r + 0.5, 0.34);
          else if (value === 'diamond') p += diamond(c + 0.5, r + 0.5, 0.56);
          else if (value === 'rounded' || value === 'liquid' || value === 'classy') {
            const k = value === 'rounded' ? 0.4 : 0.5;
            const rad = value === 'classy'
              ? [!up && !lf ? k : 0, 0, !dn && !rt ? k : 0, 0]
              : [!up && !lf ? k : 0, !up && !rt ? k : 0, !dn && !rt ? k : 0, !dn && !lf ? k : 0];
            p += rrect(c, r, rt ? 1.02 : 1, dn ? 1.02 : 1, rad);
          } else p += `M${c} ${r}h1v1h-1z`;
        }
      }
      return wrap('-0.3 -0.3 5.6 5.6', `<path d="${p}" fill="currentColor"/>`);
    }
    if (kind === 'eyeFrame') return wrap('-0.4 -0.4 7.8 7.8', `<path d="${eyeRing(0, 0, 7, value)}" fill="currentColor" fill-rule="evenodd"/>`);
    if (kind === 'eyeBall') return wrap('-0.4 -0.4 7.8 7.8', `<path d="${eyeRing(0, 0, 7, 'square')}" fill="currentColor" fill-rule="evenodd" opacity=".22"/><path d="${eyeBall(2, 2, 3, value)}" fill="currentColor"/>`);
    if (kind === 'frame') {
      const q = '<rect x="7" y="7" width="10" height="10" rx="1" fill="currentColor" opacity=".35"/>';
      const shapes = {
        none: '<rect x="5" y="5" width="14" height="14" rx="1.5" fill="currentColor" opacity=".35"/>',
        card: '<rect x="4" y="2" width="16" height="20" rx="2.5" fill="currentColor"/><rect x="6" y="4" width="12" height="12" rx="1" fill="var(--chip-bg,#fff)"/><rect x="8" y="6" width="8" height="8" rx=".6" fill="currentColor" opacity=".35"/><rect x="8" y="18" width="8" height="1.6" rx=".8" fill="var(--chip-bg,#fff)"/>',
        bubble: '<rect x="4" y="1.5" width="16" height="5" rx="2.5" fill="currentColor"/><path d="M10.5 6.4L12 8.4L13.5 6.4z" fill="currentColor"/><rect x="5" y="9" width="14" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.3"/><rect x="8" y="12" width="8" height="8" rx=".6" fill="currentColor" opacity=".35"/>',
        brackets: '<path d="M3 3h5v1.6H4.6V8H3zM21 3v5h-1.6V4.6H16V3zM3 19v-5h1.6v3.4H8V19zM21 19h-5v-1.6h3.4V14H21z" fill="currentColor"/>' + q.replace('y="7"', 'y="6"') + '<rect x="7" y="20.5" width="10" height="1.6" rx=".8" fill="currentColor"/>',
        circle: '<circle cx="12" cy="12" r="10.5" fill="currentColor"/><circle cx="12" cy="12" r="7.6" fill="var(--chip-bg,#fff)"/><rect x="8.4" y="8.4" width="7.2" height="7.2" rx=".6" fill="currentColor" opacity=".35"/>'
      };
      return wrap('0 0 24 24', shapes[value] || shapes.none);
    }
    return '';
  }

  window.KraftQR = { build, rasterize, icon };
})();
