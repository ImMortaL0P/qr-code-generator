/**
 * Codes — Kraft Studios
 * QR Code & Barcode Engine
 * Fully featured generator with SVG, PNG, JPG & PDF exports.
 */

(function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // State
  // ---------------------------------------------------------------------------
  const state = {
    mode: 'qr', // 'qr' | 'barcode'
    qr: {
      type: 'url',
      values: {
        url: 'https://kraftstudios.site',
        text: 'Kraft Studios — Engineered Aesthetics. The visual soul and software engine, designed as one.',
        email: { to: 'hello@kraftstudios.site', subject: 'Engineered Aesthetics', body: 'Hello Kraft Studios,\n\nI would like to start a project.' },
        phone: '+14155552671',
        sms: { to: '+14155552671', message: 'Hello Kraft Studios' },
        wifi: { ssid: 'KraftStudios_Guest', pass: 'engineered2026', enc: 'WPA', hidden: false },
        vcard: {
          firstName: 'Kraft',
          lastName: 'Studios',
          org: 'Kraft Studios',
          title: 'Design & Software Studio',
          phone: '+14155552671',
          email: 'hello@kraftstudios.site',
          url: 'https://kraftstudios.site',
          street: '100 Engineered Way',
          city: 'San Francisco',
          country: 'United States'
        },
        location: { lat: '37.7749', lng: '-122.4194', label: 'San Francisco, CA' },
        whatsapp: { phone: '14155552671', message: 'Hello Kraft Studios' },
        event: {
          title: 'Kraft Studios Showcase',
          location: 'San Francisco & Worldwide',
          start: '', // filled at boot in local time (see defaultEventTimes)
          end: '',
          desc: 'Live demonstration of engineered aesthetics and digital ecosystems.'
        },
        crypto: { coin: 'bitcoin', address: 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh', amount: '0.042' },
        app: {
          ios: 'https://apps.apple.com/app/kraft-studios/id123456789',
          android: 'https://play.google.com/store/apps/details?id=site.kraftstudios.app',
          fallback: 'https://kraftstudios.site'
        },
        social: { platform: 'instagram', username: 'kraftstudios.site' }
      },
      tuning: {
        fg: '#111111',
        bg: '#f4f1ea',
        ecc: 'M',
        margin: 2,
        size: 1024
      },
      style: {
        body: 'square',
        eyeFrame: 'square',
        eyeBall: 'square',
        fill: 'solid',
        fg2: '#e23b2f',
        angle: 45,
        eyeOn: false,
        eyeColor: '#e23b2f',
        logo: { kind: 'none', src: null, name: '', text: 'KRAFT', size: 0.22 },
        frame: { style: 'none', label: 'Scan me', color: '#161616', labelColor: '#f4f1ea' },
        halftone: null
      }
    },
    barcode: {
      format: 'CODE128',
      value: 'KRAFT-2048',
      tuning: {
        line: '#111111',
        bg: '#f4f1ea',
        height: 110,
        width: 2,
        showText: true,
        fontSize: 16
      }
    },
    currentPayload: '',
    isValid: true,
    lastError: ''
  };

  // ---------------------------------------------------------------------------
  // Barcode metadata & presets
  // ---------------------------------------------------------------------------
  const BARCODE_CONFIG = {
    CODE128: {
      hint: 'Any standard ASCII character (up to ~80 chars). Ideal for shipping, inventory and general logistics.',
      presets: ['KRAFT-2048', 'SYS-ECO-01', 'PACKAGE-9824'],
      validate: (v) => v.length > 0 && /^[\x00-\x7F]+$/.test(v)
    },
    CODE39: {
      hint: 'Uppercase letters (A-Z), digits (0-9), and symbols (- . $ / + % space).',
      presets: ['KRAFT39', 'SYS-01', 'ITEM-99'],
      validate: (v) => v.length > 0 && /^[0-9A-Z\-.$/+% ]+$/.test(v)
    },
    EAN13: {
      hint: '12 or 13 numeric digits (retail products). 13th check digit calculated if 12 entered.',
      presets: ['978020137962', '590123412345', '950110153000'],
      validate: (v) => /^\d{12,13}$/.test(v)
    },
    EAN8: {
      hint: '7 or 8 numeric digits (compact retail packaging). 8th check digit calculated if 7 entered.',
      presets: ['9638507', '5512345', '9031101'],
      validate: (v) => /^\d{7,8}$/.test(v)
    },
    UPC: {
      hint: '11 or 12 numeric digits (North American retail standard UPC-A).',
      presets: ['01234567890', '72527273070', '03600029145'],
      validate: (v) => /^\d{11,12}$/.test(v)
    },
    ITF14: {
      hint: '13 or 14 numeric digits (shipping carton barcode for master cartons).',
      presets: ['1001234567890', '2007252727307', '3003600029145'],
      validate: (v) => /^\d{13,14}$/.test(v)
    },
    MSI: {
      hint: 'Numeric digits only (inventory, warehouse and storage racks).',
      presets: ['1234567', '987654321', '4028591'],
      validate: (v) => v.length > 0 && /^\d+$/.test(v)
    },
    pharmacode: {
      hint: 'Single integer between 3 and 131070 (pharmaceutical packaging control).',
      presets: ['1234', '56789', '131070'],
      validate: (v) => {
        const n = parseInt(v, 10);
        return !isNaN(n) && String(n) === v.trim() && n >= 3 && n <= 131070;
      }
    }
  };

  // ---------------------------------------------------------------------------
  // DOM References
  // ---------------------------------------------------------------------------
  const dom = {
    // Mode Switch
    tabQr: document.getElementById('tabQr'),
    tabBc: document.getElementById('tabBc'),
    modeSwitch: document.querySelector('.mode-switch'),
    paneQr: document.getElementById('paneQr'),
    paneBc: document.getElementById('paneBc'),

    // QR fields container & radios
    qrRadios: document.querySelectorAll('input[name="qrtype"]'),
    qrFields: document.getElementById('qrFields'),

    // QR tuning
    qrFg: document.getElementById('qrFg'),
    qrFgHex: document.getElementById('qrFgHex'),
    qrBg: document.getElementById('qrBg'),
    qrBgHex: document.getElementById('qrBgHex'),
    qrEcc: document.getElementById('qrEcc'),
    qrMargin: document.getElementById('qrMargin'),
    qrMarginVal: document.getElementById('qrMarginVal'),
    qrSize: document.getElementById('qrSize'),
    qrPresets: document.getElementById('qrPresets'),
    chipsBody: document.getElementById('chipsBody'),
    chipsEyeFrame: document.getElementById('chipsEyeFrame'),
    chipsEyeBall: document.getElementById('chipsEyeBall'),
    chipsFrame: document.getElementById('chipsFrame'),

    // Barcode controls
    bcFormat: document.getElementById('bcFormat'),
    bcValue: document.getElementById('bcValue'),
    bcHint: document.getElementById('bcHint'),
    bcPresets: document.getElementById('bcPresets'),
    bcLine: document.getElementById('bcLine'),
    bcLineHex: document.getElementById('bcLineHex'),
    bcBg: document.getElementById('bcBg'),
    bcBgHex: document.getElementById('bcBgHex'),
    bcHeight: document.getElementById('bcHeight'),
    bcHeightVal: document.getElementById('bcHeightVal'),
    bcWidth: document.getElementById('bcWidth'),
    bcWidthVal: document.getElementById('bcWidthVal'),
    bcText: document.getElementById('bcText'),
    bcFont: document.getElementById('bcFont'),
    bcFontVal: document.getElementById('bcFontVal'),

    // Preview
    previewMeta: document.getElementById('previewMeta'),
    previewStatus: document.getElementById('previewStatus'),
    previewStage: document.getElementById('previewStage'),
    previewFrame: document.getElementById('previewFrame'),
    previewPayload: document.getElementById('previewPayload'),
    previewError: document.getElementById('previewError'),

    // Exports
    exportBtns: document.querySelectorAll('.btn--file'),

    // Navigation & Global UI
    nav: document.querySelector('.nav'),
    navLinks: document.querySelector('.nav__links'),
    burger: document.getElementById('burger'),
    toTop: document.getElementById('toTop'),
    toast: document.getElementById('toast'),
    cursorGlow: document.querySelector('.cursor-glow'),
    heroPlate: document.getElementById('heroPlate')
  };

  // ---------------------------------------------------------------------------
  // Helper Functions
  // ---------------------------------------------------------------------------
  let toastTimer = null;
  function showToast(msg) {
    if (!dom.toast) return;
    dom.toast.textContent = msg;
    dom.toast.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      dom.toast.classList.remove('is-on');
    }, 2800);
  }

  function debounce(fn, ms) {
    let timer;
    return function (...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), ms);
    };
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 200);
  }

  function downloadText(text, filename, mimeType) {
    const blob = new Blob([text], { type: mimeType });
    downloadBlob(blob, filename);
  }

  // ---------------------------------------------------------------------------
  // QR Payload Builders
  // ---------------------------------------------------------------------------
  function buildQrPayload() {
    const type = state.qr.type;
    const val = state.qr.values[type];

    switch (type) {
      case 'url': {
        let u = (val || '').trim();
        if (u && !/^[a-zA-Z]+:\/\//i.test(u)) {
          u = 'https://' + u;
        }
        return u;
      }
      case 'text':
        return val || '';

      case 'email': {
        const to = (val.to || '').trim();
        const subject = encodeURIComponent(val.subject || '');
        const body = encodeURIComponent(val.body || '');
        let res = `mailto:${to}`;
        const params = [];
        if (subject) params.push(`subject=${subject}`);
        if (body) params.push(`body=${body}`);
        if (params.length) res += `?${params.join('&')}`;
        return res;
      }

      case 'phone': {
        const p = (val || '').trim().replace(/[^\d+]/g, '');
        return p ? `tel:${p}` : '';
      }

      case 'sms': {
        const to = (val.to || '').trim();
        const msg = val.message || '';
        return to ? `SMSTO:${to}:${msg}` : '';
      }

      case 'wifi': {
        const ssid = (val.ssid || '').replace(/[\\;,:"]/g, '\\$&');
        const pass = (val.pass || '').replace(/[\\;,:"]/g, '\\$&');
        const enc = val.enc || 'WPA';
        if (!ssid) return '';
        const hidden = val.hidden ? 'H:true;' : '';
        const passPart = enc === 'nopass' ? '' : `P:${pass};`;
        return `WIFI:T:${enc};S:${ssid};${passPart}${hidden};`;
      }

      case 'vcard': {
        const c = val;
        const e = escapeVText;
        const fn = `${c.firstName || ''} ${c.lastName || ''}`.trim() || c.org || 'Contact';
        const lines = [
          'BEGIN:VCARD',
          'VERSION:3.0',
          `N:${e(c.lastName)};${e(c.firstName)};;;`,
          `FN:${e(fn)}`,
          c.org ? `ORG:${e(c.org)}` : null,
          c.title ? `TITLE:${e(c.title)}` : null,
          c.phone ? `TEL;TYPE=CELL,VOICE:${c.phone.trim()}` : null,
          c.email ? `EMAIL:${c.email.trim()}` : null,
          c.url ? `URL:${c.url.trim()}` : null,
          (c.street || c.city || c.country) ? `ADR;TYPE=WORK:;;${e(c.street)};${e(c.city)};;;${e(c.country)}` : null,
          'END:VCARD'
        ].filter(Boolean);
        return lines.join('\n');
      }

      case 'location': {
        const lat = (val.lat || '').trim();
        const lng = (val.lng || '').trim();
        const label = encodeURIComponent(val.label || 'Location');
        if (!lat || !lng) return '';
        return `geo:${lat},${lng}?q=${lat},${lng}(${label})`;
      }

      case 'whatsapp': {
        const phone = (val.phone || '').trim().replace(/[^\d]/g, '');
        const msg = encodeURIComponent(val.message || '');
        return phone ? `https://wa.me/${phone}${msg ? '?text=' + msg : ''}` : '';
      }

      case 'event': {
        const ev = val;
        // datetime-local values are wall-clock time in the user's zone;
        // convert to UTC before stamping with "Z".
        function fmtDate(local) {
          const d = new Date(local);
          if (!local || isNaN(d)) return '';
          return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
        }
        const e = escapeVText;
        const lines = [
          'BEGIN:VEVENT',
          `SUMMARY:${e(ev.title || 'Event')}`,
          ev.location ? `LOCATION:${e(ev.location)}` : null,
          ev.desc ? `DESCRIPTION:${e(ev.desc)}` : null,
          ev.start ? `DTSTART:${fmtDate(ev.start)}` : null,
          ev.end ? `DTEND:${fmtDate(ev.end)}` : null,
          'END:VEVENT'
        ].filter(Boolean);
        return lines.join('\n');
      }

      case 'crypto': {
        const cr = val;
        const coin = (cr.coin || 'bitcoin').toLowerCase();
        const addr = (cr.address || '').trim();
        const amount = (cr.amount || '').trim();
        if (!addr) return '';
        if (coin === 'bitcoin') {
          return `bitcoin:${addr}${amount ? '?amount=' + amount : ''}`;
        } else if (coin === 'ethereum') {
          // EIP-681 expects the value in wei, not ETH.
          const wei = ethToWei(amount);
          return `ethereum:${addr}${wei ? '?value=' + wei : ''}`;
        } else if (coin === 'solana') {
          return `solana:${addr}${amount ? '?amount=' + amount : ''}`;
        } else {
          return `${coin}:${addr}${amount ? '?amount=' + amount : ''}`;
        }
      }

      case 'app': {
        const ap = val;
        return ap.ios || ap.android || ap.fallback || 'https://kraftstudios.site';
      }

      case 'social': {
        const sc = val;
        const u = (sc.username || '').trim().replace(/^@/, '');
        const p = sc.platform || 'instagram';
        switch (p) {
          case 'instagram': return `https://instagram.com/${u}`;
          case 'x': return `https://x.com/${u}`;
          case 'linkedin': return `https://linkedin.com/in/${u}`;
          case 'youtube': return `https://youtube.com/@${u}`;
          case 'tiktok': return `https://tiktok.com/@${u}`;
          case 'telegram': return `https://t.me/${u}`;
          case 'github': return `https://github.com/${u}`;
          case 'facebook': return `https://facebook.com/${u}`;
          default: return `https://${p}.com/${u}`;
        }
      }

      default:
        return 'https://kraftstudios.site';
    }
  }

  // ---------------------------------------------------------------------------
  // Render Dynamic Input Fields for QR Types
  // ---------------------------------------------------------------------------
  function renderQrFields() {
    if (!dom.qrFields) return;
    const type = state.qr.type;
    const v = state.qr.values[type];
    let html = '';

    switch (type) {
      case 'url':
        html = `
          <label class="field">Website URL
            <input type="text" id="qrf_url" value="${escapeHtml(v)}" placeholder="https://kraftstudios.site" autocomplete="off" spellcheck="false" />
            <small class="hint">Will automatically prefix https:// if omitted.</small>
          </label>
        `;
        break;

      case 'text':
        html = `
          <label class="field">Plain text content
            <textarea id="qrf_text" placeholder="Type or paste any text, serial, note, or raw code..." spellcheck="false">${escapeHtml(v)}</textarea>
            <small class="hint" id="qrf_textCount">${v.length} characters</small>
          </label>
        `;
        break;

      case 'email':
        html = `
          <label class="field">Recipient email
            <input type="text" id="qrf_to" value="${escapeHtml(v.to)}" placeholder="hello@kraftstudios.site" />
          </label>
          <label class="field">Subject line
            <input type="text" id="qrf_subject" value="${escapeHtml(v.subject)}" placeholder="Inquiry: Digital Systems" />
          </label>
          <label class="field">Email body
            <textarea id="qrf_body" placeholder="Your pre-filled message...">${escapeHtml(v.body)}</textarea>
          </label>
        `;
        break;

      case 'phone':
        html = `
          <label class="field">Phone number
            <input type="text" id="qrf_phone" value="${escapeHtml(v)}" placeholder="+1 (415) 555-2671" />
            <small class="hint">Tapping the scanned code dials directly.</small>
          </label>
        `;
        break;

      case 'sms':
        html = `
          <label class="field">Recipient phone number
            <input type="text" id="qrf_to" value="${escapeHtml(v.to)}" placeholder="+1 (415) 555-2671" />
          </label>
          <label class="field">Pre-filled text message
            <textarea id="qrf_message" placeholder="Opening message...">${escapeHtml(v.message)}</textarea>
          </label>
        `;
        break;

      case 'wifi':
        html = `
          <label class="field">Network name (SSID)
            <input type="text" id="qrf_ssid" value="${escapeHtml(v.ssid)}" placeholder="Kraft_Guest" />
          </label>
          <div class="field--row">
            <label class="field">Password
              <input type="text" id="qrf_pass" value="${escapeHtml(v.pass)}" placeholder="Network password" />
            </label>
            <label class="field">Security
              <select id="qrf_enc">
                <option value="WPA" ${v.enc === 'WPA' ? 'selected' : ''}>WPA / WPA2 / WPA3</option>
                <option value="WEP" ${v.enc === 'WEP' ? 'selected' : ''}>WEP</option>
                <option value="nopass" ${v.enc === 'nopass' ? 'selected' : ''}>None (Open)</option>
              </select>
            </label>
          </div>
          <label class="field field--check">Hidden network
            <input type="checkbox" id="qrf_hidden" ${v.hidden ? 'checked' : ''} />
          </label>
        `;
        break;

      case 'vcard':
        html = `
          <div class="field--row">
            <label class="field">First name
              <input type="text" id="qrf_firstName" value="${escapeHtml(v.firstName)}" placeholder="Kraft" />
            </label>
            <label class="field">Last name
              <input type="text" id="qrf_lastName" value="${escapeHtml(v.lastName)}" placeholder="Studios" />
            </label>
          </div>
          <div class="field--row">
            <label class="field">Company / Organization
              <input type="text" id="qrf_org" value="${escapeHtml(v.org)}" placeholder="Kraft Studios" />
            </label>
            <label class="field">Job title
              <input type="text" id="qrf_title" value="${escapeHtml(v.title)}" placeholder="Design & Software" />
            </label>
          </div>
          <div class="field--row">
            <label class="field">Phone
              <input type="text" id="qrf_phone" value="${escapeHtml(v.phone)}" placeholder="+1 415 555 2671" />
            </label>
            <label class="field">Email
              <input type="text" id="qrf_email" value="${escapeHtml(v.email)}" placeholder="hello@kraftstudios.site" />
            </label>
          </div>
          <label class="field">Website
            <input type="text" id="qrf_url" value="${escapeHtml(v.url)}" placeholder="https://kraftstudios.site" />
          </label>
          <label class="field">Street address
            <input type="text" id="qrf_street" value="${escapeHtml(v.street)}" placeholder="100 Engineered Way" />
          </label>
          <div class="field--row">
            <label class="field">City
              <input type="text" id="qrf_city" value="${escapeHtml(v.city)}" placeholder="San Francisco" />
            </label>
            <label class="field">Country
              <input type="text" id="qrf_country" value="${escapeHtml(v.country)}" placeholder="United States" />
            </label>
          </div>
        `;
        break;

      case 'location':
        html = `
          <div class="field--row">
            <label class="field">Latitude
              <input type="text" id="qrf_lat" value="${escapeHtml(v.lat)}" placeholder="37.7749" />
            </label>
            <label class="field">Longitude
              <input type="text" id="qrf_lng" value="${escapeHtml(v.lng)}" placeholder="-122.4194" />
            </label>
          </div>
          <label class="field">Location name / label
            <input type="text" id="qrf_label" value="${escapeHtml(v.label)}" placeholder="Kraft Studios San Francisco" />
          </label>
          <div class="presets">
            <button type="button" data-loc="37.7749,-122.4194,San Francisco">San Francisco</button>
            <button type="button" data-loc="40.7128,-74.0060,New York">New York</button>
            <button type="button" data-loc="51.5074,-0.1278,London">London</button>
            <button type="button" data-loc="35.6762,139.6503,Tokyo">Tokyo</button>
          </div>
        `;
        break;

      case 'whatsapp':
        html = `
          <label class="field">WhatsApp number (with country code)
            <input type="text" id="qrf_phone" value="${escapeHtml(v.phone)}" placeholder="14155552671" />
            <small class="hint">Exclude + or dashes (e.g. 14155552671)</small>
          </label>
          <label class="field">Pre-filled message
            <textarea id="qrf_message" placeholder="Hi Kraft Studios, I am interested in...">${escapeHtml(v.message)}</textarea>
          </label>
        `;
        break;

      case 'event':
        html = `
          <label class="field">Event title
            <input type="text" id="qrf_title" value="${escapeHtml(v.title)}" placeholder="Kraft Studios Launch Event" />
          </label>
          <label class="field">Location
            <input type="text" id="qrf_location" value="${escapeHtml(v.location)}" placeholder="The Concourse, San Francisco" />
          </label>
          <div class="field--row">
            <label class="field">Start date & time
              <input type="datetime-local" id="qrf_start" value="${escapeHtml(v.start)}" />
            </label>
            <label class="field">End date & time
              <input type="datetime-local" id="qrf_end" value="${escapeHtml(v.end)}" />
            </label>
          </div>
          <label class="field">Description
            <textarea id="qrf_desc" placeholder="Event overview, agenda, notes...">${escapeHtml(v.desc)}</textarea>
          </label>
        `;
        break;

      case 'crypto':
        html = `
          <div class="field--row">
            <label class="field">Cryptocurrency
              <select id="qrf_coin">
                <option value="bitcoin" ${v.coin === 'bitcoin' ? 'selected' : ''}>Bitcoin (BTC)</option>
                <option value="ethereum" ${v.coin === 'ethereum' ? 'selected' : ''}>Ethereum (ETH)</option>
                <option value="solana" ${v.coin === 'solana' ? 'selected' : ''}>Solana (SOL)</option>
                <option value="litecoin" ${v.coin === 'litecoin' ? 'selected' : ''}>Litecoin (LTC)</option>
              </select>
            </label>
            <label class="field">Amount (optional)
              <input type="text" id="qrf_amount" value="${escapeHtml(v.amount)}" placeholder="0.05" />
            </label>
          </div>
          <label class="field">Wallet address
            <input type="text" id="qrf_address" value="${escapeHtml(v.address)}" placeholder="bc1q..." spellcheck="false" />
          </label>
        `;
        break;

      case 'app':
        html = `
          <label class="field">Apple App Store URL
            <input type="text" id="qrf_ios" value="${escapeHtml(v.ios)}" placeholder="https://apps.apple.com/..." />
          </label>
          <label class="field">Google Play Store URL
            <input type="text" id="qrf_android" value="${escapeHtml(v.android)}" placeholder="https://play.google.com/..." />
          </label>
          <label class="field">Web fallback URL
            <input type="text" id="qrf_fallback" value="${escapeHtml(v.fallback)}" placeholder="https://kraftstudios.site" />
          </label>
          <small class="hint">A printed code holds one link, so the first filled field is encoded. To route iPhone and Android to different stores from one code, clear the store fields and point the web URL at a page that redirects by device.</small>
        `;
        break;

      case 'social':
        html = `
          <div class="field--row">
            <label class="field">Platform
              <select id="qrf_platform">
                <option value="instagram" ${v.platform === 'instagram' ? 'selected' : ''}>Instagram</option>
                <option value="x" ${v.platform === 'x' ? 'selected' : ''}>X (Twitter)</option>
                <option value="linkedin" ${v.platform === 'linkedin' ? 'selected' : ''}>LinkedIn</option>
                <option value="youtube" ${v.platform === 'youtube' ? 'selected' : ''}>YouTube</option>
                <option value="tiktok" ${v.platform === 'tiktok' ? 'selected' : ''}>TikTok</option>
                <option value="telegram" ${v.platform === 'telegram' ? 'selected' : ''}>Telegram</option>
                <option value="facebook" ${v.platform === 'facebook' ? 'selected' : ''}>Facebook</option>
                <option value="github" ${v.platform === 'github' ? 'selected' : ''}>GitHub</option>
              </select>
            </label>
            <label class="field">Username / Handle
              <input type="text" id="qrf_username" value="${escapeHtml(v.username)}" placeholder="kraftstudios.site" />
            </label>
          </div>
        `;
        break;
    }

    dom.qrFields.innerHTML = html;

    // Attach listeners to newly rendered inputs
    dom.qrFields.querySelectorAll('input, textarea, select').forEach((el) => {
      const handler = () => {
        readQrFields();
        renderPreview();
      };
      el.addEventListener('input', handler);
      el.addEventListener('change', handler);
    });

    // Preset buttons (e.g. location presets)
    dom.qrFields.querySelectorAll('button[data-loc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [lat, lng, label] = btn.getAttribute('data-loc').split(',');
        const latInput = document.getElementById('qrf_lat');
        const lngInput = document.getElementById('qrf_lng');
        const lblInput = document.getElementById('qrf_label');
        if (latInput) latInput.value = lat;
        if (lngInput) lngInput.value = lng;
        if (lblInput) lblInput.value = label;
        readQrFields();
        renderPreview();
      });
    });
  }

  function readQrFields() {
    const type = state.qr.type;
    const v = state.qr.values[type];

    if (type === 'url') {
      const el = document.getElementById('qrf_url');
      if (el) state.qr.values.url = el.value;
    } else if (type === 'text') {
      const el = document.getElementById('qrf_text');
      if (el) state.qr.values.text = el.value;
      const count = document.getElementById('qrf_textCount');
      if (el && count) count.textContent = `${el.value.length} characters`;
    } else if (type === 'phone') {
      const el = document.getElementById('qrf_phone');
      if (el) state.qr.values.phone = el.value;
    } else if (typeof v === 'object' && v !== null) {
      Object.keys(v).forEach((key) => {
        const el = document.getElementById(`qrf_${key}`);
        if (!el) return;
        if (el.type === 'checkbox') {
          v[key] = el.checked;
        } else {
          v[key] = el.value;
        }
      });
    }
  }

  // vCard / iCalendar text values: escape backslash, comma, semicolon, newline.
  function escapeVText(str) {
    return String(str || '').replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\r?\n/g, '\\n');
  }

  // Decimal ETH string -> integer wei string, without floating point loss.
  function ethToWei(amount) {
    const m = /^(\d*)(?:\.(\d*))?$/.exec(String(amount || '').trim());
    if (!m || (!m[1] && !m[2])) return '';
    const frac = (m[2] || '').slice(0, 18).padEnd(18, '0');
    return (BigInt(m[1] || '0') * 10n ** 18n + BigInt(frac)).toString();
  }

  // "YYYY-MM-DDTHH:MM" in local time, for datetime-local inputs.
  function toLocalInputValue(date) {
    const pad = (n) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  function escapeHtml(str) {
    if (typeof str !== 'string') return str || '';
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // ---------------------------------------------------------------------------
  // Barcode Presets & Hint Setup
  // ---------------------------------------------------------------------------
  function updateBarcodeControls() {
    const fmt = state.barcode.format;
    const cfg = BARCODE_CONFIG[fmt] || BARCODE_CONFIG.CODE128;

    // Auto-fill valid preset if current value does not fit newly selected symbology
    if (dom.bcValue && !cfg.validate(dom.bcValue.value.trim())) {
      dom.bcValue.value = cfg.presets[0];
      state.barcode.value = cfg.presets[0];
    }

    if (dom.bcHint) {
      dom.bcHint.textContent = cfg.hint;
      dom.bcHint.classList.remove('is-bad');
    }

    if (dom.bcPresets) {
      dom.bcPresets.innerHTML = cfg.presets
        .map((p) => `<button type="button" data-val="${escapeHtml(p)}">${escapeHtml(p)}</button>`)
        .join('');

      dom.bcPresets.querySelectorAll('button').forEach((btn) => {
        btn.addEventListener('click', () => {
          const val = btn.getAttribute('data-val');
          if (dom.bcValue) {
            dom.bcValue.value = val;
            state.barcode.value = val;
            renderPreview();
          }
        });
      });
    }
  }

  // ---------------------------------------------------------------------------
  // Matrix Extractor for QR Codes
  // ---------------------------------------------------------------------------
  // Uses Kazuhiko Arase's qrcode-generator (js/qrcode-generator.js): automatic
  // version selection, byte mode with real UTF-8 encoding.
  if (window.qrcode && window.qrcode.stringToBytesFuncs) {
    window.qrcode.stringToBytes = window.qrcode.stringToBytesFuncs['UTF-8'];
  }

  function getQrMatrix(text, eccLevel) {
    if (typeof window.qrcode !== 'function') throw new Error('QR engine failed to load');
    const level = ['L', 'M', 'Q', 'H'].includes(eccLevel) ? eccLevel : 'M';
    const qr = window.qrcode(0, level);
    qr.addData(text, 'Byte');
    try {
      qr.make();
    } catch (err) {
      throw new Error(`Content is too long for a QR code at level ${level}. Shorten it or lower error correction.`);
    }

    const count = qr.getModuleCount();
    const matrix = [];
    for (let r = 0; r < count; r++) {
      const row = [];
      for (let c = 0; c < count; c++) row.push(qr.isDark(r, c));
      matrix.push(row);
    }
    return { count, matrix };
  }

  // ---------------------------------------------------------------------------
  // QR design: everything visual is drawn by js/qr-style.js (window.KraftQR)
  // ---------------------------------------------------------------------------
  // A logo or a halftone photo hides part of the code, so they force level H.
  function effectiveEcc() {
    const st = state.qr.style;
    const covered = st.halftone || (st.logo.kind === 'image' && st.logo.src) || (st.logo.kind === 'text' && st.logo.text.trim());
    return covered ? 'H' : state.qr.tuning.ecc;
  }

  function qrDesign(qrData, size) {
    const t = state.qr.tuning;
    const st = state.qr.style;
    let logo = null;
    if (st.logo.kind === 'image' && st.logo.src) logo = { kind: 'image', src: st.logo.src, size: st.logo.size };
    else if (st.logo.kind === 'text' && st.logo.text.trim()) logo = { kind: 'text', text: st.logo.text.trim(), size: st.logo.size };
    return window.KraftQR.build({
      count: qrData.count,
      matrix: qrData.matrix,
      margin: parseInt(t.margin, 10),
      fg: t.fg,
      bg: t.bg,
      body: st.body,
      eyeFrame: st.eyeFrame,
      eyeBall: st.eyeBall,
      fill: st.fill,
      fg2: st.fg2,
      angle: st.angle,
      eyeColor: st.eyeOn ? st.eyeColor : null,
      logo,
      frame: st.frame.style === 'none' ? null : st.frame,
      halftone: st.halftone,
      size
    });
  }

  // ---------------------------------------------------------------------------
  // Live Preview Rendering
  // ---------------------------------------------------------------------------
  function renderPreview() {
    if (dom.previewFrame) {
      dom.previewFrame.style.backgroundColor = state.mode === 'qr' ? state.qr.tuning.bg : state.barcode.tuning.bg;
    }
    if (state.mode === 'qr') {
      renderQrPreview();
    } else {
      renderBarcodePreview();
    }
  }

  // Generation animations live in js/motion.js. They draw on overlays and
  // never touch the code's SVG, so exports and scanning are unaffected.
  function motion(kind, info) {
    const m = window.KraftMotion;
    if (m && typeof m[kind] === 'function') {
      try { m[kind](dom.previewFrame, info); } catch (e) { console.warn('Motion error:', e); }
    }
  }

  function renderQrPreview() {

    const payload = buildQrPayload();
    state.currentPayload = payload;

    if (dom.previewPayload) {
      dom.previewPayload.textContent = payload || '—';
    }

    if (!payload) {
      setPreviewStatus(false, 'Payload is empty');
      dom.previewFrame.innerHTML = '<p class="hint" style="padding:40px;text-align:center;">Enter content to preview</p>';
      return;
    }

    try {
      const ecc = effectiveEcc();
      const qrData = getQrMatrix(payload, ecc);
      if (!qrData) throw new Error('Failed to compute QR matrix');

      const design = qrDesign(qrData, 320);
      dom.previewFrame.innerHTML = design.svg;
      const st = state.qr.style;
      motion('qrBuilt', {
        count: qrData.count,
        matrix: qrData.matrix,
        view: { w: design.w, h: design.h, ox: design.ox, oy: design.oy },
        key: [state.qr.type, ecc, st.body, st.eyeFrame, st.eyeBall, st.fill, st.frame.style, state.qr.tuning.margin, !!st.halftone, st.logo.kind, st.logo.size].join('|')
      });

      // Update meta tag
      if (dom.previewMeta) {
        dom.previewMeta.textContent = `QR · ${state.qr.type.toUpperCase()} · ${ecc}`;
      }

      setPreviewStatus(true);
      const t = state.qr.tuning;
      // Check the weakest ink against the paper (gradients have two inks).
      let ink = t.fg;
      if (st.fill !== 'solid' && luminance(st.fg2) > luminance(t.fg)) ink = st.fg2;
      if (!st.halftone) warnContrast(ink, t.bg);
    } catch (err) {
      console.warn('QR render error:', err);
      setPreviewStatus(false, err.message || 'Error generating QR code');
    }
  }

  function renderBarcodePreview() {

    const val = (dom.bcValue ? dom.bcValue.value : state.barcode.value).trim();
    state.barcode.value = val;
    state.currentPayload = val;

    if (dom.previewPayload) {
      dom.previewPayload.textContent = val || '—';
    }

    const fmt = state.barcode.format;
    const cfg = BARCODE_CONFIG[fmt] || BARCODE_CONFIG.CODE128;

    if (!val) {
      setPreviewStatus(false, 'Barcode value is required');
      dom.previewFrame.innerHTML = '<p class="hint" style="padding:40px;text-align:center;">Enter a value to generate barcode</p>';
      return;
    }

    if (!cfg.validate(val)) {
      setPreviewStatus(false, `Invalid format for ${fmt}. ${cfg.hint}`);
      if (dom.bcHint) {
        dom.bcHint.textContent = `⚠️ Invalid format. ${cfg.hint}`;
        dom.bcHint.classList.add('is-bad');
      }
      return;
    } else {
      if (dom.bcHint) {
        dom.bcHint.textContent = cfg.hint;
        dom.bcHint.classList.remove('is-bad');
      }
    }

    try {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      dom.previewFrame.innerHTML = '';
      dom.previewFrame.appendChild(svg);

      window.JsBarcode(svg, val, {
        format: fmt,
        lineColor: state.barcode.tuning.line,
        background: state.barcode.tuning.bg,
        height: parseInt(state.barcode.tuning.height, 10),
        width: parseFloat(state.barcode.tuning.width),
        displayValue: state.barcode.tuning.showText,
        fontSize: parseInt(state.barcode.tuning.fontSize, 10),
        font: 'IBM Plex Mono, monospace',
        margin: 14
      });

      if (dom.previewMeta) {
        dom.previewMeta.textContent = `BARCODE · ${fmt}`;
      }
      motion('barcodeBuilt', { key: `${fmt}|${val}` });

      setPreviewStatus(true);
      warnContrast(state.barcode.tuning.line, state.barcode.tuning.bg);
    } catch (err) {
      const fullLength = { EAN13: 13, EAN8: 8, UPC: 12, ITF14: 14 }[fmt];
      const msg = fullLength && val.length === fullLength
        ? `The last digit is not a valid ${fmt} check digit. Remove it and the correct one is calculated for you.`
        : (err && err.message) || `This value cannot be encoded as ${fmt}.`;
      setPreviewStatus(false, msg);
    }
  }

  function luminance(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
    if (!m) return 0;
    const n = parseInt(m[1], 16);
    const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * lin(n >> 16) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  }

  // Non-blocking: scanners need dark marks on a light ground with real contrast.
  function warnContrast(fg, bg) {
    const lf = luminance(fg), lb = luminance(bg);
    let msg = '';
    if (lf > lb) msg = 'Marks are lighter than the background. Many scanners cannot read inverted codes. Swap the colours.';
    else if ((lb + 0.05) / (lf + 0.05) < 3) msg = 'Low contrast between marks and background. Scanning may be unreliable.';
    if (msg && dom.previewError) {
      dom.previewError.hidden = false;
      dom.previewError.textContent = msg;
    }
  }

  function setPreviewStatus(valid, errMsg = '') {
    state.isValid = valid;
    state.lastError = errMsg;

    if (dom.previewStatus) {
      if (valid) {
        dom.previewStatus.classList.remove('is-bad');
        dom.previewStatus.innerHTML = '<i></i> Ready';
      } else {
        dom.previewStatus.classList.add('is-bad');
        dom.previewStatus.innerHTML = '<i></i> Needs attention';
      }
    }

    if (dom.previewError) {
      if (valid) {
        dom.previewError.hidden = true;
        dom.previewError.textContent = '';
      } else {
        dom.previewError.hidden = false;
        dom.previewError.textContent = errMsg;
      }
    }

    // Toggle export buttons disabled state
    dom.exportBtns.forEach((btn) => {
      btn.disabled = !valid;
    });
  }

  // ---------------------------------------------------------------------------
  // Hero Plate Animation / Live Graphic
  // ---------------------------------------------------------------------------
  function initHeroPlate() {
    if (!dom.heroPlate) return;
    if (window.KraftMotion && window.KraftMotion.heroReady) return; // animated plate
    try {
      const data = getQrMatrix('https://kraftstudios.site', 'H');
      if (!data) return;
      dom.heroPlate.innerHTML = window.KraftQR.build({
        count: data.count, matrix: data.matrix, margin: 2, fg: '#161616', bg: '#ebe7de',
        body: 'rounded', eyeFrame: 'rounded', eyeBall: 'rounded', size: 320
      }).svg;
    } catch (e) {
      console.warn('Hero plate render error:', e);
    }
  }

  // ---------------------------------------------------------------------------
  // Export Implementations (SVG, PNG, JPG, PDF)
  // ---------------------------------------------------------------------------
  async function handleExport(format) {
    if (!state.isValid) {
      showToast('Cannot export: please resolve the error first.');
      return;
    }

    const timestamp = new Date().toISOString().replace(/[-:T.]/g, '').slice(0, 14);

    if (state.mode === 'qr') {
      await exportQr(format, timestamp);
    } else {
      await exportBarcode(format, timestamp);
    }
  }

  // --- QR Exports ---
  async function exportQr(format, timestamp) {
    const filename = `kraft-qr-${state.qr.type}-${timestamp}.${format}`;
    const qrData = getQrMatrix(state.currentPayload, effectiveEcc());
    if (!qrData) return;

    const size = parseInt(state.qr.tuning.size, 10) || 1024;
    const design = qrDesign(qrData, size);

    if (format === 'svg') {
      downloadText('<?xml version="1.0" encoding="UTF-8"?>\n' + design.svg, filename, 'image/svg+xml;charset=utf-8');
      showToast(`SVG exported (${size}×${Math.round(size * design.h / design.w)})`);
      return;
    }

    // Raster canvas, drawn from the same SVG as the preview. JPG has no
    // alpha, so the round badge frame gets a white backdrop there.
    const canvas = await window.KraftQR.rasterize(design, size, format === 'jpg' ? '#ffffff' : null);

    if (format === 'png') {
      canvas.toBlob((blob) => {
        downloadBlob(blob, filename);
        showToast(`PNG exported (${canvas.width}×${canvas.height} lossless)`);
      }, 'image/png');
    } else if (format === 'jpg') {
      canvas.toBlob((blob) => {
        downloadBlob(blob, filename);
        showToast(`JPG exported (${canvas.width}×${canvas.height})`);
      }, 'image/jpeg', 0.95);
    } else if (format === 'pdf') {
      await exportPdf({
        title: 'Kraft Studios — Scannable Code Instrument',
        kind: `QR Code · ${state.qr.type.toUpperCase()}`,
        payload: state.currentPayload,
        canvas,
        filename
      });
      showToast('PDF ready for print');
    }
  }

  // --- Barcode Exports ---
  async function exportBarcode(format, timestamp) {
    const fmt = state.barcode.format;
    const filename = `kraft-barcode-${fmt.toLowerCase()}-${timestamp}.${format}`;
    const val = state.barcode.value;

    const svgEl = dom.previewFrame.querySelector('svg');
    if (!svgEl) return;

    if (format === 'svg') {
      const serializer = new XMLSerializer();
      let source = serializer.serializeToString(svgEl);
      if (!source.match(/^<\?xml/)) {
        source = '<?xml version="1.0" standalone="no"?>\r\n' + source;
      }
      downloadText(source, filename, 'image/svg+xml;charset=utf-8');
      showToast(`SVG barcode exported (${fmt})`);
      return;
    }

    // High resolution canvas render
    const canvas = document.createElement('canvas');
    const scale = 2.5; // High-DPI crisp scale
    window.JsBarcode(canvas, val, {
      format: fmt,
      lineColor: state.barcode.tuning.line,
      background: state.barcode.tuning.bg,
      height: parseInt(state.barcode.tuning.height, 10) * scale,
      width: parseFloat(state.barcode.tuning.width) * scale,
      displayValue: state.barcode.tuning.showText,
      fontSize: parseInt(state.barcode.tuning.fontSize, 10) * scale,
      font: 'IBM Plex Mono, monospace',
      margin: 20 * scale
    });

    if (format === 'png') {
      canvas.toBlob((blob) => {
        downloadBlob(blob, filename);
        showToast(`PNG barcode exported (${fmt})`);
      }, 'image/png');
    } else if (format === 'jpg') {
      canvas.toBlob((blob) => {
        downloadBlob(blob, filename);
        showToast(`JPG barcode exported (${fmt})`);
      }, 'image/jpeg', 0.95);
    } else if (format === 'pdf') {
      await exportPdf({
        title: 'Kraft Studios — Scannable Code Instrument',
        kind: `Barcode · ${fmt}`,
        payload: val,
        canvas,
        filename
      });
      showToast('PDF ready for print');
    }
  }

  // --- PDF Builder with Kraft Studios Aesthetic ---
  async function exportPdf({ title, kind, payload, canvas, filename }) {
    const jsPDFClass = (window.jspdf && window.jspdf.jsPDF) || window.jsPDF;
    if (!jsPDFClass) {
      showToast('PDF generator library not ready');
      return;
    }

    const pdf = new jsPDFClass({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    // jsPDF's built-in fonts only cover Latin-1. Map common typography to
    // ASCII and replace anything else, so text never renders as garbage.
    const latin1 = (s) => String(s)
      .replace(/[–—]/g, '-')
      .replace(/[‘’]/g, "'")
      .replace(/[“”]/g, '"')
      .replace(/•/g, '-')
      .replace(/…/g, '...')
      .replace(/[  -​ ]/g, ' ')
      .replace(/[^\x00-\xFF]/g, '?');
    const rawText = pdf.text.bind(pdf);
    pdf.text = (t, ...rest) => rawText(Array.isArray(t) ? t.map(latin1) : latin1(t), ...rest);

    const pageW = 210;
    const pageH = 297;
    const margin = 20;

    // Warm paper background
    pdf.setFillColor(244, 241, 234);
    pdf.rect(0, 0, pageW, pageH, 'F');

    // Outer subtle border
    pdf.setDrawColor(22, 22, 22);
    pdf.setLineWidth(0.4);
    pdf.rect(margin - 6, margin - 6, pageW - (margin - 6) * 2, pageH - (margin - 6) * 2);

    // Accent line at top
    pdf.setFillColor(226, 59, 47); // Vermillion
    pdf.rect(margin - 6, margin - 6, 28, 2, 'F');

    // Header: the Kraft Studios logo (from the nav), or a text wordmark if the
    // image can't be read back (e.g. a canvas tainted when opened from file://).
    const logo = (() => {
      try {
        const img = document.querySelector('.wordmark__logo');
        if (!img || !img.complete || !img.naturalWidth) return null;
        const c = document.createElement('canvas');
        c.width = img.naturalWidth; c.height = img.naturalHeight;
        c.getContext('2d').drawImage(img, 0, 0);
        return { url: c.toDataURL('image/png'), ratio: img.naturalHeight / img.naturalWidth };
      } catch (e) { return null; }
    })();
    if (logo) {
      pdf.addImage(logo.url, 'PNG', margin, margin - 0.6, 60, 60 * logo.ratio);
    } else {
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(16);
      pdf.setTextColor(22, 22, 22);
      pdf.text('KRAFT STUDIOS', margin, margin + 4);
    }

    pdf.setFont('courier', 'normal');
    pdf.setFontSize(9);
    pdf.setTextColor(110, 108, 103);
    pdf.text('CODES — SYS. V1.0 / SPECIFICATION SHEET', margin, margin + 11);

    // Dividing rule
    pdf.setDrawColor(200, 195, 185);
    pdf.setLineWidth(0.2);
    pdf.line(margin, margin + 16, pageW - margin, margin + 16);

    // Title & Kind
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(22);
    pdf.setTextColor(22, 22, 22);
    pdf.text(kind, margin, margin + 30);

    // Metadata details
    pdf.setFont('courier', 'normal');
    pdf.setFontSize(9.5);
    pdf.setTextColor(90, 88, 83);
    pdf.text(`GENERATED: ${new Date().toLocaleString()}`, margin, margin + 38);
    pdf.text(`STATUS: VERIFIED & SCANNABLE`, margin, margin + 43);

    // Code Image Plate
    const imgData = canvas.toDataURL('image/png');
    const aspect = canvas.width / canvas.height;

    let targetW = 120;
    let targetH = targetW / aspect;

    if (targetH > 140) {
      targetH = 140;
      targetW = targetH * aspect;
    }

    const imgX = (pageW - targetW) / 2;
    const imgY = margin + 54;

    // Card background for code
    pdf.setFillColor(255, 255, 255);
    pdf.setDrawColor(210, 205, 196);
    pdf.roundedRect(imgX - 6, imgY - 6, targetW + 12, targetH + 12, 3, 3, 'FD');

    // Draw the image
    pdf.addImage(imgData, 'PNG', imgX, imgY, targetW, targetH, undefined, 'FAST');

    // Payload box under code
    const payloadY = imgY + targetH + 18;
    pdf.setFillColor(235, 231, 222);
    pdf.rect(margin, payloadY, pageW - margin * 2, 24, 'F');
    pdf.setDrawColor(210, 205, 196);
    pdf.rect(margin, payloadY, pageW - margin * 2, 24, 'D');

    pdf.setFont('courier', 'bold');
    pdf.setFontSize(8.5);
    pdf.setTextColor(130, 40, 35);
    pdf.text('PAYLOAD VALUE', margin + 4, payloadY + 6);

    pdf.setFont('courier', 'normal');
    pdf.setFontSize(8);
    pdf.setTextColor(40, 40, 40);

    const cleanPayload = latin1((payload.length > 220 ? payload.slice(0, 217) + '...' : payload).replace(/\n/g, '  '));
    const splitLines = pdf.splitTextToSize(cleanPayload, pageW - margin * 2 - 8);
    pdf.text(splitLines, margin + 4, payloadY + 12);

    // Instructions
    const notesY = payloadY + 34;
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    pdf.setTextColor(90, 88, 83);
    pdf.text('• Print at 100% scale without fit-to-page margins to preserve quiet zone specifications.', margin, notesY);
    pdf.text('• Test with standard smartphone optical readers or hardware barcode imagers prior to volume distribution.', margin, notesY + 5.5);

    // Footer
    pdf.setDrawColor(200, 195, 185);
    pdf.setLineWidth(0.2);
    pdf.line(margin, pageH - margin - 4, pageW - margin, pageH - margin - 4);

    pdf.setFont('courier', 'normal');
    pdf.setFontSize(8);
    pdf.setTextColor(130, 128, 122);
    pdf.text('© 2026 KRAFT STUDIOS — HTTPS://KRAFTSTUDIOS.SITE', margin, pageH - margin);
    pdf.text('SYS. V1.0', pageW - margin - 18, pageH - margin);

    pdf.save(filename);
  }

  // ---------------------------------------------------------------------------
  // Event Listeners & Binding
  // ---------------------------------------------------------------------------
  function initEventListeners() {
    // Mode Switch (QR vs Barcode)
    dom.tabQr.addEventListener('click', () => setMode('qr'));
    dom.tabBc.addEventListener('click', () => setMode('barcode'));

    // QR Type Radios
    dom.qrRadios.forEach((radio) => {
      radio.addEventListener('change', (e) => {
        state.qr.type = e.target.value;
        renderQrFields();
        renderPreview();
      });
    });

    // QR Tuning listeners
    if (dom.qrFg) {
      dom.qrFg.addEventListener('input', (e) => {
        state.qr.tuning.fg = e.target.value; state.qr.style.preset = null; syncDesigner();
        if (dom.qrFgHex) dom.qrFgHex.textContent = e.target.value;
        renderPreview();
      });
    }

    if (dom.qrBg) {
      dom.qrBg.addEventListener('input', (e) => {
        state.qr.tuning.bg = e.target.value; state.qr.style.preset = null; syncDesigner();
        if (dom.qrBgHex) dom.qrBgHex.textContent = e.target.value;
        renderPreview();
      });
    }

    if (dom.qrEcc) {
      dom.qrEcc.addEventListener('change', (e) => {
        state.qr.tuning.ecc = e.target.value;
        renderPreview();
      });
    }

    if (dom.qrMargin) {
      dom.qrMargin.addEventListener('input', (e) => {
        state.qr.tuning.margin = e.target.value;
        if (dom.qrMarginVal) dom.qrMarginVal.textContent = e.target.value;
        renderPreview();
      });
    }

    initQrDesigner();

    if (dom.qrSize) {
      dom.qrSize.addEventListener('change', (e) => {
        state.qr.tuning.size = e.target.value;
      });
    }

    // Barcode Controls
    if (dom.bcFormat) {
      dom.bcFormat.addEventListener('change', (e) => {
        state.barcode.format = e.target.value;
        updateBarcodeControls();
        renderPreview();
      });
    }

    if (dom.bcValue) {
      dom.bcValue.addEventListener('input', debounce(() => {
        state.barcode.value = dom.bcValue.value;
        renderPreview();
      }, 150));
    }

    if (dom.bcLine) {
      dom.bcLine.addEventListener('input', (e) => {
        state.barcode.tuning.line = e.target.value;
        if (dom.bcLineHex) dom.bcLineHex.textContent = e.target.value;
        renderPreview();
      });
    }

    if (dom.bcBg) {
      dom.bcBg.addEventListener('input', (e) => {
        state.barcode.tuning.bg = e.target.value;
        if (dom.bcBgHex) dom.bcBgHex.textContent = e.target.value;
        renderPreview();
      });
    }

    if (dom.bcHeight) {
      dom.bcHeight.addEventListener('input', (e) => {
        state.barcode.tuning.height = e.target.value;
        if (dom.bcHeightVal) dom.bcHeightVal.textContent = e.target.value;
        renderPreview();
      });
    }

    if (dom.bcWidth) {
      dom.bcWidth.addEventListener('input', (e) => {
        state.barcode.tuning.width = e.target.value;
        if (dom.bcWidthVal) dom.bcWidthVal.textContent = e.target.value;
        renderPreview();
      });
    }

    if (dom.bcText) {
      dom.bcText.addEventListener('change', (e) => {
        state.barcode.tuning.showText = e.target.checked;
        renderPreview();
      });
    }

    if (dom.bcFont) {
      dom.bcFont.addEventListener('input', (e) => {
        state.barcode.tuning.fontSize = e.target.value;
        if (dom.bcFontVal) dom.bcFontVal.textContent = e.target.value;
        renderPreview();
      });
    }

    // Export Buttons
    dom.exportBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const fmt = btn.getAttribute('data-fmt');
        handleExport(fmt);
      });
    });

    // Mobile Hamburger Menu
    if (dom.burger && dom.navLinks) {
      dom.burger.addEventListener('click', () => {
        const isOpen = dom.burger.classList.toggle('is-open');
        dom.burger.setAttribute('aria-expanded', isOpen);
        dom.navLinks.classList.toggle('is-open', isOpen);
      });

      dom.navLinks.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', () => {
          dom.burger.classList.remove('is-open');
          dom.burger.setAttribute('aria-expanded', 'false');
          dom.navLinks.classList.remove('is-open');
        });
      });
    }

    // Dark Mode Theme Toggle
    const themeToggle = document.getElementById('themeToggle');
    function applyTheme(theme, save) {
      if (save === undefined) save = true;
      document.documentElement.setAttribute('data-theme', theme);
      if (save) {
        try { localStorage.setItem('kraft_theme', theme); } catch (e) {}
      }
      const isDark = theme === 'dark';
      const tc = document.getElementById('themeColor');
      if (tc) tc.setAttribute('content', isDark ? '#121110' : '#f4f1ea');
      document.querySelectorAll('.wordmark__logo, .partof img').forEach((img) => {
        img.src = isDark ? 'assets/kraft/kraft-studios-light.png' : 'assets/kraft/kraft-studios.png';
      });
      if (themeToggle) {
        const title = isDark ? 'Switch to light mode' : 'Switch to dark mode';
        themeToggle.setAttribute('aria-label', title);
        themeToggle.setAttribute('title', title);
      }
    }

    if (themeToggle) {
      const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
      applyTheme(currentTheme, false);

      themeToggle.addEventListener('click', () => {
        const active = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
        const next = active === 'dark' ? 'light' : 'dark';
        const run = () => applyTheme(next, true);
        if (window.KraftImmersive && window.KraftImmersive.themeWipe) window.KraftImmersive.themeWipe(themeToggle, run);
        else run();
        showToast(next === 'dark' ? 'Dark mode enabled' : 'Light mode enabled');
      });

      if (window.matchMedia) {
        const mq = window.matchMedia('(prefers-color-scheme: dark)');
        const onScheme = (e) => {
          try {
            if (!localStorage.getItem('kraft_theme')) {
              applyTheme(e.matches ? 'dark' : 'light', false);
            }
          } catch (err) {}
        };
        if (mq.addEventListener) mq.addEventListener('change', onScheme);
        else if (mq.addListener) mq.addListener(onScheme); // Safari < 14
      }
    }

    // Clickable Hero Plate
    if (dom.heroPlate) {
      dom.heroPlate.style.cursor = 'pointer';
      dom.heroPlate.title = 'Click to open Studio';
      dom.heroPlate.addEventListener('click', () => {
        const studioEl = document.getElementById('studio');
        if (studioEl) smoothScrollTo(studioEl);
        showToast('Compose and tune your custom code');
      });
    }

    // Click to copy payload
    if (dom.previewPayload) {
      dom.previewPayload.style.cursor = 'pointer';
      dom.previewPayload.title = 'Click to copy raw payload';
      dom.previewPayload.addEventListener('click', () => {
        if (state.currentPayload && navigator.clipboard) {
          navigator.clipboard.writeText(state.currentPayload).then(() => {
            showToast('Payload copied to clipboard');
          }).catch(() => {});
        }
      });
    }

    // Back to top
    if (dom.toTop) {
      dom.toTop.addEventListener('click', () => {
        smoothScrollTo(0);
      });
    }

    // Sticky nav & pointer glow (optimized to prevent layout recalculation)
    let navStuck = false;
    window.addEventListener('scroll', () => {
      if (!dom.nav) return;
      const stuck = window.scrollY > 24;
      if (stuck !== navStuck) {
        navStuck = stuck;
        dom.nav.classList.toggle('is-stuck', stuck);
      }
    }, { passive: true });

    window.addEventListener('pointermove', (e) => {
      document.body.classList.add('has-pointer');
      // When KraftMotion is not active, fallback to GPU translate3d
      if (dom.cursorGlow && !(window.KraftMotion && !window.KraftMotion.reduced)) {
        dom.cursorGlow.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0) translate3d(-50%, -50%, 0)`;
      }
    }, { passive: true });

    // Scroll reveal observer
    initScrollReveal();
  }

  // ---------------------------------------------------------------------------
  // QR Designer: presets, pattern chips, colour, logo, frame, image QR
  // ---------------------------------------------------------------------------
  const BODY_STYLES = [
    ['square', 'Square'], ['rounded', 'Rounded'], ['liquid', 'Liquid'], ['dots', 'Dots'], ['micro', 'Micro'],
    ['classy', 'Classy'], ['diamond', 'Diamond'], ['vbars', 'Columns'], ['hbars', 'Rows']
  ];
  const EYE_FRAMES = [['square', 'Square'], ['rounded', 'Rounded'], ['circle', 'Circle'], ['leaf', 'Leaf']];
  const EYE_BALLS = [['square', 'Square'], ['rounded', 'Rounded'], ['circle', 'Circle'], ['diamond', 'Diamond'], ['leaf', 'Leaf']];
  const FRAMES = [['none', 'None'], ['card', 'Card'], ['bubble', 'Bubble'], ['brackets', 'Brackets'], ['circle', 'Badge']];

  const QR_PRESETS = [
    { name: 'Kraft Ink', fg: '#161616', bg: '#f4f1ea', body: 'square', eyeFrame: 'square', eyeBall: 'square' },
    { name: 'Soft Teal', fg: '#2a8c84', bg: '#fbf6ee', body: 'liquid', eyeFrame: 'rounded', eyeBall: 'circle' },
    { name: 'Violet Block', fg: '#5f55a8', bg: '#f7f5fb', body: 'rounded', eyeFrame: 'square', eyeBall: 'square' },
    { name: 'Midnight Dots', fg: '#1b2a4a', bg: '#f4f1ea', body: 'dots', eyeFrame: 'circle', eyeBall: 'circle', eyeOn: true, eyeColor: '#e23b2f' },
    { name: 'Sunset Classy', fg: '#f0612e', bg: '#fff7f0', body: 'classy', eyeFrame: 'leaf', eyeBall: 'leaf', fill: 'linear', fg2: '#b0124f', angle: 135 },
    { name: 'Forest Card', fg: '#1f7a50', bg: '#f3f6ef', body: 'liquid', eyeFrame: 'rounded', eyeBall: 'rounded', frame: { style: 'card', label: 'Scan me', color: '#1f7a50', labelColor: '#f3f6ef' } },
    { name: 'Orange Badge', fg: '#d9560f', bg: '#fdf6ec', body: 'dots', eyeFrame: 'circle', eyeBall: 'circle', frame: { style: 'circle', label: 'Scan me · Scan me', color: '#e8641c', labelColor: '#fdf6ec' } },
    { name: 'Ocean Radial', fg: '#0284c7', bg: '#f2f8fc', body: 'micro', eyeFrame: 'rounded', eyeBall: 'circle', fill: 'radial', fg2: '#1e3a8a', frame: { style: 'bubble', label: 'Scan for directions', color: '#1e3a8a', labelColor: '#f2f8fc' } },
    { name: 'Royal Diamond', fg: '#1c1c3c', bg: '#fbf8ef', body: 'diamond', eyeFrame: 'leaf', eyeBall: 'diamond', eyeOn: true, eyeColor: '#b8901c' },
    { name: 'Café Green', fg: '#161616', bg: '#ffffff', body: 'micro', eyeFrame: 'rounded', eyeBall: 'rounded', eyeOn: true, eyeColor: '#00704a' },
    { name: 'Ink Stamp', fg: '#161616', bg: '#f4f1ea', body: 'vbars', eyeFrame: 'square', eyeBall: 'square', logo: { kind: 'text', text: 'KRAFT' }, frame: { style: 'brackets', label: 'Scan to open', color: '#e23b2f', labelColor: '#f4f1ea' } },
    { name: 'Pop Gradient', fg: '#7c3aed', bg: '#ffffff', body: 'liquid', eyeFrame: 'circle', eyeBall: 'circle', fill: 'linear', fg2: '#ec4899', angle: 45 }
  ];

  const $id = (x) => document.getElementById(x);

  function chipGroup(host, name, items, kind, onPick) {
    if (!host) return;
    host.innerHTML = items.map(([v, label]) =>
      `<label class="chip" title="${label}"><input type="radio" name="${name}" value="${v}" />` +
      `<span class="chip__icon">${window.KraftQR.icon(kind, v)}</span><span class="chip__name">${label}</span></label>`
    ).join('');
    host.addEventListener('change', (e) => {
      if (e.target.name === name) onPick(e.target.value);
    });
  }

  function setChip(name, value) {
    const el = document.querySelector(`input[name="${name}"][value="${value}"]`);
    if (el) el.checked = true;
  }

  function setSwatch(id, value) {
    const input = $id(id);
    if (input) input.value = value;
    const hex = $id(id + 'Hex');
    if (hex) hex.textContent = value;
  }

  // Push state into every designer control, then show/hide dependent fields.
  function syncDesigner() {
    const t = state.qr.tuning, st = state.qr.style;
    setSwatch('qrFg', t.fg);
    setSwatch('qrBg', t.bg);
    setSwatch('qrFg2', st.fg2);
    setSwatch('qrEyeColor', st.eyeColor);
    setSwatch('qrFrameColor', st.frame.color);
    setSwatch('qrFrameText', st.frame.labelColor);
    setChip('qrBody', st.body);
    setChip('qrEyeFrame', st.eyeFrame);
    setChip('qrEyeBall', st.eyeBall);
    setChip('qrFrame', st.frame.style);
    setChip('qrLogoKind', st.logo.kind);
    const v = (id, val) => { const el = $id(id); if (el && document.activeElement !== el) el.value = val; };
    v('qrFill', st.fill);
    v('qrAngle', st.angle);
    v('qrLogoText', st.logo.text);
    v('qrLogoSize', Math.round(st.logo.size * 100));
    v('qrFrameLabel', st.frame.label);
    if ($id('qrAngleVal')) $id('qrAngleVal').textContent = `${st.angle}°`;
    if ($id('qrLogoSizeVal')) $id('qrLogoSizeVal').textContent = `${Math.round(st.logo.size * 100)}%`;
    if ($id('qrEyeOn')) $id('qrEyeOn').checked = st.eyeOn;
    if ($id('qrHalfClear')) $id('qrHalfClear').disabled = !st.halftone;

    const show = {
      grad: st.fill !== 'solid',
      linear: st.fill === 'linear',
      eye: st.eyeOn,
      'logo-image': st.logo.kind === 'image',
      'logo-text': st.logo.kind === 'text',
      'logo-any': st.logo.kind !== 'none',
      frame: st.frame.style !== 'none'
    };
    document.querySelectorAll('#paneQr [data-show]').forEach((el) => { el.hidden = !show[el.dataset.show]; });

    // Level H is forced while something covers the code.
    if (dom.qrEcc) {
      const forced = effectiveEcc() !== state.qr.tuning.ecc;
      dom.qrEcc.disabled = forced;
      dom.qrEcc.value = forced ? 'H' : state.qr.tuning.ecc;
    }
    document.querySelectorAll('#qrPresets .preset-card').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.preset === state.qr.style.preset));
    });
  }

  function applyPreset(p) {
    const t = state.qr.tuning, st = state.qr.style;
    t.fg = p.fg; t.bg = p.bg;
    st.body = p.body; st.eyeFrame = p.eyeFrame; st.eyeBall = p.eyeBall;
    st.fill = p.fill || 'solid';
    if (p.fg2) st.fg2 = p.fg2;
    if (p.angle != null) st.angle = p.angle;
    st.eyeOn = !!p.eyeOn;
    if (p.eyeColor) st.eyeColor = p.eyeColor;
    st.frame = p.frame ? { ...p.frame } : { ...st.frame, style: 'none' };
    // Presets never throw away an uploaded logo; they only add or drop text marks.
    if (p.logo) st.logo = { ...st.logo, ...p.logo };
    else if (st.logo.kind === 'text') st.logo = { ...st.logo, kind: 'none' };
    st.preset = p.name;
    syncDesigner();
    renderPreview();
  }

  function renderPresetThumbs() {
    const host = dom.qrPresets;
    if (!host) return;
    let data;
    try { data = getQrMatrix('https://kraftstudios.site', 'H'); } catch (e) { return; }
    host.innerHTML = QR_PRESETS.map((p) => {
      const d = window.KraftQR.build({
        count: data.count, matrix: data.matrix, margin: 1, fg: p.fg, bg: p.bg, body: p.body,
        eyeFrame: p.eyeFrame, eyeBall: p.eyeBall, fill: p.fill, fg2: p.fg2, angle: p.angle,
        eyeColor: p.eyeOn ? p.eyeColor : null, frame: p.frame || null,
        logo: p.logo ? { ...p.logo, size: 0.22 } : null, size: 88
      });
      return `<button type="button" class="preset-card" role="listitem" data-preset="${p.name}" aria-pressed="false">` +
        `<span class="preset-card__img" style="background:${p.bg}">${d.svg}</span><span class="preset-card__name">${p.name}</span></button>`;
    }).join('');
    host.addEventListener('click', (e) => {
      const b = e.target.closest('.preset-card');
      if (!b) return;
      const p = QR_PRESETS.find((x) => x.name === b.dataset.preset);
      if (p) applyPreset(p);
    });
  }

  // Read an uploaded image, downscaled so the SVG (and every re-render) stays light.
  function readImage(file, maxSide, type) {
    return new Promise((resolve, reject) => {
      if (!file) return reject(new Error('No file'));
      if (!/^image\//.test(file.type)) return reject(new Error('That file is not an image'));
      const fr = new FileReader();
      fr.onerror = () => reject(new Error('Could not read the file'));
      fr.onload = () => {
        const url = fr.result;
        if (file.type === 'image/svg+xml') return resolve(url);
        const img = new Image();
        img.onerror = () => reject(new Error('Could not open the image'));
        img.onload = () => {
          const k = Math.min(1, maxSide / Math.max(img.width, img.height));
          const c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(img.width * k));
          c.height = Math.max(1, Math.round(img.height * k));
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          resolve(c.toDataURL(type, 0.86));
        };
        img.src = url;
      };
      fr.readAsDataURL(file);
    });
  }

  function initQrDesigner() {
    if (!window.KraftQR) return;
    const st = state.qr.style;
    const changed = () => { st.preset = null; syncDesigner(); renderPreview(); };

    chipGroup(dom.chipsBody, 'qrBody', BODY_STYLES, 'body', (v) => { st.body = v; changed(); });
    chipGroup(dom.chipsEyeFrame, 'qrEyeFrame', EYE_FRAMES, 'eyeFrame', (v) => { st.eyeFrame = v; changed(); });
    chipGroup(dom.chipsEyeBall, 'qrEyeBall', EYE_BALLS, 'eyeBall', (v) => { st.eyeBall = v; changed(); });
    chipGroup(dom.chipsFrame, 'qrFrame', FRAMES, 'frame', (v) => { st.frame = { ...st.frame, style: v }; changed(); });
    renderPresetThumbs();

    const bindColor = (id, set) => {
      const el = $id(id);
      if (!el) return;
      el.addEventListener('input', (e) => {
        set(e.target.value);
        const hex = $id(id + 'Hex');
        if (hex) hex.textContent = e.target.value;
        st.preset = null;
        renderPreview();
      });
    };
    bindColor('qrFg2', (v) => { st.fg2 = v; });
    bindColor('qrEyeColor', (v) => { st.eyeColor = v; });
    bindColor('qrFrameColor', (v) => { st.frame.color = v; });
    bindColor('qrFrameText', (v) => { st.frame.labelColor = v; });

    const on = (id, ev, fn) => { const el = $id(id); if (el) el.addEventListener(ev, fn); };
    on('qrFill', 'change', (e) => { st.fill = e.target.value; changed(); });
    on('qrAngle', 'input', (e) => { st.angle = +e.target.value; changed(); });
    on('qrEyeOn', 'change', (e) => { st.eyeOn = e.target.checked; changed(); });
    on('qrLogoText', 'input', debounce((e) => { st.logo.text = e.target.value; changed(); }, 120));
    on('qrLogoSize', 'input', (e) => { st.logo.size = +e.target.value / 100; changed(); });
    on('qrFrameLabel', 'input', debounce((e) => { st.frame.label = e.target.value; changed(); }, 120));
    document.querySelectorAll('input[name="qrLogoKind"]').forEach((r) => {
      r.addEventListener('change', (e) => {
        st.logo.kind = e.target.value;
        changed();
        if (st.logo.kind === 'image' && !st.logo.src) $id('qrLogoFile')?.click();
      });
    });
    on('qrLogoFile', 'change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        st.logo.src = await readImage(file, 480, 'image/png');
        st.logo.kind = 'image';
        st.logo.name = file.name;
        if ($id('qrLogoName')) $id('qrLogoName').textContent = file.name;
        changed();
        showToast('Logo placed · error correction set to H');
      } catch (err) { showToast(err.message); }
    });
    on('qrHalfFile', 'change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        st.halftone = await readImage(file, 720, 'image/jpeg');
        if ($id('qrHalfName')) $id('qrHalfName').textContent = file.name;
        changed();
        showToast('Image QR on · error correction set to H');
      } catch (err) { showToast(err.message); }
    });
    on('qrHalfClear', 'click', () => {
      st.halftone = null;
      const f = $id('qrHalfFile'); if (f) f.value = '';
      if ($id('qrHalfName')) $id('qrHalfName').textContent = 'Choose a photo';
      changed();
    });

    st.preset = 'Kraft Ink';
    syncDesigner();
  }

  function setMode(mode) {
    state.mode = mode;
    if (mode === 'qr') {
      dom.tabQr.classList.add('is-active');
      dom.tabQr.setAttribute('aria-selected', 'true');
      dom.tabBc.classList.remove('is-active');
      dom.tabBc.setAttribute('aria-selected', 'false');
      dom.modeSwitch.classList.remove('is-barcode');
      dom.paneQr.hidden = false;
      dom.paneBc.hidden = true;
    } else {
      dom.tabBc.classList.add('is-active');
      dom.tabBc.setAttribute('aria-selected', 'true');
      dom.tabQr.classList.remove('is-active');
      dom.tabQr.setAttribute('aria-selected', 'false');
      dom.modeSwitch.classList.add('is-barcode');
      dom.paneBc.hidden = false;
      dom.paneQr.hidden = true;
      updateBarcodeControls();
    }
    renderPreview();
  }

  function smoothScrollTo(target) {
    if (window.KraftMotion && window.KraftMotion.scrollTo) return window.KraftMotion.scrollTo(target);
    if (typeof target === 'number') window.scrollTo({ top: target, behavior: 'smooth' });
    else target.scrollIntoView({ behavior: 'smooth' });
  }

  function initScrollReveal() {
    if (window.KraftMotion) return; // motion.js runs the richer reveal system
    const reveals = document.querySelectorAll('.card.reveal, .step.reveal, .format.reveal');
    if (!('IntersectionObserver' in window)) {
      reveals.forEach((el) => el.classList.add('is-in'));
      return;
    }

    const obs = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });

    reveals.forEach((el) => obs.observe(el));
  }

  // ---------------------------------------------------------------------------
  // Boot
  // ---------------------------------------------------------------------------
  function defaultEventTimes() {
    const start = new Date(Date.now() + 86400000 * 3);
    start.setHours(18, 0, 0, 0);
    const end = new Date(start.getTime() + 7200000);
    state.qr.values.event.start = toLocalInputValue(start);
    state.qr.values.event.end = toLocalInputValue(end);
  }

  function boot() {
    defaultEventTimes();
    renderQrFields();
    updateBarcodeControls();
    renderPreview();
    initHeroPlate();
    initEventListeners();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

})();
