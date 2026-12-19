/* =========================================================
   K-Pop Fan Studio — app.js
   100% client-side · zero server · zero uploads
   Tools (4 independent tabs, URL hash routed):
     1) Concert LED Sign (#led, default)
     2) Korean Fan Letter Generator (#letter)
     3) Photocard Deco (Canvas) (#photocard)
     4) Bias Color & Hangul Name Lockscreen (Canvas) (#lockscreen)
   ========================================================= */
(function () {
  'use strict';

  /* =====================================================
     CONFIG · UTILITIES
     ===================================================== */
  const CFG = Object.assign(
    { kofiUrl: '', goalLabel: 'Keep K-Pop Fan Studio 100% Free & Ad-Free' },
    window.KPOP_FAN_STUDIO_CONFIG || {}
  );

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  const KO_FONT = '"Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans CJK KR", "Nanum Gothic", sans-serif';
  const UI_FONT = 'Inter, "Segoe UI", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif';

  /* ---------- curated fandom-inspired color palettes (no trademarks) ---------- */
  const FANDOM_THEMES = [
    { name: 'Bora Violet', primary: '#7B2CBF', accent: '#C77DFF' },
    { name: 'Pink & Noir', primary: '#FF2D78', accent: '#121218' },
    { name: 'Rose & Serenity', primary: '#F7CAC9', accent: '#92A8D1' },
    { name: 'Neo Mint', primary: '#00E5A8', accent: '#0F172A' },
    { name: 'Sapphire Blue', primary: '#2563EB', accent: '#93C5FD' },
    { name: 'Ruby Red', primary: '#E11D48', accent: '#FB7185' },
    { name: 'Coral Sunset', primary: '#FF6F61', accent: '#FFB86B' },
    { name: 'Pastel Lilac', primary: '#D8B4FE', accent: '#FBCFE8' },
    { name: 'Emerald Glow', primary: '#10B981', accent: '#6EE7B7' },
    { name: 'Midnight Silver', primary: '#1F2937', accent: '#CBD5E1' },
    { name: 'Warm Peach', primary: '#FDBA74', accent: '#FB7185' },
    { name: 'Starlight Gold', primary: '#F59E0B', accent: '#1E1B4B' }
  ];

  /* ---------- free Korean + English font styles (Google Fonts, with fallbacks) ---------- */
  const FONT_STYLES = [
    { id: 'noto', label: 'Noto Sans', sample: 'Aa Noto', stack: '"Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans CJK KR", sans-serif', weight: 900 },
    { id: 'jua', label: 'Jua', sample: 'Aa Jua', stack: '"Jua", "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif', weight: 400 },
    { id: 'pen', label: 'Nanum Pen', sample: 'Aa Pen', stack: '"Nanum Pen Script", "Noto Sans KR", "Apple SD Gothic Neo", cursive', weight: 400 },
    { id: 'black', label: 'Black Han', sample: 'Aa Black', stack: '"Black Han Sans", "Noto Sans KR", "Apple SD Gothic Neo", sans-serif', weight: 400 },
    { id: 'batang', label: 'Gowun Batang', sample: 'Aa Batang', stack: '"Gowun Batang", "Noto Serif KR", "Apple SD Gothic Neo", serif', weight: 700 }
  ];
  function fontStyle(id) {
    return FONT_STYLES.find((f) => f.id === id) || FONT_STYLES[0];
  }

  /* re-render callbacks that run once web fonts finish loading */
  const fontRerenders = [];
  let fontsLoadedOnce = false;
  function allFontsLoad() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    const jobs = [];
    FONT_STYLES.forEach((f) => {
      const family = f.stack.split(',')[0];
      jobs.push(document.fonts.load('400 24px ' + family, '가나다 ABC 사랑해 123').catch(() => {}));
      jobs.push(document.fonts.load('700 24px ' + family, '가나다 ABC 사랑해 123').catch(() => {}));
    });
    return Promise.all(jobs).catch(() => {}).then(() => document.fonts.ready || Promise.resolve());
  }
  function afterFontsLoaded(callback) {
    if (!document.fonts || !document.fonts.ready) { callback(); return; }
    const run = () => { try { callback(); } catch (e) { /* ignore */ } };
    if (fontsLoadedOnce) { run(); return; }
    allFontsLoad().then(() => { fontsLoadedOnce = true; run(); });
  }
  function refreshFonts() {
    afterFontsLoaded(() => { fontRerenders.forEach((fn) => { try { fn(); } catch (e) { /* ignore */ } }); });
  }

  function buildThemeButtons(container, onPick) {
    if (!container) return [];
    container.innerHTML = '';
    const buttons = FANDOM_THEMES.map((t, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'theme-chip';
      btn.style.setProperty('--a', t.primary);
      btn.style.setProperty('--b', t.accent);
      btn.dataset.primary = t.primary;
      btn.dataset.accent = t.accent;
      btn.dataset.themeIndex = String(i);
      btn.setAttribute('aria-pressed', 'false');
      btn.innerHTML = '<span class="theme-swatch" aria-hidden="true"></span><span>' + escapeHtml(t.name) + '</span>';
      btn.addEventListener('click', () => onPick(t, btn));
      container.appendChild(btn);
      return btn;
    });
    return buttons;
  }

  function buildDesignButtons(container, onPick, activeId) {
    if (!container) return [];
    container.innerHTML = '';
    return LS_DESIGNS.map((d) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'design-chip';
      btn.dataset.design = d.id;
      btn.setAttribute('aria-pressed', d.id === activeId ? 'true' : 'false');
      if (d.id === activeId) btn.classList.add('is-active');
      btn.textContent = d.label;
      btn.addEventListener('click', () => onPick(d, btn));
      container.appendChild(btn);
      return btn;
    });
  }

  function buildFontButtons(container, onPick, activeId) {
    if (!container) return [];
    container.innerHTML = '';
    const buttons = FONT_STYLES.map((f) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'font-chip';
      btn.dataset.font = f.id;
      btn.setAttribute('aria-pressed', f.id === activeId ? 'true' : 'false');
      if (f.id === activeId) btn.classList.add('is-active');
      btn.textContent = f.sample;
      btn.title = f.label;
      btn.addEventListener('click', () => onPick(f, btn));
      container.appendChild(btn);
      return btn;
    });
    return buttons;
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  /* ---------- toast ---------- */
  let toastTimer = null;
  function showToast(msg) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    el.style.animation = 'none';
    void el.offsetWidth;
    el.style.animation = '';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 2800);
  }

  /* ---------- clipboard ---------- */
  function legacyCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) { /* ignore */ }
    document.body.removeChild(ta);
  }
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(() => { legacyCopy(text); });
    }
    legacyCopy(text);
    return Promise.resolve();
  }

  /* ---------- canvas helpers ---------- */
  function roundRectPath(ctx, x, y, w, h, r) {
    const rad = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.arcTo(x + w, y, x + w, y + rad, rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.arcTo(x + w, y + h, x + w - rad, y + h, rad);
    ctx.lineTo(x + rad, y + h);
    ctx.arcTo(x, y + h, x, y + h - rad, rad);
    ctx.lineTo(x, y + rad);
    ctx.arcTo(x, y, x + rad, y, rad);
    ctx.closePath();
  }

  function drawSparkle(ctx, x, y, size, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const ang = (Math.PI / 4) * i - Math.PI / 2;
      const rad = i % 2 === 0 ? size : size * 0.26;
      const px = Math.cos(ang) * rad;
      const py = Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  }

  function star5Path(ctx, cx, cy, rOuter, rInner, rot) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = (Math.PI / 5) * i - Math.PI / 2 + (rot || 0);
      const rad = i % 2 === 0 ? rOuter : rInner;
      const px = cx + Math.cos(ang) * rad;
      const py = cy + Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function heartPath(ctx, x, y, s) {
    ctx.beginPath();
    ctx.moveTo(x, y + s * 0.95);
    ctx.bezierCurveTo(x - s * 1.25, y + s * 0.15, x - s * 1.05, y - s * 0.85, x, y - s * 0.28);
    ctx.bezierCurveTo(x + s * 1.05, y - s * 0.85, x + s * 1.25, y + s * 0.15, x, y + s * 0.95);
    ctx.closePath();
  }

  function fitFont(ctx, text, maxSize, maxWidth, weight, family) {
    let size = maxSize;
    while (size > 14) {
      ctx.font = weight + ' ' + size + 'px ' + family;
      if (ctx.measureText(text).width <= maxWidth) break;
      size -= 2;
    }
    ctx.font = weight + ' ' + size + 'px ' + family;
    return size;
  }

  function hexToRgba(hex, alpha) {
    const h = String(hex || '#ffffff').replace('#', '');
    const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
    const n = parseInt(full, 16);
    if (isNaN(n)) return 'rgba(255,255,255,' + alpha + ')';
    const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
  }

  function hexLuminance(hex) {
    const h = String(hex || '#ffffff').replace('#', '');
    const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
    const n = parseInt(full, 16);
    if (isNaN(n)) return 1;
    const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  function readableAccent(primary, accent) {
    return hexLuminance(primary) > 0.68 ? accent : primary;
  }

  /* ---------- color + deterministic randomness helpers (wallpaper designs) ---------- */
  function hexToRgbTriplet(hex) {
    const h = String(hex || '#ffffff').replace('#', '');
    const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
    const n = parseInt(full, 16);
    if (isNaN(n)) return [255, 255, 255];
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgbToHex(r, g, b) {
    const c = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
    return '#' + c(r) + c(g) + c(b);
  }
  function mixColor(a, b, t) {
    const A = hexToRgbTriplet(a), B = hexToRgbTriplet(b);
    const k = Math.max(0, Math.min(1, t == null ? 0.5 : t));
    return rgbToHex(A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k, A[2] + (B[2] - A[2]) * k);
  }
  function hexToHsl(hex) {
    const rgb = hexToRgbTriplet(hex).map((v) => v / 255);
    const r = rgb[0], g = rgb[1], b = rgb[2];
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0; const l = (max + min) / 2; let s = 0;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0));
      else if (max === g) h = ((b - r) / d + 2);
      else h = ((r - g) / d + 4);
      h *= 60;
    }
    return { h: h, s: s * 100, l: l * 100 };
  }
  function hslCss(h, s, l, a) {
    return 'hsla(' + (((h % 360) + 360) % 360).toFixed(0) + ',' + s + '%,' + l + '%,' + (a == null ? 1 : a) + ')';
  }
  function seededRandom(seed) {
    let t = seed >>> 0;
    return function () {
      t += 0x6D2B79F5;
      let r = Math.imul(t ^ (t >>> 15), 1 | t);
      r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }

  function downloadCanvasPng(canvas, filename, okMessage, failMessage) {
    if (!canvas.toBlob) { showToast(failMessage || 'Could not export PNG.'); return; }
    canvas.toBlob((blob) => {
      if (!blob) { showToast(failMessage || 'Could not export PNG.'); return; }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      showToast(okMessage || 'PNG saved! Check your downloads ✨');
    }, 'image/png');
  }

  /* =====================================================
     TABS + URL HASH ROUTING (#led / #letter / #photocard / #lockscreen)
     ===================================================== */
  function initTabs() {
    const tabs = $$('.tabbar .tab');
    const panels = $$('.tab-panel');
    const tabNames = tabs.map((t) => t.dataset.tab);
    const DEFAULT_TAB = tabNames.indexOf('led') >= 0 ? 'led' : tabNames[0];

    function tabFromHash() {
      const raw = String(location.hash || '').replace(/^#/, '').toLowerCase();
      return tabNames.indexOf(raw) >= 0 ? raw : null;
    }

    function activate(name, focus, syncHash) {
      if (tabNames.indexOf(name) < 0) name = DEFAULT_TAB;
      tabs.forEach((t) => {
        const on = t.dataset.tab === name;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        if (on && focus) t.focus();
      });
      panels.forEach((p) => {
        const on = p.dataset.panel === name;
        p.classList.toggle('is-active', on);
        p.hidden = !on;
      });
      // Keep the address bar in step with the active tab. history.replaceState never
      // reloads the page, adds no history entry, and GoatCounter's count.js only counts
      // page loads (no hashchange/pushState listener), so there is no extra pageview.
      if (syncHash) {
        const next = '#' + name;
        if (location.hash !== next) {
          try {
            history.replaceState(null, '', location.pathname + location.search + next);
          } catch (e) { /* the tab still switches even if the URL cannot be updated */ }
        }
      }
      window.dispatchEvent(new Event('resize'));
    }

    tabs.forEach((t, idx) => {
      t.addEventListener('click', () => activate(t.dataset.tab, false, true));
      t.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          const next = (idx + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
          activate(tabs[next].dataset.tab, true, true);
        } else if (e.key === 'Home') {
          e.preventDefault(); activate(tabs[0].dataset.tab, true, true);
        } else if (e.key === 'End') {
          e.preventDefault(); activate(tabs[tabs.length - 1].dataset.tab, true, true);
        }
      });
    });

    // Deep links: /#led, /#letter, /#photocard, /#lockscreen open that tab right away;
    // no hash (or an unknown one, like the #main skip link) falls back to the default LED tab.
    activate(tabFromHash() || DEFAULT_TAB, false, false);

    // Follow hash edits made outside the tab bar (pasted URL, back/forward, in-page links).
    window.addEventListener('hashchange', () => {
      const name = tabFromHash();
      if (name) activate(name, false, false);
    });
  }

  /* =====================================================
     KO-FI SUPPORT
     ===================================================== */
  function initKofi() {
    const modal = $('#kofiModal');
    if (!modal) return;
    const goal = CFG.goalLabel || '';
    $$('[data-kofi-goal]').forEach((el) => { el.textContent = goal; });
    const url = String(CFG.kofiUrl || '').trim();

    function openKofi() {
      if (url) { window.open(url, '_blank', 'noopener'); return; }
      modal.hidden = false;
      const closeBtn = $('.modal-close', modal);
      if (closeBtn) closeBtn.focus();
    }
    function closeModal() { modal.hidden = true; }

    $$('[data-kofi-trigger]').forEach((btn) => btn.addEventListener('click', openKofi));
    $$('[data-kofi-close]', modal).forEach((el) => el.addEventListener('click', closeModal));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !modal.hidden) closeModal();
    });
    const copyBtn = $('#kofiCopyEmail');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        copyText('koreansumilim@gmail.com');
        showToast('Email copied: koreansumilim@gmail.com');
      });
    }
    const footerCopyBtn = $('#footerCopyEmail');
    if (footerCopyBtn) {
      footerCopyBtn.addEventListener('click', () => {
        copyText('koreansumilim@gmail.com');
        showToast('Email copied: koreansumilim@gmail.com');
      });
    }
    const yearEl = $('#year');
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());
  }

  /* =====================================================
     SHARE (header 🔗 Share button)
     ===================================================== */
  function initShare() {
    const btn = $('#shareBtn');
    if (!btn) return;
    const shareUrl = 'https://seoullocallab.github.io/kpop-fan-studio/';
    const shareTitle = 'K-Pop Fan Studio — Free Photocard Deco, LED & Hangul Lockscreen';
    const shareText = 'Free online K-Pop photocard deco, concert LED sign & Hangul lockscreen maker (no app, 100% private!)';
    function copyShareLink() {
      copyText(shareUrl);
      showToast('Studio link copied! Share with your fandom 💜');
    }
    btn.addEventListener('click', () => {
      if (navigator.share) {
        let p;
        try {
          p = navigator.share({ title: shareTitle, text: shareText, url: shareUrl });
        } catch (err) {
          copyShareLink();
          return;
        }
        if (p && typeof p.then === 'function') {
          p.then(() => { showToast('Thanks for sharing K-Pop Fan Studio 💜'); })
            .catch(() => { copyShareLink(); });
        } else {
          showToast('Thanks for sharing K-Pop Fan Studio 💜');
        }
        return;
      }
      copyShareLink();
    });
  }

  /* =====================================================
     TOOL 1 — PHOTOCARD DECO
     ===================================================== */
  const PC_W = 880;
  const PC_H = 1360;
  const PC_FRAMES = {
    holographic: { label: 'Holographic', rect: { x: 48, y: 48, w: PC_W - 96, h: PC_H - 96 }, radius: 26 },
    chrome: { label: 'Y2K Chrome', rect: { x: 48, y: 48, w: PC_W - 96, h: PC_H - 96 }, radius: 24 },
    pastel: { label: 'Pastel Sparkle', rect: { x: 46, y: 46, w: PC_W - 92, h: PC_H - 92 }, radius: 30 },
    birthday: { label: 'Birthday Cafe', rect: { x: 46, y: 46, w: PC_W - 92, h: PC_H - 92 }, radius: 22 },
    polaroid: { label: 'Polaroid', rect: { x: 54, y: 54, w: PC_W - 108, h: 1030 }, radius: 8 }
  };
  const PC_PHRASES = ['오늘도 내 최애', '빛나는 너', '사랑해', '생일 축하해', '평생 응원해'];
  const PC_STICKER_ORDER = ['heart', 'star', 'ribbon', 'crown', 'sparkles', 'wings', 'butterfly', 'cherry', 'catears', 'moon', 'music', 'clover'];
  const PC_STICKER_SIZE = { heart: 92, star: 96, ribbon: 124, crown: 112, sparkles: 124, wings: 148, butterfly: 132, cherry: 118, catears: 128, moon: 112, music: 112, clover: 108 };
  const PC_STICKER_DEFAULT = {
    heart: { x: 0.145, y: 0.175, rot: -0.14 },
    star: { x: 0.855, y: 0.155, rot: 0.12 },
    ribbon: { x: 0.165, y: 0.70, rot: -0.1 },
    crown: { x: 0.5, y: 0.168, rot: 0 },
    sparkles: { x: 0.83, y: 0.745, rot: 0 },
    wings: { x: 0.5, y: 0.655, rot: 0 },
    butterfly: { x: 0.15, y: 0.44, rot: -0.08 },
    cherry: { x: 0.85, y: 0.44, rot: 0.09 },
    catears: { x: 0.5, y: 0.30, rot: 0 },
    moon: { x: 0.85, y: 0.58, rot: 0.1 },
    music: { x: 0.15, y: 0.58, rot: -0.08 },
    clover: { x: 0.5, y: 0.44, rot: 0 }
  };

  function initPhotocard() {
    const canvas = $('#pcCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dropzone = $('#pcDropzone');
    const fileInput = $('#pcFileInput');
    const loadedBox = $('#pcLoaded');
    const fileNameEl = $('#pcFileName');
    const zoomInput = $('#pcZoom');
    const zoomVal = $('#pcZoomVal');

    const state = {
      img: null, imgUrl: '', imgName: '',
      zoom: 1, panX: 0, panY: 0,
      frame: 'holographic',
      photoShape: 'rect',
      shapeX: 0.5, shapeY: 0.5, shapeSize: 88, shapeMode: 'photo',
      bgPreset: 'aurora', photoActive: false,
      stickers: {},
      pos: {},
      phrase: null,
      primary: FANDOM_THEMES[0].primary,
      accent: FANDOM_THEMES[0].accent,
      fontId: 'jua'
    };
    PC_STICKER_ORDER.forEach((t) => {
      state.stickers[t] = false;
      state.pos[t] = Object.assign({}, PC_STICKER_DEFAULT[t]);
    });

    // a sparkle-friendly accent (near-black accents are swapped for the primary shade)
    function accentSpark() {
      return hexLuminance(state.accent) < 0.34 ? state.primary : state.accent;
    }

    // photo shape box — Rectangle fills the whole inner photo area edge-to-edge;
    // Rounded / Circle / Heart are movable, resizable cutouts floating over the preset background.
    function shapeBox(r) {
      const shape = state.photoShape || 'rect';
      if (shape === 'rect') return { x: r.x, y: r.y, w: r.w, h: r.h };
      const size = Math.max(0.5, Math.min(1.15, (state.shapeSize || 88) / 100));
      const cx = r.x + r.w * state.shapeX;
      const cy = r.y + r.h * state.shapeY;
      if (shape === 'rounded') {
        const w = r.w * size, h = r.h * size;
        return { x: cx - w / 2, y: cy - h / 2, w: w, h: h, radius: Math.round(w * 0.085), cx: cx, cy: cy };
      }
      const side = r.w * size;
      if (shape === 'circle') {
        return { x: cx - side / 2, y: cy - side / 2, w: side, h: side, radius: side / 2, cx: cx, cy: cy };
      }
      // heart — drawn around the heartPath anchor; its visual box is ≈1.64s wide × 1.42s tall around (cx, cy)
      const hs = side / 1.64;
      const hh = hs * 1.42;
      return { x: cx - side / 2, y: cy - hh / 2, w: side, h: hh, cx: cx, cy: cy - hs * 0.25, hs: hs };
    }

    function photoShapePath(b) {
      const shape = state.photoShape || 'rect';
      if (shape === 'rounded') {
        roundRectPath(ctx, b.x, b.y, b.w, b.h, b.radius);
      } else if (shape === 'circle') {
        ctx.beginPath();
        ctx.arc(b.x + b.w / 2, b.y + b.h / 2, b.w / 2, 0, Math.PI * 2);
        ctx.closePath();
      } else if (shape === 'heart') {
        heartPath(ctx, b.cx, b.cy, b.hs);
      } else {
        ctx.beginPath();
        ctx.rect(b.x, b.y, b.w, b.h);
        ctx.closePath();
      }
    }

    // The area the photo/shape is laid out on: the inner frame rect normally,
    // or the full card when a shaped cutout floats directly on a full-bleed background.
    function layoutRect() {
      if (state.img && state.photoActive && state.photoShape !== 'rect') {
        return { x: 0, y: 0, w: PC_W, h: PC_H };
      }
      return PC_FRAMES[state.frame].rect;
    }

    function clampPan() {
      if (!state.img) { state.panX = 0; state.panY = 0; return; }
      const b = shapeBox(layoutRect());
      const baseScale = Math.max(b.w / state.img.naturalWidth, b.h / state.img.naturalHeight);
      const dw = state.img.naturalWidth * baseScale * state.zoom;
      const dh = state.img.naturalHeight * baseScale * state.zoom;
      const mx = Math.max(0, (dw - b.w) / 2);
      const my = Math.max(0, (dh - b.h) / 2);
      state.panX = Math.max(-mx, Math.min(mx, state.panX));
      state.panY = Math.max(-my, Math.min(my, state.panY));
    }

    /* ---------- frame base art ---------- */
    function drawFrameBase(f) {
      const r = f.rect;
      if (state.frame === 'holographic') {
        const g = ctx.createLinearGradient(0, 0, PC_W, PC_H);
        g.addColorStop(0, '#ffd6f6'); g.addColorStop(0.18, '#e4ccff'); g.addColorStop(0.36, '#c7ecff');
        g.addColorStop(0.54, '#d4ffe9'); g.addColorStop(0.72, '#fff3bf'); g.addColorStop(0.88, '#ffd0ea'); g.addColorStop(1, '#e2d4ff');
        ctx.fillStyle = g; ctx.fillRect(0, 0, PC_W, PC_H);
        ctx.save(); ctx.translate(PC_W / 2, PC_H / 2); ctx.rotate(-Math.PI / 7);
        [[-760, 70, 0.32], [-560, 26, 0.5], [-330, 110, 0.2], [-40, 22, 0.55], [230, 130, 0.2], [480, 34, 0.45], [640, 60, 0.3]].forEach(([x, w, a]) => {
          ctx.fillStyle = 'rgba(255,255,255,' + a + ')';
          ctx.fillRect(x, -1000, w, 2000);
        });
        ctx.restore();
        // fandom accent tint on the border
        const ag = ctx.createLinearGradient(0, 0, PC_W, PC_H);
        ag.addColorStop(0, hexToRgba(state.primary, 0.26)); ag.addColorStop(1, hexToRgba(state.accent, 0.3));
        ctx.fillStyle = ag; ctx.fillRect(0, 0, PC_W, PC_H);
        ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 5;
        roundRectPath(ctx, 5, 5, PC_W - 10, PC_H - 10, 18); ctx.stroke();
      } else if (state.frame === 'chrome') {
        const g = ctx.createLinearGradient(0, 0, PC_W, PC_H);
        g.addColorStop(0, '#f8fafc'); g.addColorStop(0.1, '#cbd5e1'); g.addColorStop(0.24, '#64748b'); g.addColorStop(0.36, '#e2e8f0');
        g.addColorStop(0.48, '#ffffff'); g.addColorStop(0.6, '#94a3b8'); g.addColorStop(0.74, '#334155'); g.addColorStop(0.88, '#e2e8f0'); g.addColorStop(1, '#f8fafc');
        ctx.fillStyle = g; ctx.fillRect(0, 0, PC_W, PC_H);
        ctx.save(); ctx.translate(PC_W / 2, PC_H / 2); ctx.rotate(-Math.PI / 5);
        [[-700, 60, 0.4], [-430, 18, 0.55], [120, 90, 0.22], [420, 26, 0.5]].forEach(([x, w, a]) => {
          ctx.fillStyle = 'rgba(255,255,255,' + a + ')';
          ctx.fillRect(x, -1000, w, 2000);
        });
        ctx.restore();
        const ng = ctx.createLinearGradient(0, 0, PC_W, PC_H);
        ng.addColorStop(0, state.primary); ng.addColorStop(0.5, state.accent); ng.addColorStop(1, state.primary);
        ctx.strokeStyle = ng; ctx.lineWidth = 5;
        roundRectPath(ctx, 7, 7, PC_W - 14, PC_H - 14, 16); ctx.stroke();
        ctx.strokeStyle = 'rgba(15,23,42,0.55)'; ctx.lineWidth = 2;
        roundRectPath(ctx, 15, 15, PC_W - 30, PC_H - 30, 12); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2;
        roundRectPath(ctx, 20, 20, PC_W - 40, PC_H - 40, 10); ctx.stroke();
      } else if (state.frame === 'pastel') {
        const g = ctx.createLinearGradient(0, 0, PC_W, PC_H);
        g.addColorStop(0, '#ffd1e8'); g.addColorStop(0.35, '#e3d4ff'); g.addColorStop(0.68, '#d4fff1'); g.addColorStop(1, '#ffe6f2');
        ctx.fillStyle = g; ctx.fillRect(0, 0, PC_W, PC_H);
        // fandom accent wash on the border
        const ag = ctx.createLinearGradient(0, 0, PC_W, PC_H);
        ag.addColorStop(0, hexToRgba(state.primary, 0.42)); ag.addColorStop(1, hexToRgba(state.accent, 0.42));
        ctx.fillStyle = ag; ctx.fillRect(0, 0, PC_W, PC_H);
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        for (let x = 26; x <= PC_W - 26; x += 46) {
          ctx.beginPath(); ctx.arc(x, 23, 5, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(x, PC_H - 23, 5, 0, Math.PI * 2); ctx.fill();
        }
        for (let y = 50; y <= PC_H - 50; y += 46) {
          ctx.beginPath(); ctx.arc(23, y, 5, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(PC_W - 23, y, 5, 0, Math.PI * 2); ctx.fill();
        }
        [[60, 96, '#ff9ec7'], [PC_W - 68, 150, '#b79cff'], [80, PC_H - 170, '#5fd8b8'], [PC_W - 76, PC_H - 120, '#ff9ec7'], [PC_W / 2 - 120, 21, '#b79cff'], [PC_W / 2 + 120, PC_H - 21, '#5fd8b8']].forEach(([x, y, c]) => {
          drawSparkle(ctx, x, y, 9, c, 0.95);
        });
      } else if (state.frame === 'birthday') {
        ctx.fillStyle = '#fff3e8'; ctx.fillRect(0, 0, PC_W, PC_H);
        ctx.save(); ctx.translate(PC_W / 2, PC_H / 2); ctx.rotate(-Math.PI / 4);
        for (let x = -1300; x < 1300; x += 88) {
          ctx.fillStyle = '#ffd0dd'; ctx.fillRect(x, -1400, 44, 2800);
        }
        ctx.restore();
        // fandom accent stripes on top of the candy stripes
        ctx.save(); ctx.translate(PC_W / 2, PC_H / 2); ctx.rotate(Math.PI / 4);
        for (let x = -1300; x < 1300; x += 176) {
          ctx.fillStyle = hexToRgba(state.accent, 0.28); ctx.fillRect(x, -1400, 24, 2800);
        }
        ctx.restore();
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        for (let x = 40; x <= PC_W - 40; x += 40) {
          ctx.beginPath(); ctx.arc(x, 16, 4, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(x, PC_H - 16, 4, 0, Math.PI * 2); ctx.fill();
        }
      } else if (state.frame === 'polaroid') {
        ctx.fillStyle = '#fdfbf6'; ctx.fillRect(0, 0, PC_W, PC_H);
        const g = ctx.createRadialGradient(PC_W / 2, PC_H * 0.35, 60, PC_W / 2, PC_H / 2, PC_W * 0.9);
        g.addColorStop(0, 'rgba(255,255,255,0.6)'); g.addColorStop(1, 'rgba(226,216,200,0.35)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, PC_W, PC_H);
        ctx.strokeStyle = 'rgba(120,110,100,0.16)'; ctx.lineWidth = 3;
        roundRectPath(ctx, 2, 2, PC_W - 4, PC_H - 4, 10); ctx.stroke();
      }
    }

    /* ---------- preset backgrounds (built-in Canvas art) ---------- */
    function bgRand(i) {
      const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
      return x - Math.floor(x);
    }

    function drawPresetBackground(r) {
      const preset = state.bgPreset || 'aurora';
      const cx = r.x + r.w / 2;
      ctx.save();
      ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.clip();

      if (preset === 'aurora') {
        const g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
        g.addColorStop(0, '#070520'); g.addColorStop(0.45, '#171040'); g.addColorStop(0.78, '#2a1a5c'); g.addColorStop(1, '#1b1147');
        ctx.fillStyle = g; ctx.fillRect(r.x, r.y, r.w, r.h);
        for (let i = 0; i < 46; i++) {
          const x = r.x + bgRand(i * 3 + 1) * r.w;
          const y = r.y + bgRand(i * 3 + 2) * r.h * 0.62;
          const rr = 1.2 + bgRand(i * 3 + 3) * 2.2;
          ctx.globalAlpha = 0.35 + bgRand(i + 7) * 0.55;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;
        const bands = [
          { c: 'rgba(95,255,196,0.5)', h: 0.30, amp: 46, f: 1.1, ph: 0.2, span: 0.42 },
          { c: 'rgba(107,230,255,0.42)', h: 0.38, amp: 58, f: 0.9, ph: 1.4, span: 0.46 },
          { c: 'rgba(176,124,255,0.44)', h: 0.46, amp: 52, f: 1.25, ph: 2.3, span: 0.50 },
          { c: 'rgba(255,143,214,0.32)', h: 0.54, amp: 40, f: 1.5, ph: 3.1, span: 0.44 }
        ];
        bands.forEach((b, i) => {
          const baseY = r.y + r.h * b.h;
          ctx.beginPath();
          ctx.moveTo(r.x, baseY);
          for (let x = 0; x <= r.w; x += 16) {
            const t = x / r.w;
            const y = baseY + Math.sin(t * Math.PI * b.f * 2 + b.ph) * b.amp + Math.sin(t * Math.PI * 3.1 + i * 1.7) * 25;
            ctx.lineTo(r.x + x, y);
          }
          for (let x = r.w; x >= 0; x -= 16) {
            const t = x / r.w;
            const y = baseY + r.h * b.span * (0.55 + 0.45 * Math.sin(t * Math.PI * 1.3 + i));
            ctx.lineTo(r.x + x, y);
          }
          ctx.closePath();
          const bg2 = ctx.createLinearGradient(0, baseY - b.amp, 0, baseY + r.h * b.span);
          bg2.addColorStop(0, b.c); bg2.addColorStop(1, 'rgba(10,8,40,0)');
          ctx.fillStyle = bg2; ctx.fill();
        });
        const hg = ctx.createRadialGradient(cx, r.y + r.h * 0.86, 20, cx, r.y + r.h * 0.86, r.w * 0.7);
        hg.addColorStop(0, hexToRgba(state.accent, 0.3)); hg.addColorStop(1, hexToRgba(state.accent, 0));
        ctx.fillStyle = hg; ctx.fillRect(r.x, r.y, r.w, r.h);
        [[0.16, 0.2, 13], [0.8, 0.16, 16], [0.5, 0.14, 10], [0.88, 0.52, 12], [0.1, 0.6, 11]].forEach(([ux, uy, s]) =>
          drawSparkle(ctx, r.x + r.w * ux, r.y + r.h * uy, s, '#ffffff', 0.9));
        ctx.beginPath(); ctx.moveTo(r.x, r.y + r.h);
        for (let x = 0; x <= r.w; x += 20) {
          const t = x / r.w;
          ctx.lineTo(r.x + x, r.y + r.h * 0.92 - Math.sin(t * Math.PI * 1.2 + 0.4) * 26);
        }
        ctx.lineTo(r.x + r.w, r.y + r.h); ctx.closePath();
        ctx.fillStyle = 'rgba(8,6,30,0.72)'; ctx.fill();
      } else if (preset === 'starry') {
        const g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
        g.addColorStop(0, '#050418'); g.addColorStop(0.55, '#141039'); g.addColorStop(1, '#241a5c');
        ctx.fillStyle = g; ctx.fillRect(r.x, r.y, r.w, r.h);
        const ng = ctx.createRadialGradient(r.x + r.w * 0.72, r.y + r.h * 0.3, 10, r.x + r.w * 0.72, r.y + r.h * 0.3, r.w * 0.62);
        ng.addColorStop(0, hexToRgba(state.accent, 0.28)); ng.addColorStop(1, hexToRgba(state.accent, 0));
        ctx.fillStyle = ng; ctx.fillRect(r.x, r.y, r.w, r.h);
        const ng2 = ctx.createRadialGradient(r.x + r.w * 0.2, r.y + r.h * 0.52, 10, r.x + r.w * 0.2, r.y + r.h * 0.52, r.w * 0.5);
        ng2.addColorStop(0, hexToRgba(state.primary, 0.26)); ng2.addColorStop(1, hexToRgba(state.primary, 0));
        ctx.fillStyle = ng2; ctx.fillRect(r.x, r.y, r.w, r.h);
        for (let i = 0; i < 140; i++) {
          const x = r.x + bgRand(i * 4 + 11) * r.w;
          const y = r.y + bgRand(i * 4 + 12) * r.h * 0.86;
          const rr = 0.9 + bgRand(i * 4 + 13) * 2.4;
          ctx.globalAlpha = 0.3 + bgRand(i * 4 + 14) * 0.7;
          ctx.fillStyle = i % 9 === 0 ? '#ffe9a8' : '#ffffff';
          ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;
        [[0.15, 0.22, 15], [0.78, 0.14, 12], [0.42, 0.08, 9], [0.86, 0.5, 13], [0.25, 0.68, 10], [0.6, 0.42, 8]].forEach(([ux, uy, s], i) =>
          drawSparkle(ctx, r.x + r.w * ux, r.y + r.h * uy, s, i % 2 ? '#fff3bf' : '#ffffff', 0.95));
        const mx = r.x + r.w * 0.72, my = r.y + r.h * 0.2, mr = 78;
        ctx.beginPath();
        ctx.arc(mx, my, mr, 0, Math.PI * 2);
        ctx.arc(mx + 34, my - 18, mr * 0.88, 0, Math.PI * 2);
        const mg = ctx.createLinearGradient(mx - mr, my - mr, mx + mr, my + mr);
        mg.addColorStop(0, '#fffbe6'); mg.addColorStop(1, '#ffe08a');
        ctx.fillStyle = mg; ctx.fill('evenodd');
        const sx1 = r.x + r.w * 0.3, sy1 = r.y + r.h * 0.26, sx2 = r.x + r.w * 0.52, sy2 = r.y + r.h * 0.37;
        const sg = ctx.createLinearGradient(sx1, sy1, sx2, sy2);
        sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(1, 'rgba(255,255,255,0.95)');
        ctx.strokeStyle = sg; ctx.lineWidth = 3; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(sx1, sy1); ctx.lineTo(sx2, sy2); ctx.stroke();
        drawSparkle(ctx, sx2, sy2, 9, '#ffffff', 1);
        ctx.beginPath(); ctx.moveTo(r.x, r.y + r.h);
        for (let x = 0; x <= r.w; x += 16) {
          const t = x / r.w;
          ctx.lineTo(r.x + x, r.y + r.h * 0.9 - Math.sin(t * Math.PI * 1.4 + 0.6) * 30 - Math.sin(t * 9) * 8);
        }
        ctx.lineTo(r.x + r.w, r.y + r.h); ctx.closePath();
        ctx.fillStyle = 'rgba(5,4,24,0.82)'; ctx.fill();
      } else if (preset === 'checkered') {
        ctx.fillStyle = '#fff4fa'; ctx.fillRect(r.x, r.y, r.w, r.h);
        const S = 64;
        for (let row = 0; row * S < r.h + S; row++) {
          for (let col = 0; col * S < r.w + S; col++) {
            if ((row + col) % 2 === 0) {
              ctx.fillStyle = 'rgba(255,143,179,0.3)';
              ctx.fillRect(r.x + col * S, r.y + row * S, S, S);
            }
          }
        }
        ctx.fillStyle = 'rgba(214,180,255,0.2)';
        for (let y = r.y; y < r.y + r.h; y += S) ctx.fillRect(r.x, y, r.w, S / 2);
        for (let x = r.x; x < r.x + r.w; x += S) ctx.fillRect(x, r.y, S / 2, r.h);
        const g = ctx.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h);
        g.addColorStop(0, 'rgba(255,255,255,0.55)'); g.addColorStop(0.45, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,225,241,0.45)');
        ctx.fillStyle = g; ctx.fillRect(r.x, r.y, r.w, r.h);
        const ag = ctx.createRadialGradient(r.x + r.w * 0.85, r.y + r.h * 0.14, 10, r.x + r.w * 0.85, r.y + r.h * 0.14, r.w * 0.7);
        ag.addColorStop(0, hexToRgba(state.accent, 0.35)); ag.addColorStop(1, hexToRgba(state.accent, 0));
        ctx.fillStyle = ag; ctx.fillRect(r.x, r.y, r.w, r.h);
        [[0.16, 0.22, 15, '#ffffff'], [0.82, 0.2, 18, '#ffffff'], [0.24, 0.78, 13, '#ffd1e8'], [0.78, 0.82, 15, '#e3d4ff'], [0.5, 0.5, 11, '#ffffff']].forEach(([ux, uy, s, c]) =>
          drawSparkle(ctx, r.x + r.w * ux, r.y + r.h * uy, s, c, 0.95));
      } else if (preset === 'sunset') {
        const sky = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
        sky.addColorStop(0, '#1b0a45'); sky.addColorStop(0.28, '#5c1d86'); sky.addColorStop(0.5, '#e04a8c'); sky.addColorStop(0.62, '#ff8f6b'); sky.addColorStop(0.68, '#ffcb6b');
        const hy = r.y + r.h * 0.66;
        sky.addColorStop(0.7, '#2a0b52'); sky.addColorStop(1, '#0e0526');
        ctx.fillStyle = sky; ctx.fillRect(r.x, r.y, r.w, r.h);
        for (let i = 0; i < 26; i++) {
          const x = r.x + bgRand(i * 5 + 31) * r.w;
          const y = r.y + bgRand(i * 5 + 32) * r.h * 0.34;
          ctx.globalAlpha = 0.3 + bgRand(i + 21) * 0.5; ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(x, y, 1 + bgRand(i + 5) * 1.8, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;
        const sx = cx, sy = r.y + r.h * 0.5, sr = Math.min(r.w * 0.34, r.h * 0.22);
        ctx.save();
        ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.clip();
        const sunG = ctx.createLinearGradient(0, sy - sr, 0, sy + sr);
        sunG.addColorStop(0, '#fff3a8'); sunG.addColorStop(0.45, '#ffb86b'); sunG.addColorStop(1, '#ff3d8f');
        ctx.fillStyle = sunG; ctx.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
        ctx.fillStyle = sky;
        for (let i = 0; i < 7; i++) {
          const gy = sy + sr * 0.16 + i * sr * 0.135;
          ctx.fillRect(sx - sr, gy, sr * 2, 3 + i * 2.2);
        }
        ctx.restore();
        ctx.save();
        ctx.beginPath(); ctx.rect(r.x, hy, r.w, r.y + r.h - hy); ctx.clip();
        const fg = ctx.createLinearGradient(0, hy, 0, r.y + r.h);
        fg.addColorStop(0, 'rgba(42,11,82,0.35)'); fg.addColorStop(1, 'rgba(10,4,28,0.9)');
        ctx.fillStyle = fg; ctx.fillRect(r.x, hy, r.w, r.y + r.h - hy);
        ctx.strokeStyle = 'rgba(255,95,162,0.75)'; ctx.lineWidth = 2.5;
        for (let i = 0; i < 8; i++) {
          const t = i / 7;
          const y = hy + (r.y + r.h - hy) * Math.pow(t, 1.9);
          ctx.beginPath(); ctx.moveTo(r.x, y); ctx.lineTo(r.x + r.w, y); ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(77,225,255,0.62)';
        for (let i = -9; i <= 9; i++) {
          const bx = cx + i * (r.w / 12);
          const tx = cx + i * (r.w / 46);
          ctx.beginPath(); ctx.moveTo(tx, hy); ctx.lineTo(bx, r.y + r.h); ctx.stroke();
        }
        ctx.restore();
        const hgl = ctx.createLinearGradient(r.x, 0, r.x + r.w, 0);
        hgl.addColorStop(0, 'rgba(255,203,107,0)'); hgl.addColorStop(0.5, 'rgba(255,203,107,0.8)'); hgl.addColorStop(1, 'rgba(255,203,107,0)');
        ctx.fillStyle = hgl; ctx.fillRect(r.x, hy - 2, r.w, 4);
        [[0.16, 0.2, 13, '#fff3bf'], [0.82, 0.16, 15, '#ffffff'], [0.3, 0.34, 9, '#ffffff'], [0.74, 0.3, 10, '#ffe9a8']].forEach(([ux, uy, s, c]) =>
          drawSparkle(ctx, r.x + r.w * ux, r.y + r.h * uy, s, c, 0.95));
      } else if (preset === 'clouds') {
        const g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
        g.addColorStop(0, '#a8dcff'); g.addColorStop(0.45, '#d8ecff'); g.addColorStop(0.75, '#ffe3f1'); g.addColorStop(1, '#fff3d6');
        ctx.fillStyle = g; ctx.fillRect(r.x, r.y, r.w, r.h);
        const sg = ctx.createRadialGradient(r.x + r.w * 0.8, r.y + r.h * 0.12, 10, r.x + r.w * 0.8, r.y + r.h * 0.12, r.w * 0.5);
        sg.addColorStop(0, 'rgba(255,248,214,0.9)'); sg.addColorStop(1, 'rgba(255,248,214,0)');
        ctx.fillStyle = sg; ctx.fillRect(r.x, r.y, r.w, r.h);
        const clouds = [[0.2, 0.18, 1.0, 0.95], [0.78, 0.3, 1.25, 0.92], [0.35, 0.5, 1.45, 0.9], [0.85, 0.62, 0.95, 0.88], [0.15, 0.76, 1.3, 0.9], [0.55, 0.9, 1.5, 0.86]];
        clouds.forEach(([ux, uy, s, a], idx) => {
          const bx = r.x + r.w * ux, by = r.y + r.h * uy, base = 56 * s;
          ctx.save();
          ctx.shadowColor = 'rgba(255,255,255,0.85)'; ctx.shadowBlur = 44;
          ctx.fillStyle = 'rgba(255,255,255,' + a + ')';
          [[-1.25, 0.28, 0.62], [-0.55, -0.2, 0.82], [0.25, -0.34, 0.96], [0.95, -0.08, 0.74], [1.5, 0.3, 0.56], [0, 0.32, 0.95]].forEach(([dx, dy, rr]) => {
            ctx.beginPath(); ctx.arc(bx + dx * base, by + dy * base, rr * base, 0, Math.PI * 2); ctx.fill();
          });
          ctx.restore();
          ctx.save();
          ctx.globalAlpha = 0.25 + (idx % 3) * 0.05;
          ctx.fillStyle = idx % 2 ? '#ffc7e1' : '#c9c4ff';
          ctx.beginPath(); ctx.ellipse(bx + 0.1 * base, by + 0.62 * base, base * 1.55, base * 0.3, 0, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        });
        [[0.12, 0.14, 14, '#ffffff'], [0.86, 0.12, 12, '#ffffff'], [0.48, 0.34, 10, '#ffffff'], [0.72, 0.5, 13, '#fff3bf'], [0.28, 0.62, 10, '#ffffff']].forEach(([ux, uy, s, c]) =>
          drawSparkle(ctx, r.x + r.w * ux, r.y + r.h * uy, s, c, 0.95));
      } else {
        // minimal bias color — built from the selected Primary & Accent colors
        const g = ctx.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h);
        g.addColorStop(0, state.primary); g.addColorStop(1, state.accent);
        ctx.fillStyle = g; ctx.fillRect(r.x, r.y, r.w, r.h);
        const lg = ctx.createRadialGradient(r.x + r.w * 0.25, r.y + r.h * 0.18, 10, r.x + r.w * 0.25, r.y + r.h * 0.18, r.w * 0.9);
        lg.addColorStop(0, 'rgba(255,255,255,0.38)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = lg; ctx.fillRect(r.x, r.y, r.w, r.h);
        const dg = ctx.createLinearGradient(0, r.y + r.h * 0.55, 0, r.y + r.h);
        dg.addColorStop(0, 'rgba(0,0,0,0)'); dg.addColorStop(1, 'rgba(0,0,0,0.28)');
        ctx.fillStyle = dg; ctx.fillRect(r.x, r.y, r.w, r.h);
        ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(r.x + r.w * 0.5, r.y + r.h * 0.44, r.w * 0.32, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(r.x + r.w * 0.5, r.y + r.h * 0.44, r.w * 0.42, 0, Math.PI * 2); ctx.stroke();
        [[0.18, 0.2, 16], [0.82, 0.18, 13], [0.72, 0.74, 11], [0.2, 0.78, 12], [0.5, 0.14, 9]].forEach(([ux, uy, s]) =>
          drawSparkle(ctx, r.x + r.w * ux, r.y + r.h * uy, s, '#ffffff', 0.9));
      }
      ctx.restore();
    }

    /* ---------- photo ---------- */
    function drawPhoto(f) {
      const r = f.rect;
      if (state.img && state.photoActive) {
        const img = state.img;
        const shape = state.photoShape || 'rect';
        const b = shapeBox(shape === 'rect' ? r : layoutRect());
        const baseScale = Math.max(b.w / img.naturalWidth, b.h / img.naturalHeight);
        const scale = baseScale * state.zoom;
        const dw = img.naturalWidth * scale;
        const dh = img.naturalHeight * scale;
        clampPan();
        const dx = b.x + (b.w - dw) / 2 + state.panX;
        const dy = b.y + (b.h - dh) / 2 + state.panY;
        if (shape === 'rect') {
          // Rectangle: the photo fills the whole inner photo area edge-to-edge — no inset box.
          ctx.fillStyle = '#17102c';
          ctx.fillRect(r.x, r.y, r.w, r.h);
          ctx.save();
          ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.clip();
          ctx.drawImage(img, dx, dy, dw, dh);
          ctx.restore();
          return;
        }
        // Shaped cutout: the full-bleed preset background is already painted by render().
        // soft drop shadow only — no rim or outline stroke around the cutout
        ctx.save();
        ctx.shadowColor = 'rgba(10, 6, 28, 0.42)';
        ctx.shadowBlur = 30;
        ctx.shadowOffsetY = 12;
        photoShapePath(b);
        ctx.strokeStyle = 'rgba(20, 10, 40, 0.38)';
        ctx.lineWidth = 6;
        ctx.lineJoin = 'round';
        ctx.stroke();
        ctx.restore();
        // clip to the shape and paint the photo (transparent PNG pixels stay transparent)
        ctx.save();
        photoShapePath(b);
        ctx.clip();
        ctx.drawImage(img, dx, dy, dw, dh);
        ctx.restore();
      } else {
        drawPresetBackground(r);
      }
    }

    /* ---------- frame decor (over photo) ---------- */
    function drawFrameDecor(f) {
      const r = f.rect;
      if (state.frame === 'holographic') {
        // Corner sparkles only — no diagonal stripe overlay on top of the photo.
        ctx.save(); roundRectPath(ctx, r.x, r.y, r.w, r.h, f.radius); ctx.clip();
        [[r.x + 52, r.y + 72, 16], [r.x + r.w - 66, r.y + 150, 11], [r.x + 72, r.y + r.h - 140, 12], [r.x + r.w - 70, r.y + r.h - 70, 18]].forEach(([x, y, s]) => drawSparkle(ctx, x, y, s, '#ffffff', 0.92));
        ctx.restore();
        ctx.strokeStyle = 'rgba(255,255,255,0.96)'; ctx.lineWidth = 7;
        roundRectPath(ctx, r.x, r.y, r.w, r.h, f.radius); ctx.stroke();
        const ring = ctx.createLinearGradient(0, 0, PC_W, PC_H);
        ring.addColorStop(0, hexToRgba(state.primary, 0.75)); ring.addColorStop(1, hexToRgba(state.accent, 0.85));
        ctx.strokeStyle = ring; ctx.lineWidth = 3;
        roundRectPath(ctx, r.x - 5, r.y - 5, r.w + 10, r.h + 10, f.radius + 4); ctx.stroke();
        [[30, 30, 20], [PC_W - 30, 30, 20], [30, PC_H - 30, 18], [PC_W - 30, PC_H - 30, 18]].forEach(([x, y, s], i) => drawSparkle(ctx, x, y, s, i % 2 ? accentSpark() : '#ffffff', 0.95));
      } else if (state.frame === 'chrome') {
        ctx.save(); roundRectPath(ctx, r.x, r.y, r.w, r.h, f.radius); ctx.clip();
        const g = ctx.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h);
        g.addColorStop(0, hexToRgba(state.primary, 0.26)); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, hexToRgba(state.accent, 0.26));
        ctx.fillStyle = g; ctx.fillRect(r.x, r.y, r.w, r.h);
        // No diagonal stripe overlay on top of the photo.
        ctx.restore();
        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 7;
        roundRectPath(ctx, r.x, r.y, r.w, r.h, f.radius); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.lineWidth = 3;
        roundRectPath(ctx, r.x + 5, r.y + 5, r.w - 10, r.h - 10, Math.max(4, f.radius - 4)); ctx.stroke();
        const ng = ctx.createLinearGradient(0, 0, PC_W, PC_H);
        ng.addColorStop(0, state.primary); ng.addColorStop(0.5, state.accent); ng.addColorStop(1, state.primary);
        ctx.save();
        ctx.shadowColor = hexToRgba(accentSpark(), 0.85); ctx.shadowBlur = 18;
        ctx.strokeStyle = ng; ctx.lineWidth = 5;
        roundRectPath(ctx, r.x - 6, r.y - 6, r.w + 12, r.h + 12, f.radius + 4); ctx.stroke();
        ctx.restore();
        const starG = ctx.createLinearGradient(0, 0, PC_W, PC_H);
        starG.addColorStop(0, '#ffffff'); starG.addColorStop(0.55, accentSpark()); starG.addColorStop(1, state.primary);
        [[30, 30, 20], [PC_W - 30, 30, 20], [30, PC_H - 30, 18], [PC_W - 30, PC_H - 30, 18]].forEach(([x, y, s]) => {
          ctx.save(); ctx.shadowColor = 'rgba(15,23,42,0.5)'; ctx.shadowBlur = 8;
          drawSparkle(ctx, x, y, s, starG, 1); ctx.restore();
        });
      } else if (state.frame === 'pastel') {
        ctx.save(); roundRectPath(ctx, r.x, r.y, r.w, r.h, f.radius); ctx.clip();
        [[hexToRgba(state.primary, 0.34), r.x + 90, r.y + 110, 90], [hexToRgba(state.accent, 0.32), r.x + r.w - 90, r.y + 180, 110], [hexToRgba(state.primary, 0.26), r.x + 80, r.y + r.h - 130, 100], [hexToRgba(state.accent, 0.3), r.x + r.w - 100, r.y + r.h - 80, 85]].forEach(([c, x, y, rad]) => {
          const rg = ctx.createRadialGradient(x, y, 0, x, y, rad);
          rg.addColorStop(0, c); rg.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = rg; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
        });
        [[r.x + 70, r.y + 80, 16, '#ffffff'], [r.x + r.w - 90, r.y + 130, 12, accentSpark()], [r.x + 60, r.y + r.h - 120, 13, '#ffffff'], [r.x + r.w - 80, r.y + r.h - 100, 17, '#ffffff'], [r.x + r.w - 120, r.y + 320, 8, '#ffffff']].forEach(([x, y, s, c]) => drawSparkle(ctx, x, y, s, c, 0.92));
        ctx.restore();
        ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 7;
        roundRectPath(ctx, r.x, r.y, r.w, r.h, f.radius); ctx.stroke();
        const ring = ctx.createLinearGradient(0, 0, PC_W, PC_H);
        ring.addColorStop(0, hexToRgba(state.primary, 0.8)); ring.addColorStop(1, hexToRgba(state.accent, 0.85));
        ctx.strokeStyle = ring; ctx.lineWidth = 3;
        roundRectPath(ctx, r.x - 5, r.y - 5, r.w + 10, r.h + 10, f.radius + 4); ctx.stroke();
        [[30, 30, 20], [PC_W - 30, 30, 20], [30, PC_H - 30, 18], [PC_W - 30, PC_H - 30, 18]].forEach(([x, y, s], i) => drawSparkle(ctx, x, y, s, i % 2 ? accentSpark() : '#ffffff', 0.95));
      } else if (state.frame === 'birthday') {
        ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 6;
        roundRectPath(ctx, r.x, r.y, r.w, r.h, f.radius); ctx.stroke();
        const ring = ctx.createLinearGradient(0, 0, PC_W, PC_H);
        ring.addColorStop(0, hexToRgba(state.primary, 0.85)); ring.addColorStop(1, hexToRgba(state.accent, 0.85));
        ctx.strokeStyle = ring; ctx.lineWidth = 3;
        roundRectPath(ctx, r.x - 5, r.y - 5, r.w + 10, r.h + 10, f.radius + 4); ctx.stroke();
        ctx.save(); roundRectPath(ctx, r.x, r.y, r.w, r.h, f.radius); ctx.clip();
        const g = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
        g.addColorStop(0, 'rgba(255,214,225,0.22)'); g.addColorStop(0.35, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,214,225,0.18)');
        ctx.fillStyle = g; ctx.fillRect(r.x, r.y, r.w, r.h);
        // bunting flags (palette + fandom accents)
        const flags = ['#ff8fb3', '#ffd166', state.primary, '#8be0c5', '#7dd3fc', '#fda4af', state.accent, '#c4b5fd', '#99f6e4'];
        const n = 8, x0 = r.x + 10, x1 = r.x + r.w - 10, span = (x1 - x0) / n;
        const y0 = r.y + 16, yc = r.y + 118;
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(PC_W / 2, yc, x1, y0);
        ctx.strokeStyle = '#a9785a'; ctx.lineWidth = 5; ctx.stroke();
        for (let i = 0; i < n; i++) {
          const cx = x0 + span * (i + 0.5);
          const t = (cx - x0) / (x1 - x0);
          const cyCurve = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * yc + t * t * y0;
          ctx.beginPath();
          ctx.moveTo(cx - span * 0.36, cyCurve);
          ctx.lineTo(cx + span * 0.36, cyCurve);
          ctx.lineTo(cx, cyCurve + 44);
          ctx.closePath();
          ctx.fillStyle = flags[i % flags.length]; ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 3; ctx.stroke();
        }
        // confetti
        [[r.x + 34, r.y + 220, '#ffd166', 40, -0.4], [r.x + r.w - 40, r.y + 260, state.primary, 34, 0.5], [r.x + 50, r.y + r.h - 260, '#8be0c5', 36, -0.3], [r.x + r.w - 46, r.y + r.h - 320, state.accent, 38, 0.35], [r.x + r.w * 0.3, r.y + r.h - 40, '#7dd3fc', 30, -0.5], [r.x + r.w * 0.72, r.y + r.h - 44, '#fda4af', 30, 0.4], [r.x + r.w * 0.5, r.y + 60, '#ffd166', 26, 0.2], [r.x + r.w - 90, r.y + 90, '#a78bfa', 26, -0.2], [r.x + 90, r.y + 86, '#ff8fb3', 26, 0.3], [r.x + r.w - 60, r.y + r.h - 170, state.primary, 28, 0.6], [r.x + 70, r.y + 400, state.accent, 24, 0.2]].forEach(([x, y, c, sz, rot]) => {
          ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.fillStyle = c; ctx.fillRect(-sz / 2, -sz / 4, sz, sz / 2); ctx.restore();
        });
        // HAPPY BIRTHDAY banner
        const bannerY = 1104, bw = 470, bh = 58;
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.25)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 5;
        ctx.fillStyle = 'rgba(255,255,255,0.94)'; roundRectPath(ctx, PC_W / 2 - bw / 2, bannerY - bh / 2, bw, bh, 29); ctx.fill();
        ctx.restore();
        ctx.fillStyle = readableAccent(state.primary, state.accent); ctx.font = '900 30px ' + UI_FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('✦  HAPPY BIRTHDAY  ✦', PC_W / 2, bannerY + 1);
        ctx.restore();
      } else if (state.frame === 'polaroid') {
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 5;
        ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 4;
        roundRectPath(ctx, r.x, r.y, r.w, r.h, f.radius); ctx.stroke();
        ctx.restore();
        ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.5;
        roundRectPath(ctx, r.x + 3, r.y + 3, r.w - 6, r.h - 6, Math.max(2, f.radius - 2)); ctx.stroke();
        // washi tape corners in fandom accent colors
        const tape = (cx, cy, rot) => {
          ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
          const tw = 168, th = 46;
          ctx.shadowColor = 'rgba(0,0,0,0.18)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
          const tg = ctx.createLinearGradient(-tw / 2, 0, tw / 2, 0);
          tg.addColorStop(0, hexToRgba(state.primary, 0.78)); tg.addColorStop(1, hexToRgba(state.accent, 0.78));
          ctx.fillStyle = tg;
          roundRectPath(ctx, -tw / 2, -th / 2, tw, th, 6); ctx.fill();
          ctx.shadowColor = 'transparent';
          ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 3;
          for (let x = -tw / 2 + 16; x < tw / 2 - 8; x += 26) {
            ctx.beginPath(); ctx.moveTo(x, -th / 2 + 6); ctx.lineTo(x + 12, th / 2 - 6); ctx.stroke();
          }
          ctx.restore();
        };
        tape(r.x + 86, r.y + 6, -0.62);
        tape(r.x + r.w - 86, r.y + 6, 0.62);
        // tiny heart doodle in the margin
        heartPath(ctx, 66, 1316, 14);
        ctx.fillStyle = readableAccent(state.primary, state.accent); ctx.fill();
      }
    }

    /* ---------- stickers ---------- */
    function drawRibbonShape(s) {
      // tails
      ctx.fillStyle = '#ff7aa6';
      ctx.beginPath();
      ctx.moveTo(-s * 0.06, s * 0.12); ctx.lineTo(-s * 0.66, s * 0.66); ctx.lineTo(-s * 0.4, s * 0.8); ctx.lineTo(-s * 0.26, s * 0.54); ctx.lineTo(-s * 0.18, s * 0.18); ctx.closePath();
      ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = s * 0.04; ctx.lineJoin = 'round'; ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(s * 0.06, s * 0.12); ctx.lineTo(s * 0.66, s * 0.66); ctx.lineTo(s * 0.4, s * 0.8); ctx.lineTo(s * 0.26, s * 0.54); ctx.lineTo(s * 0.18, s * 0.18); ctx.closePath();
      ctx.fill(); ctx.stroke();
      // loops
      ctx.fillStyle = '#ff9ec2';
      ctx.save(); ctx.translate(-s * 0.34, -s * 0.1); ctx.rotate(-0.35);
      ctx.beginPath(); ctx.ellipse(0, 0, s * 0.36, s * 0.24, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
      ctx.save(); ctx.translate(s * 0.34, -s * 0.1); ctx.rotate(0.35);
      ctx.beginPath(); ctx.ellipse(0, 0, s * 0.36, s * 0.24, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
      // knot
      ctx.beginPath(); ctx.arc(0, 0, s * 0.17, 0, Math.PI * 2);
      ctx.fillStyle = '#ff5f8f'; ctx.fill(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = s * 0.05; ctx.stroke();
    }

    function drawCrownShape(s) {
      const scale = s / 110;
      ctx.save(); ctx.scale(scale, scale);
      ctx.beginPath();
      ctx.moveTo(-50, 30); ctx.lineTo(-60, -24); ctx.lineTo(-25, -4); ctx.lineTo(0, -46); ctx.lineTo(25, -4); ctx.lineTo(60, -24); ctx.lineTo(50, 30); ctx.closePath();
      const g = ctx.createLinearGradient(0, -46, 0, 34);
      g.addColorStop(0, '#fff3b0'); g.addColorStop(0.5, '#ffd166'); g.addColorStop(1, '#f59e0b');
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6; ctx.lineJoin = 'round'; ctx.stroke();
      roundRectPath(ctx, -50, 22, 100, 16, 8);
      ctx.fillStyle = '#ffb703'; ctx.fill(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.stroke();
      [[-25, 12, '#ff7aa8'], [0, 10, '#7dd3fc'], [25, 12, '#ff7aa8']].forEach(([x, y, c]) => {
        ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fillStyle = c; ctx.fill();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
      });
      [[-60, -24], [0, -46], [60, -24]].forEach(([x, y]) => {
        ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fillStyle = '#ffffff'; ctx.fill();
      });
      ctx.restore();
    }

    function drawSticker(type, x, y, size, rot) {
      ctx.save();
      ctx.translate(x, y); ctx.rotate(rot || 0);
      ctx.lineJoin = 'round';
      if (type === 'heart') {
        ctx.save(); ctx.shadowColor = 'rgba(30,10,40,0.4)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 5;
        heartPath(ctx, 0, 4, size * 0.48);
        const g = ctx.createLinearGradient(0, -size * 0.45, 0, size * 0.55);
        g.addColorStop(0, '#ff9ecb'); g.addColorStop(1, '#ff4f92');
        ctx.fillStyle = g; ctx.fill();
        ctx.restore();
        heartPath(ctx, 0, 4, size * 0.48); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = size * 0.055; ctx.stroke();
        ctx.beginPath(); ctx.ellipse(-size * 0.2, -size * 0.14, size * 0.09, size * 0.14, 0.6, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fill();
      } else if (type === 'star') {
        ctx.save(); ctx.shadowColor = 'rgba(30,10,40,0.4)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 5;
        star5Path(ctx, 0, 2, size * 0.5, size * 0.23, 0);
        const g = ctx.createLinearGradient(0, -size * 0.5, 0, size * 0.5);
        g.addColorStop(0, '#fff3a6'); g.addColorStop(0.55, '#ffd166'); g.addColorStop(1, '#ff9f43');
        ctx.fillStyle = g; ctx.fill();
        ctx.restore();
        star5Path(ctx, 0, 2, size * 0.5, size * 0.23, 0); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = size * 0.055; ctx.stroke();
        ctx.beginPath(); ctx.arc(-size * 0.1, -size * 0.12, size * 0.05, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fill();
      } else if (type === 'ribbon') {
        ctx.save(); ctx.shadowColor = 'rgba(30,10,40,0.35)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 5;
        drawRibbonShape(size);
        ctx.restore();
      } else if (type === 'crown') {
        ctx.save(); ctx.shadowColor = 'rgba(30,10,40,0.35)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 5;
        drawCrownShape(size);
        ctx.restore();
      } else if (type === 'sparkles') {
        ctx.save(); ctx.shadowColor = 'rgba(30,10,40,0.35)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
        drawSparkle(ctx, -size * 0.32, -size * 0.3, size * 0.4, '#ffffff', 0.98);
        drawSparkle(ctx, size * 0.28, -size * 0.08, size * 0.26, '#ffe9a8', 0.98);
        drawSparkle(ctx, size * 0.02, size * 0.34, size * 0.22, '#ffd1e8', 0.98);
        drawSparkle(ctx, -size * 0.06, -size * 0.02, size * 0.14, '#ffffff', 0.98);
        ctx.restore();
      } else if (type === 'wings') {
        const s = size / 2;
        ctx.save();
        ctx.shadowColor = 'rgba(30,10,40,0.35)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 5;
        for (const dir of [-1, 1]) {
          ctx.save(); ctx.scale(dir, 1);
          ctx.beginPath();
          ctx.moveTo(s * 0.06, s * 0.14);
          ctx.bezierCurveTo(s * 0.16, -s * 0.08, s * 0.42, -s * 0.36, s * 0.82, -s * 0.42);
          ctx.bezierCurveTo(s * 0.72, -s * 0.22, s * 0.62, -s * 0.12, s * 0.5, -s * 0.04);
          ctx.bezierCurveTo(s * 0.64, -s * 0.02, s * 0.6, s * 0.1, s * 0.42, s * 0.12);
          ctx.bezierCurveTo(s * 0.52, s * 0.2, s * 0.4, s * 0.3, s * 0.24, s * 0.28);
          ctx.bezierCurveTo(s * 0.18, s * 0.3, s * 0.1, s * 0.24, s * 0.06, s * 0.14);
          ctx.closePath();
          const wg = ctx.createLinearGradient(0, -s * 0.4, 0, s * 0.3);
          wg.addColorStop(0, '#ffffff'); wg.addColorStop(1, hexToRgba(state.accent, 0.85));
          ctx.fillStyle = wg; ctx.fill();
          ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
          ctx.strokeStyle = hexToRgba(readableAccent(state.primary, state.accent), 0.75); ctx.lineWidth = s * 0.045; ctx.lineJoin = 'round'; ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
        ctx.save();
        ctx.beginPath(); ctx.arc(0, 0, size * 0.09, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff'; ctx.fill();
        ctx.strokeStyle = hexToRgba(readableAccent(state.primary, state.accent), 0.8); ctx.lineWidth = size * 0.028; ctx.stroke();
        ctx.restore();
      } else if (type === 'butterfly') {
        const s = size / 2;
        // upper + lower wings (mirrored)
        for (const dir of [-1, 1]) {
          ctx.save();
          ctx.scale(dir, 1);
          ctx.save();
          ctx.shadowColor = 'rgba(30,10,40,0.35)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 5;
          ctx.beginPath();
          ctx.moveTo(s * 0.06, -s * 0.04);
          ctx.bezierCurveTo(s * 0.14, -s * 0.62, s * 0.62, -s * 0.9, s * 0.92, -s * 0.5);
          ctx.bezierCurveTo(s * 1.02, -s * 0.22, s * 0.72, -s * 0.02, s * 0.18, s * 0.06);
          ctx.closePath();
          const ug = ctx.createLinearGradient(0, -s * 0.85, s * 0.95, 0);
          ug.addColorStop(0, '#c4b5fd'); ug.addColorStop(0.55, '#f0abfc'); ug.addColorStop(1, '#fb7185');
          ctx.fillStyle = ug; ctx.fill();
          ctx.restore();
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = s * 0.055; ctx.lineJoin = 'round'; ctx.stroke();
          ctx.save();
          ctx.shadowColor = 'rgba(30,10,40,0.35)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 5;
          ctx.beginPath();
          ctx.moveTo(s * 0.09, s * 0.07);
          ctx.bezierCurveTo(s * 0.55, s * 0.01, s * 0.86, s * 0.26, s * 0.72, s * 0.56);
          ctx.bezierCurveTo(s * 0.6, s * 0.86, s * 0.2, s * 0.72, s * 0.08, s * 0.36);
          ctx.closePath();
          const lg = ctx.createLinearGradient(0, 0, s * 0.8, s * 0.85);
          lg.addColorStop(0, '#93c5fd'); lg.addColorStop(0.55, '#c4b5fd'); lg.addColorStop(1, '#f472b6');
          ctx.fillStyle = lg; ctx.fill();
          ctx.restore();
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = s * 0.055; ctx.lineJoin = 'round'; ctx.stroke();
          // wing spots
          ctx.fillStyle = 'rgba(255,255,255,0.88)';
          ctx.beginPath(); ctx.ellipse(s * 0.5, -s * 0.38, s * 0.1, s * 0.15, 0.55, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(s * 0.46, s * 0.36, s * 0.075, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(s * 0.64, -s * 0.24, s * 0.05, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
        // body
        ctx.save();
        ctx.beginPath(); ctx.ellipse(0, s * 0.06, s * 0.085, s * 0.42, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#4c1d95'; ctx.fill();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = s * 0.04; ctx.stroke();
        ctx.beginPath(); ctx.arc(0, -s * 0.4, s * 0.11, 0, Math.PI * 2);
        ctx.fillStyle = '#4c1d95'; ctx.fill(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = s * 0.04; ctx.stroke();
        // antennae
        ctx.strokeStyle = '#4c1d95'; ctx.lineWidth = s * 0.035; ctx.lineCap = 'round';
        for (const dir of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(dir * s * 0.04, -s * 0.48);
          ctx.quadraticCurveTo(dir * s * 0.14, -s * 0.72, dir * s * 0.3, -s * 0.76);
          ctx.stroke();
          ctx.beginPath(); ctx.arc(dir * s * 0.32, -s * 0.77, s * 0.055, 0, Math.PI * 2);
          ctx.fillStyle = '#fbbf24'; ctx.fill();
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = s * 0.028; ctx.stroke();
          ctx.strokeStyle = '#4c1d95'; ctx.lineWidth = s * 0.035;
        }
        ctx.restore();
      } else if (type === 'cherry') {
        const s = size / 2;
        ctx.save();
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        // stems
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = s * 0.15;
        ctx.beginPath(); ctx.moveTo(-s * 0.38, s * 0.16); ctx.quadraticCurveTo(-s * 0.28, -s * 0.5, 0, -s * 0.72); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(s * 0.38, s * 0.26); ctx.quadraticCurveTo(s * 0.32, -s * 0.42, 0, -s * 0.72); ctx.stroke();
        ctx.strokeStyle = '#4d7c0f'; ctx.lineWidth = s * 0.085;
        ctx.beginPath(); ctx.moveTo(-s * 0.38, s * 0.16); ctx.quadraticCurveTo(-s * 0.28, -s * 0.5, 0, -s * 0.72); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(s * 0.38, s * 0.26); ctx.quadraticCurveTo(s * 0.32, -s * 0.42, 0, -s * 0.72); ctx.stroke();
        // leaf
        ctx.save(); ctx.translate(s * 0.12, -s * 0.68); ctx.rotate(-0.55);
        ctx.beginPath(); ctx.ellipse(s * 0.3, 0, s * 0.36, s * 0.17, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#86efac'; ctx.fill();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = s * 0.05; ctx.stroke();
        ctx.strokeStyle = '#16a34a'; ctx.lineWidth = s * 0.03;
        ctx.beginPath(); ctx.moveTo(s * 0.02, 0); ctx.lineTo(s * 0.56, 0); ctx.stroke();
        ctx.restore();
        // cherries
        const cherryAt = (cx, cy, rad) => {
          ctx.save();
          ctx.shadowColor = 'rgba(30,10,40,0.35)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 5;
          ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2);
          const cg = ctx.createRadialGradient(cx - rad * 0.35, cy - rad * 0.4, rad * 0.08, cx, cy, rad * 1.1);
          cg.addColorStop(0, '#ff9fb0'); cg.addColorStop(0.45, '#f43f5e'); cg.addColorStop(1, '#be123c');
          ctx.fillStyle = cg; ctx.fill();
          ctx.restore();
          ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2);
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = s * 0.06; ctx.stroke();
          ctx.beginPath(); ctx.ellipse(cx - rad * 0.36, cy - rad * 0.4, rad * 0.22, rad * 0.32, 0.55, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255,255,255,0.82)'; ctx.fill();
        };
        cherryAt(-s * 0.36, s * 0.34, s * 0.36);
        cherryAt(s * 0.36, s * 0.46, s * 0.34);
        ctx.restore();
      } else if (type === 'catears') {
        const s = size / 2;
        ctx.save();
        ctx.lineJoin = 'round'; ctx.lineCap = 'round';
        // ears
        for (const dir of [-1, 1]) {
          ctx.save(); ctx.scale(dir, 1);
          ctx.save();
          ctx.shadowColor = 'rgba(30,10,40,0.35)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 5;
          ctx.beginPath();
          ctx.moveTo(s * 0.16, -s * 0.24);
          ctx.quadraticCurveTo(s * 0.34, -s * 0.8, s * 0.62, -s * 0.78);
          ctx.quadraticCurveTo(s * 0.74, -s * 0.42, s * 0.64, -s * 0.14);
          ctx.closePath();
          const eg = ctx.createLinearGradient(0, -s * 0.8, 0, -s * 0.1);
          eg.addColorStop(0, '#fdf2f8'); eg.addColorStop(0.55, '#f0abfc'); eg.addColorStop(1, '#c084fc');
          ctx.fillStyle = eg; ctx.fill();
          ctx.restore();
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = s * 0.065; ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(s * 0.3, -s * 0.3);
          ctx.quadraticCurveTo(s * 0.42, -s * 0.6, s * 0.54, -s * 0.62);
          ctx.quadraticCurveTo(s * 0.6, -s * 0.4, s * 0.53, -s * 0.2);
          ctx.closePath();
          ctx.fillStyle = '#fda4af'; ctx.fill();
          ctx.restore();
        }
        // cat head
        ctx.save();
        ctx.shadowColor = 'rgba(30,10,40,0.32)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 5;
        ctx.beginPath(); ctx.ellipse(0, s * 0.2, s * 0.68, s * 0.56, 0, 0, Math.PI * 2);
        const hg = ctx.createLinearGradient(0, -s * 0.34, 0, s * 0.78);
        hg.addColorStop(0, '#fff7fb'); hg.addColorStop(0.6, '#fde7f3'); hg.addColorStop(1, '#f5d0fe');
        ctx.fillStyle = hg; ctx.fill();
        ctx.restore();
        ctx.beginPath(); ctx.ellipse(0, s * 0.2, s * 0.68, s * 0.56, 0, 0, Math.PI * 2);
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = s * 0.065; ctx.stroke();
        // blush
        for (const dir of [-1, 1]) {
          ctx.beginPath(); ctx.ellipse(dir * s * 0.42, s * 0.32, s * 0.12, s * 0.075, 0, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(251, 113, 133, 0.45)'; ctx.fill();
        }
        // eyes
        for (const dir of [-1, 1]) {
          ctx.beginPath(); ctx.ellipse(dir * s * 0.26, s * 0.16, s * 0.075, s * 0.1, 0, 0, Math.PI * 2);
          ctx.fillStyle = '#3b1d6e'; ctx.fill();
          ctx.beginPath(); ctx.arc(dir * s * 0.26 - s * 0.02, s * 0.13, s * 0.028, 0, Math.PI * 2);
          ctx.fillStyle = '#ffffff'; ctx.fill();
        }
        // nose + mouth
        ctx.beginPath();
        ctx.moveTo(-s * 0.055, s * 0.31); ctx.lineTo(s * 0.055, s * 0.31); ctx.lineTo(0, s * 0.38); ctx.closePath();
        ctx.fillStyle = '#fb7185'; ctx.fill();
        ctx.strokeStyle = '#7c3aed'; ctx.lineWidth = s * 0.035;
        ctx.beginPath();
        ctx.moveTo(0, s * 0.38); ctx.quadraticCurveTo(-s * 0.07, s * 0.47, -s * 0.13, s * 0.4);
        ctx.moveTo(0, s * 0.38); ctx.quadraticCurveTo(s * 0.07, s * 0.47, s * 0.13, s * 0.4);
        ctx.stroke();
        // whiskers
        ctx.strokeStyle = '#b794f4'; ctx.lineWidth = s * 0.032;
        for (const dir of [-1, 1]) {
          ctx.beginPath(); ctx.moveTo(dir * s * 0.5, s * 0.28); ctx.lineTo(dir * s * 0.8, s * 0.2); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(dir * s * 0.5, s * 0.34); ctx.lineTo(dir * s * 0.8, s * 0.4); ctx.stroke();
        }
        ctx.restore();
      } else if (type === 'moon') {
        const s = size / 2;
        const R = s * 0.74, r = s * 0.62, c = s * 0.3;
        const ix = (c * c + R * R - r * r) / (2 * c);
        const iy = Math.sqrt(Math.max(0, R * R - ix * ix));
        const a1 = Math.atan2(iy, ix);
        const a2 = Math.atan2(iy, ix - c);
        ctx.save();
        ctx.shadowColor = 'rgba(30,10,40,0.35)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 5;
        ctx.beginPath();
        ctx.arc(0, 0, R, -a1, -(2 * Math.PI - a1), true);
        ctx.arc(c, 0, r, a2, -a2, true);
        ctx.closePath();
        const mg = ctx.createLinearGradient(-s * 0.6, -s * 0.7, s * 0.4, s * 0.7);
        mg.addColorStop(0, '#fef9c3'); mg.addColorStop(0.5, '#fde047'); mg.addColorStop(1, '#f59e0b');
        ctx.fillStyle = mg; ctx.fill();
        ctx.restore();
        ctx.beginPath();
        ctx.arc(0, 0, R, -a1, -(2 * Math.PI - a1), true);
        ctx.arc(c, 0, r, a2, -a2, true);
        ctx.closePath();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = s * 0.065; ctx.lineJoin = 'round'; ctx.stroke();
        // sleeping face on the moon
        ctx.strokeStyle = '#a16207'; ctx.lineWidth = s * 0.045; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(-s * 0.42, -s * 0.08, s * 0.09, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
        ctx.beginPath(); ctx.arc(-s * 0.08, -s * 0.08, s * 0.09, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
        ctx.beginPath(); ctx.arc(-s * 0.25, s * 0.1, s * 0.06, Math.PI * 0.1, Math.PI * 0.9); ctx.stroke();
        // twinkles
        drawSparkle(ctx, s * 0.42, -s * 0.5, s * 0.18, '#ffffff', 0.98);
        drawSparkle(ctx, s * 0.62, -s * 0.12, s * 0.11, '#fef08a', 0.98);
        drawSparkle(ctx, s * 0.28, s * 0.56, s * 0.1, '#ffffff', 0.9);
        ctx.restore();
      } else if (type === 'music') {
        const s = size / 2;
        ctx.save();
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        const stemGrad = ctx.createLinearGradient(0, -s * 0.6, 0, s * 0.5);
        stemGrad.addColorStop(0, '#f0abfc'); stemGrad.addColorStop(1, '#8b5cf6');
        // stems (white rim + colored core)
        const stems = [[-s * 0.22, s * 0.4, -s * 0.44], [s * 0.56, s * 0.28, -s * 0.58]];
        stems.forEach(([x, y1, y2]) => {
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = s * 0.2;
          ctx.beginPath(); ctx.moveTo(x, y1); ctx.lineTo(x, y2); ctx.stroke();
        });
        stems.forEach(([x, y1, y2]) => {
          ctx.strokeStyle = stemGrad; ctx.lineWidth = s * 0.1;
          ctx.beginPath(); ctx.moveTo(x, y1); ctx.lineTo(x, y2); ctx.stroke();
        });
        // beam
        ctx.save();
        ctx.shadowColor = 'rgba(30,10,40,0.35)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 5;
        ctx.beginPath();
        ctx.moveTo(-s * 0.32, -s * 0.56);
        ctx.lineTo(s * 0.66, -s * 0.7);
        ctx.lineTo(s * 0.66, -s * 0.44);
        ctx.lineTo(-s * 0.32, -s * 0.3);
        ctx.closePath();
        const bg = ctx.createLinearGradient(-s * 0.3, 0, s * 0.66, 0);
        bg.addColorStop(0, '#c084fc'); bg.addColorStop(0.5, '#e879f9'); bg.addColorStop(1, '#fb7185');
        ctx.fillStyle = bg; ctx.fill();
        ctx.restore();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = s * 0.06; ctx.stroke();
        // note heads
        const heads = [[-s * 0.42, s * 0.44], [s * 0.36, s * 0.32]];
        heads.forEach(([cx, cy]) => {
          ctx.save();
          ctx.shadowColor = 'rgba(30,10,40,0.35)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 5;
          ctx.beginPath(); ctx.ellipse(cx, cy, s * 0.26, s * 0.19, -0.35, 0, Math.PI * 2);
          const hg = ctx.createLinearGradient(cx - s * 0.2, cy - s * 0.2, cx + s * 0.2, cy + s * 0.2);
          hg.addColorStop(0, '#fbcfe8'); hg.addColorStop(0.5, '#e879f9'); hg.addColorStop(1, '#7c3aed');
          ctx.fillStyle = hg; ctx.fill();
          ctx.restore();
          ctx.beginPath(); ctx.ellipse(cx, cy, s * 0.26, s * 0.19, -0.35, 0, Math.PI * 2);
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = s * 0.06; ctx.stroke();
        });
        ctx.restore();
      } else if (type === 'clover') {
        const s = size / 2;
        ctx.save();
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        // stem
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = s * 0.14;
        ctx.beginPath(); ctx.moveTo(0, s * 0.08); ctx.quadraticCurveTo(-s * 0.08, s * 0.5, s * 0.16, s * 0.82); ctx.stroke();
        ctx.strokeStyle = '#16a34a'; ctx.lineWidth = s * 0.075;
        ctx.beginPath(); ctx.moveTo(0, s * 0.08); ctx.quadraticCurveTo(-s * 0.08, s * 0.5, s * 0.16, s * 0.82); ctx.stroke();
        // four heart leaves
        const ls = s * 0.34;
        for (let i = 0; i < 4; i++) {
          ctx.save();
          ctx.rotate(Math.PI / 4 + (Math.PI / 2) * i);
          ctx.translate(0, -ls * 0.95);
          ctx.save();
          ctx.shadowColor = 'rgba(30,10,40,0.32)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
          heartPath(ctx, 0, 0, ls);
          const cg = ctx.createLinearGradient(0, -ls, 0, ls);
          cg.addColorStop(0, i % 2 ? '#86efac' : '#4ade80'); cg.addColorStop(1, i % 2 ? '#22c55e' : '#16a34a');
          ctx.fillStyle = cg; ctx.fill();
          ctx.restore();
          heartPath(ctx, 0, 0, ls);
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = ls * 0.16; ctx.stroke();
          // leaf vein
          ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = ls * 0.08;
          ctx.beginPath(); ctx.moveTo(0, -ls * 0.42); ctx.lineTo(0, -ls * 0.02); ctx.stroke();
          ctx.restore();
        }
        // center dot
        ctx.beginPath(); ctx.arc(0, 0, s * 0.075, 0, Math.PI * 2);
        ctx.fillStyle = '#fde047'; ctx.fill();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = s * 0.035; ctx.stroke();
        drawSparkle(ctx, -s * 0.6, -s * 0.56, s * 0.13, '#ffffff', 0.95);
        drawSparkle(ctx, s * 0.64, -s * 0.5, s * 0.1, '#fef08a', 0.95);
        ctx.restore();
      }
      ctx.restore();
    }

    /* ---------- phrase + watermark ---------- */
    function drawPhrase() {
      if (state.phrase === null) return;
      const text = PC_PHRASES[state.phrase];
      if (!text) return;
      const fs = fontStyle(state.fontId);
      const fam = fs.stack;
      const wt = String(fs.weight);
      if (state.frame === 'polaroid') {
        ctx.save();
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const size = fitFont(ctx, text, 58, PC_W - 150, wt, fam);
        const tw = ctx.measureText(text).width;
        ctx.fillStyle = '#3a3355';
        ctx.fillText(text, PC_W / 2, 1206);
        // cute accent underline
        ctx.strokeStyle = hexToRgba(readableAccent(state.primary, state.accent), 0.85);
        ctx.lineWidth = 6; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(PC_W / 2 - tw / 2, 1206 + size * 0.68);
        ctx.quadraticCurveTo(PC_W / 2, 1206 + size * 0.78, PC_W / 2 + tw / 2, 1206 + size * 0.68);
        ctx.stroke();
        ctx.restore();
        return;
      }
      ctx.save();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const size = fitFont(ctx, text, 56, PC_W - 230, wt, fam);
      const tw = ctx.measureText(text).width;
      const bw = tw + 84, bh = size + 46, by = 1210;
      ctx.save();
      ctx.shadowColor = hexToRgba(state.accent, 0.55); ctx.shadowBlur = 26; ctx.shadowOffsetY = 4;
      ctx.fillStyle = 'rgba(18, 10, 40, 0.6)';
      roundRectPath(ctx, PC_W / 2 - bw / 2, by - bh / 2, bw, bh, bh / 2);
      ctx.fill();
      ctx.restore();
      const bg = ctx.createLinearGradient(PC_W / 2 - bw / 2, 0, PC_W / 2 + bw / 2, 0);
      bg.addColorStop(0, state.primary); bg.addColorStop(1, state.accent);
      ctx.strokeStyle = bg; ctx.lineWidth = 4;
      roundRectPath(ctx, PC_W / 2 - bw / 2, by - bh / 2, bw, bh, bh / 2);
      ctx.stroke();
      ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;
      ctx.fillStyle = '#ffffff';
      ctx.fillText(text, PC_W / 2, by + 1);
      ctx.restore();
    }

    function drawWatermark() {
      ctx.save();
      if (state.frame === 'polaroid') {
        ctx.font = '700 16px ' + UI_FONT;
        ctx.fillStyle = 'rgba(120,110,100,0.6)';
        ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
        ctx.fillText('K-POP FAN STUDIO', PC_W - 56, PC_H - 36);
      } else {
        const wm = 'K-POP FAN STUDIO';
        ctx.font = '700 14px ' + UI_FONT;
        const w = ctx.measureText(wm).width;
        ctx.fillStyle = 'rgba(20, 12, 44, 0.42)';
        roundRectPath(ctx, PC_W / 2 - w / 2 - 16, PC_H - 34, w + 32, 24, 12);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.95)';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(wm, PC_W / 2, PC_H - 21);
      }
      ctx.restore();
    }

    /* ---------- main render ---------- */
    function render() {
      const f = PC_FRAMES[state.frame];
      ctx.clearRect(0, 0, PC_W, PC_H);
      const cutout = !!(state.img && state.photoActive && state.photoShape !== 'rect');
      if (cutout) {
        // Full-bleed preset background with the shaped photo directly on top —
        // no inner frame rect and no square frame border (no double frame).
        drawPresetBackground({ x: 0, y: 0, w: PC_W, h: PC_H });
        drawPhoto(f);
      } else {
        drawFrameBase(f);
        ctx.save();
        roundRectPath(ctx, f.rect.x, f.rect.y, f.rect.w, f.rect.h, f.radius);
        ctx.clip();
        drawPhoto(f);
        ctx.restore();
        drawFrameDecor(f);
      }
      PC_STICKER_ORDER.forEach((type) => {
        if (!state.stickers[type]) return;
        const p = state.pos[type];
        drawSticker(type, p.x * PC_W, p.y * PC_H, PC_STICKER_SIZE[type], p.rot);
      });
      drawPhrase();
      drawWatermark();
    }

    /* ---------- photo loading ---------- */
    function loadPhotoFile(file) {
      if (!file) return;
      if (!file.type || !file.type.startsWith('image/')) {
        showToast('Please choose an image file (JPG, PNG, WEBP).');
        return;
      }
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        if (state.imgUrl) URL.revokeObjectURL(state.imgUrl);
        state.img = img;
        state.imgUrl = url;
        state.imgName = file.name || 'photo';
        state.zoom = 1;
        state.panX = 0;
        state.panY = 0;
        state.photoActive = true;
        zoomInput.value = '100';
        zoomVal.textContent = '100%';
        fileNameEl.textContent = state.imgName;
        dropzone.hidden = true;
        loadedBox.hidden = false;
        syncBgUI();
        render();
        showToast('Photo loaded — 100% on your device 🔒');
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        showToast("Couldn't read that image. Try another file.");
      };
      img.src = url;
    }

    function removePhoto() {
      if (state.imgUrl) URL.revokeObjectURL(state.imgUrl);
      state.img = null; state.imgUrl = ''; state.imgName = '';
      state.zoom = 1; state.panX = 0; state.panY = 0;
      state.photoActive = false;
      zoomInput.value = '100'; zoomVal.textContent = '100%';
      fileInput.value = '';
      dropzone.hidden = false;
      loadedBox.hidden = true;
      syncBgUI();
      render();
    }

    // background mode: preset backgrounds + toggle between photo and preset
    const bgBtns = $$('#pcBackgrounds .bg-option');
    const usePresetBtn = $('#pcUsePreset');
    const bgHint = $('#pcBgHint');
    const bgBiasSwatch = $('#pcBgBiasSwatch');
    function syncBgUI() {
      bgBtns.forEach((b) => {
        const on = b.dataset.bg === state.bgPreset;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      if (usePresetBtn) {
        usePresetBtn.hidden = !state.img;
        usePresetBtn.textContent = state.photoActive ? '🖼️ Use Preset Background' : '📸 Use My Photo';
        usePresetBtn.setAttribute('aria-pressed', state.photoActive ? 'false' : 'true');
      }
      if (bgHint) {
        if (state.img && state.photoActive) bgHint.textContent = 'Picking a background keeps your photo on top. Click “Use Preset Background” if you want the background only.';
        else if (state.img) bgHint.textContent = 'Showing the preset background only — click “Use My Photo” to bring your photo back on top.';
        else bgHint.textContent = 'No photo? Pick a preset background. Picking a background keeps your photo on top.';
      }
    }
    bgBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.bgPreset = btn.dataset.bg;
        // keep the uploaded photo on top — picking a background only changes what is behind it
        syncBgUI();
        render();
      });
    });
    if (usePresetBtn) usePresetBtn.addEventListener('click', () => {
      if (!state.img) return;
      state.photoActive = !state.photoActive;
      syncBgUI();
      render();
      showToast(state.photoActive ? 'Photo back on top 📸' : 'Showing preset background 🎨');
    });

    dropzone.addEventListener('click', () => fileInput.click());
    dropzone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInput.click(); }
    });
    fileInput.addEventListener('change', () => {
      if (fileInput.files && fileInput.files[0]) loadPhotoFile(fileInput.files[0]);
    });
    $('#pcChangeBtn').addEventListener('click', () => fileInput.click());
    $('#pcRemoveBtn').addEventListener('click', removePhoto);

    // drag & drop
    [dropzone, canvas].forEach((el) => {
      el.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropzone.classList.add('is-drag');
      });
      el.addEventListener('dragleave', () => dropzone.classList.remove('is-drag'));
      el.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzone.classList.remove('is-drag');
        const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        if (file) loadPhotoFile(file);
      });
    });

    zoomInput.addEventListener('input', () => {
      state.zoom = Math.max(1, Math.min(2.2, Number(zoomInput.value) / 100 || 1));
      zoomVal.textContent = Math.round(state.zoom * 100) + '%';
      clampPan();
      render();
    });

    // frame selection
    const frameBtns = $$('#pcFrames .frame-option');
    frameBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.frame = btn.dataset.frame;
        frameBtns.forEach((b) => {
          const on = b === btn;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        clampPan();
        render();
      });
    });

    // photo shape selection (Rectangle / Rounded / Circle / Heart) + cutout move mode & size
    const shapeBtns = $$('#pcShapes .shape-chip');
    const shapePanel = $('#pcShapePanel');
    const shapeModeBtns = $$('#pcShapeMode .seg-btn');
    const shapeSizeInput = $('#pcShapeSize');
    const shapeSizeVal = $('#pcShapeSizeVal');
    function syncShapeUI() {
      shapeBtns.forEach((b) => {
        const on = b.dataset.shape === state.photoShape;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      const isCutout = state.photoShape !== 'rect';
      if (shapePanel) shapePanel.hidden = !isCutout;
      if (shapeSizeInput) shapeSizeInput.value = String(state.shapeSize);
      if (shapeSizeVal) shapeSizeVal.textContent = state.shapeSize + '%';
      shapeModeBtns.forEach((b) => {
        const on = b.dataset.mode === state.shapeMode;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      canvas.classList.toggle('is-shape-move', isCutout && state.shapeMode === 'shape');
    }
    shapeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.photoShape = btn.dataset.shape;
        syncShapeUI();
        clampPan();
        render();
      });
    });
    shapeModeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.shapeMode = btn.dataset.mode === 'shape' ? 'shape' : 'photo';
        syncShapeUI();
        showToast(state.shapeMode === 'shape' ? 'Drag on the card to move the shape cutout ✥' : 'Drag on the card to reposition your photo inside the shape ✋');
      });
    });
    if (shapeSizeInput) shapeSizeInput.addEventListener('input', () => {
      state.shapeSize = Math.max(50, Math.min(115, Number(shapeSizeInput.value) || 88));
      if (shapeSizeVal) shapeSizeVal.textContent = state.shapeSize + '%';
      clampPan();
      render();
    });

    // sticker toggles
    const stickerBtns = $$('#pcStickers .sticker-chip');
    stickerBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const type = btn.dataset.sticker;
        state.stickers[type] = !state.stickers[type];
        btn.classList.toggle('is-active', state.stickers[type]);
        btn.setAttribute('aria-pressed', state.stickers[type] ? 'true' : 'false');
        render();
      });
    });

    $('#pcShuffle').addEventListener('click', () => {
      const active = PC_STICKER_ORDER.filter((t) => state.stickers[t]);
      if (!active.length) { showToast('Add a sticker first, then shuffle ✨'); return; }
      const slots = [
        { x: 0.15, y: 0.17 }, { x: 0.85, y: 0.155 }, { x: 0.17, y: 0.70 },
        { x: 0.83, y: 0.745 }, { x: 0.5, y: 0.128 }, { x: 0.5, y: 0.70 },
        { x: 0.15, y: 0.42 }, { x: 0.85, y: 0.42 }, { x: 0.5, y: 0.31 },
        { x: 0.15, y: 0.56 }, { x: 0.85, y: 0.58 }, { x: 0.5, y: 0.50 }
      ];
      const shuffled = slots.slice().sort(() => Math.random() - 0.5);
      active.forEach((t, i) => {
        const s = shuffled[i % shuffled.length];
        state.pos[t] = { x: s.x, y: s.y, rot: (Math.random() - 0.5) * 0.36 };
      });
      render();
      showToast('Stickers shuffled 🔀');
    });

    // phrase selection
    const phraseBtns = $$('#pcPhrases .phrase-chip');
    phraseBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.phrase;
        state.phrase = val === 'none' ? null : Number(val);
        phraseBtns.forEach((b) => {
          const on = b === btn;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        render();
      });
    });

    // frame accent colors (Primary & Accent) — curated fandom palettes + custom pickers
    const pcPrimaryInput = $('#pcPrimaryColor');
    const pcAccentInput = $('#pcAccentColor');
    const pcPrimaryDot = $('#pcPrimaryDot');
    const pcAccentDot = $('#pcAccentDot');
    let pcThemeBtns = [];
    function setPcAccent(primary, accent, fromTheme) {
      state.primary = primary;
      state.accent = accent;
      if (pcPrimaryInput) pcPrimaryInput.value = primary;
      if (pcAccentInput) pcAccentInput.value = accent;
      if (pcPrimaryDot) { pcPrimaryDot.style.background = primary; pcPrimaryDot.style.color = primary; }
      if (pcAccentDot) { pcAccentDot.style.background = accent; pcAccentDot.style.color = accent; }
      if (bgBiasSwatch) bgBiasSwatch.style.background = 'linear-gradient(135deg, ' + primary + ', ' + accent + ')';
      pcThemeBtns.forEach((b) => {
        const on = !!fromTheme && b.dataset.primary.toLowerCase() === primary.toLowerCase() && b.dataset.accent.toLowerCase() === accent.toLowerCase();
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      render();
    }
    pcThemeBtns = buildThemeButtons($('#pcAccentThemes'), (t) => setPcAccent(t.primary, t.accent, true));
    if (pcPrimaryInput) pcPrimaryInput.addEventListener('input', () => setPcAccent(pcPrimaryInput.value, state.accent, true));
    if (pcAccentInput) pcAccentInput.addEventListener('input', () => setPcAccent(state.primary, pcAccentInput.value, true));

    // font style for Hangul phrases
    const pcFontBtns = buildFontButtons($('#pcFonts'), (f, btn) => {
      state.fontId = f.id;
      pcFontBtns.forEach((b) => { const on = b === btn; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      render();
      refreshFonts();
    }, state.fontId);
    fontRerenders.push(render);

    // pointer interactions: drag stickers · drag the shape cutout (Move shape) · drag photo to pan
    let drag = null;
    function canvasPoint(e) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: (e.clientX - rect.left) * (PC_W / rect.width),
        y: (e.clientY - rect.top) * (PC_H / rect.height)
      };
    }
    canvas.addEventListener('pointerdown', (e) => {
      const p = canvasPoint(e);
      for (let i = PC_STICKER_ORDER.length - 1; i >= 0; i--) {
        const type = PC_STICKER_ORDER[i];
        if (!state.stickers[type]) continue;
        const sp = state.pos[type];
        const cx = sp.x * PC_W, cy = sp.y * PC_H;
        const rad = PC_STICKER_SIZE[type] * 0.62;
        if (Math.hypot(p.x - cx, p.y - cy) <= rad) {
          drag = { kind: 'sticker', type, dx: p.x - cx, dy: p.y - cy };
          canvas.setPointerCapture(e.pointerId);
          e.preventDefault();
          return;
        }
      }
      if (state.img) {
        if (state.photoShape !== 'rect' && state.shapeMode === 'shape') {
          drag = { kind: 'shape', sx: p.x, sy: p.y, cx: state.shapeX, cy: state.shapeY };
        } else {
          drag = { kind: 'pan', sx: p.x, sy: p.y, px: state.panX, py: state.panY };
        }
        canvas.classList.add('is-dragging');
        canvas.setPointerCapture(e.pointerId);
        e.preventDefault();
      }
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const p = canvasPoint(e);
      if (drag.kind === 'sticker') {
        const sp = state.pos[drag.type];
        sp.x = Math.max(0.06, Math.min(0.94, (p.x - drag.dx) / PC_W));
        sp.y = Math.max(0.06, Math.min(0.94, (p.y - drag.dy) / PC_H));
      } else if (drag.kind === 'shape') {
        const r = layoutRect();
        state.shapeX = Math.max(0, Math.min(1, drag.cx + (p.x - drag.sx) / r.w));
        state.shapeY = Math.max(0, Math.min(1, drag.cy + (p.y - drag.sy) / r.h));
        clampPan();
      } else if (drag.kind === 'pan') {
        state.panX = drag.px + (p.x - drag.sx);
        state.panY = drag.py + (p.y - drag.sy);
        clampPan();
      }
      render();
    });
    function endDrag() {
      drag = null;
      canvas.classList.remove('is-dragging');
    }
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    // download (wait for fonts so the selected font renders in the PNG)
    $('#pcDownload').addEventListener('click', () => {
      afterFontsLoaded(() => {
        render();
        downloadCanvasPng(canvas, 'kpop-photocard-' + state.frame + '.png', 'Photocard PNG saved! Check your downloads 📸', 'Could not export PNG.');
      });
    });

    // reset
    $('#pcReset').addEventListener('click', () => {
      state.frame = 'holographic';
      state.phrase = null;
      state.photoShape = 'rect';
      state.shapeX = 0.5; state.shapeY = 0.5; state.shapeSize = 88; state.shapeMode = 'photo';
      PC_STICKER_ORDER.forEach((t) => {
        state.stickers[t] = false;
        state.pos[t] = Object.assign({}, PC_STICKER_DEFAULT[t]);
      });
      state.zoom = 1; state.panX = 0; state.panY = 0;
      state.bgPreset = 'aurora';
      state.photoActive = !!state.img;
      zoomInput.value = '100'; zoomVal.textContent = '100%';
      frameBtns.forEach((b) => {
        const on = b.dataset.frame === 'holographic';
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      stickerBtns.forEach((b) => { b.classList.remove('is-active'); b.setAttribute('aria-pressed', 'false'); });
      phraseBtns.forEach((b) => {
        const on = b.dataset.phrase === 'none';
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      syncShapeUI();
      syncBgUI();
      render();
      showToast('Photocard reset to defaults ↺');
    });

    setPcAccent(state.primary, state.accent, true);
    syncBgUI();
    syncShapeUI();
  }

  /* =====================================================
     TOOL 2A — KOREAN FAN LETTER GENERATOR
     ===================================================== */
  function P(ko, rom, en) { return { ko: ko, rom: rom, en: en }; }

  const FL_PARTS = {
    sweet: {
      greet: [
        P('{v},', '{v},', '{nick},'),
        P('{v},', '{v},', 'Dear {nick},'),
        P('{v},', '{v},', '{nick},')
      ],
      close: [
        P('항상 응원할게!', 'Hangsang eungwonhalge!', "I'll always be cheering for you!"),
        P('사랑해!', 'Saranghae!', 'I love you!'),
        P('오래오래 함께 하자!', 'Oraeorae hamkke haja!', "Let's stay together for a long, long time!")
      ]
    },
    respectful: {
      greet: [
        P('{nick} 님,', '{nick} nim,', 'Dear {nick},'),
        P('{nick} 님,', '{nick} nim,', 'To {nick},'),
        P('{nick} 님,', '{nick} nim,', 'Dear {nick},')
      ],
      close: [
        P('늘 응원하겠습니다.', 'Neul eungwonhagesseumnida.', 'I will always be cheering for you.'),
        P('진심으로 감사드립니다.', 'Jinsimeuro gamsadeurimnida.', 'Thank you from the bottom of my heart.'),
        P('부디 건강하시길 바랍니다.', 'Budi geonganghasigil baramnida.', 'I sincerely wish you good health.')
      ]
    },
    playful: {
      greet: [
        P('{v}!', '{v}!', '{nick}!'),
        P('{v},', '{v},', '{nick},'),
        P('{v}!', '{v}!', '{nick}!')
      ],
      close: [
        P('최애 최고!', 'Choeae choego!', 'Best bias ever!'),
        P('오늘도 화이팅!', 'Oneuldo hwaiting!', 'Fighting today, too!'),
        P('우리 함께 달리자!', 'Uri hamkke dallija!', "Let's run together!")
      ]
    },
    hype: {
      greet: [
        P('{v}!!', '{v}!!', '{nick}!!'),
        P('{v}!! 오늘도 달린다!', '{v}!! Oneuldo dallinda!', "{nick}!! Let's gooo!"),
        P('{v}! 준비됐지?!', '{v}! Junbidwaetji?!', '{nick}! Are you ready?!')
      ],
      close: [
        P('진짜 최고!! 완전 레전드!', 'Jinjja choego!! Wanjeon redeondeu!', 'Truly the best!! Absolute legend!'),
        P('이게 바로 최애의 힘이야!! 앞으로도 쭉 달린다!', 'Ige baro choeaeui himiya!! Apeurodo jjuk dallinda!', 'This is the power of a bias!! Charging ahead from here on out!'),
        P('최애는 못 참지! 무한 응원 간다!!', 'Choeaeneun mot chamji! Muhan eungwon ganda!!', "Can't resist my bias! Infinite cheering incoming!!")
      ]
    },
    poetic: {
      greet: [
        P('사랑하는 {v},', 'Saranghaneun {v},', 'My dearest {nick},'),
        P('{nick}에게,', '{nick}ege,', 'To {nick},'),
        P('별빛 아래 {v},', 'Byeolbit arae {v},', 'Under the starlight, {nick},')
      ],
      close: [
        P('언제나 같은 자리에서 응원할게요. 정말 고마워요.', 'Eonjena gateun jarieseo eungwonhalgeyo. Jeongmal gomawoyo.', 'I will always be cheering for you from the same place. Thank you so much.'),
        P('오늘도 내 마음 한켠에 그대가 반짝이고 있어요.', 'Oneuldo nae maeum hankyeone geudaega banjjagigo isseoyo.', 'Today, too, you are shining in a corner of my heart.'),
        P('그대가 있어서 나의 계절은 늘 따뜻해요.', 'Geudaega isseoseo naui gyejeoreun neul ttatteutaeyo.', 'Because you are here, my seasons always stay warm.')
      ]
    },
    bestie: {
      greet: [
        P('{v}!!', '{v}!!', '{nick}!!'),
        P('야, {v}!', 'Ya, {v}!', 'Hey, {nick}!'),
        P('{v}~', '{v}~', '{nick}~')
      ],
      close: [
        P('오늘도 진짜 고생 많았어! 언제나 네 편인 거 알지?', 'Oneuldo jinjja gosaeng manhasseo! Eonjena ne pyeonin geo alji?', "You worked so hard today, too! You know I'm always on your side, right?"),
        P('암튼 난 무조건 네 편이야. 내일도 같이 힘내자!', 'Amteun nan mujogeon ne pyeoniya. Naeildo gachi himnaeja!', "Anyway, I'm 100% on your side. Let's power through tomorrow together too!"),
        P('자주 연락해, 알았지? 나는 늘 응원 대기 중이니까!', 'Jaju yeollakhae, aratji? Naneun neul eungwon daejung-inikka!', "Text me often, okay? I'm always on cheering standby!")
      ]
    }
  };

  const FL_BODIES = {
    comeback: {
      sweet: [
        P('컴백 정말 축하해! 기다리던 만큼 너무 설레고, 벌써부터 행복해.', "Keombaek jeongmal chukhahae! Gidarideon mankeum neomu seollego, beolsseobuteo haengbokhae.", "Congratulations on your comeback! I'm so excited — I've been waiting for this, and I'm already happy."),
        P('새 앨범을 들으며 얼마나 기다렸는지 실감했어. 이번 활동도 건강하게, 무대 위에서 제일 빛나길 바랄게.', 'Sae aelbeomeul deureumyeo eolmana gidaryeonneunji silgamhaesseo. Ibeon hwaldongdo geonganghage, mudae wie jeil bitnage bireulge.', "Listening to your new album made me realize how long I'd waited. I hope you stay healthy and shine brightest on stage this era."),
        P('드디어 {nick}의 컴백이라니, 심장이 두근거려. 이번 컴백은 더 특별하게 빛날 거라 믿어.', 'Deudieo {nick}ui keombaekirani, simjangi dugeungeoryeo. Ibeon keombaekeun deo teukbyeolhage bitnal geora mideo.', 'Your comeback, {nick}, is finally here — my heart is pounding. I believe this one will shine even more brightly.')
      ],
      respectful: [
        P('컴백을 진심으로 축하드립니다. 오랜 준비의 결실을 무대에서 보여 주셔서 감사합니다.', 'Keombaekeul jinsimeuro chukhadeurimnida. Oraen junbiui gyeolsireul mudae eseo boyeo jusyeoseo gamsahamnida.', 'I sincerely congratulate you on your comeback. Thank you for sharing the fruit of your long preparation on stage.'),
        P('새 앨범을 기다리며 많은 기대를 했습니다. 첫 소절부터 깊은 울림이 느껴져 큰 감동을 받았습니다.', 'Sae aelbeomeul gidarimyeo maneun gidaereul haetseumnida. Cheot sojeolbuteo gipeun ullimi neukkyeojyeo keun gamdongeul badatseumnida.', 'I had high expectations while waiting for your new album. From the very first line, I felt a deep resonance and was deeply moved.'),
        P('다시 무대에서 뵙게 되어 정말 기쁩니다. 그동안의 노력이 고스란히 느껴집니다.', 'Dasi mudae eseo boepge doeeo jeongmal gippeumnida. Geudonganui noryeogi goseuranhi neukkyeojimnida.', 'I am truly glad to see you on stage again. I can feel all the effort you have poured in.')
      ],
      playful: [
        P('컴백한다고? 오늘부터 내 플레이리스트는 너로 고정이야! 빨리 무대 보여 줘, 기다리다 목 빠질 것 같아!', 'Keombaekhandago? Oneulbuteo nae peulleiriseuteuneun neoro gojeongiya! Ppalli mudae boyeo jwo, gidarida mok ppajil geot gata!', "A comeback?! My playlist is locked on you from today! Show me that stage already — I've been waiting so long my neck's about to fall off!"),
        P('새 앨범 소식에 심장이 멈출 뻔했어! 이번에도 내 최애 자리는 굳건하다. 무대에서 순식간에 심쿵하게 해 줘!', 'Sae aelbeom sosige simjangi meomchul ppeonhaesseo! Ibeonedo nae choeae jarineun gutgeonhada. Mudae eseo sunsikgane simkung hage hae jwo!', 'The new album news nearly stopped my heart! My bias spot remains firmly yours. Make my heart flutter in a second on stage!'),
        P('컴백 기념으로 오늘은 떡볶이 먹을 거야! 물론 스트리밍도 빼놓지 않고! 이번 활동도 함께 달리자!', 'Keombaek ginyeomeuro oneureun tteokbokki meogeul geoya! Mullon seuteurimingdo ppaenochi anko! Ibeon hwaldongdo hamkke dallija!', "For the comeback celebration, I'm having tteokbokki today! Streaming included, of course! Let's run this era together!")
      ],
      hype: [
        P('드디어 컴백이다!! 앨범부터 무대까지 전부 기대 이상일 거라 확신해! 시작부터 끝까지 다 터질 준비됐어!', 'Deudieo keombaekida!! Aelbeombuteo mudaekkaji jeonbu gidae isangil geora hwaksinhae! Sijakbuteo kkeutkkaji da teojil junbidwaesseo!', "It's finally comeback day!! I'm sure the album and the stages will exceed every expectation! I'm ready for it to blow up from start to finish!"),
        P('컴백 소식에 온몸이 두근두근!! 스트리밍, 다운로드, 투표까지 총력전 간다! 이번 활동 완전 접수하자!', 'Keombaek sosige onmomi dugeundugeun!! Seuteuriming, daunrodeu, tupyokkaji chongnyeokjeon ganda! Ibeon hwaldong wanjeon jeopsuhaja!', "My whole body is pounding at the comeback news!! Streaming, downloads, voting — full force! Let's own this era!"),
        P('이번 컴백은 진짜 레전드 각이야!! {nick}의 무대를 생각만 해도 벌써부터 심장이 터질 것 같아!', 'Ibeon keombaekeun jinjja redeondeu gagiya!! {nick}ui mudaereul saenggakman haedo beolsseobuteo simjangi teojil geot gata!', "This comeback is heading straight for legend status!! Just thinking about {nick}'s stage makes my heart about to burst!")
      ],
      poetic: [
        P('새로운 계절이 다시 시작되는 순간, 제 마음에도 오래 기다린 봄이 찾아온 것 같아요. 그 계절의 모든 노래를 천천히, 오래 듣고 싶어요.', 'Saeloun gyejeori dasi sijakdoeneun sungan, je maeumedo orae gidarin bomi chajaon geot gatayo. Geu gyejeolui modeun noraereul cheoncheonhi, orae deutgo sipeoyo.', 'The moment your new season begins again, it feels like a long-awaited spring has arrived in my heart too. I want to listen to every song of that season — slowly, for a long time.'),
        P('오랜 침묵 끝에 피어난 그 목소리는, 밤하늘의 별처럼 조용하지만 누구보다 선명하게 빛나요.', 'Oraen chimmuk kkeute pieonan geu moksorineun, bamhaneurui byeolcheoreom joyonghajiman nuguboda seonmyeonghage bitnayo.', "That voice, blossoming after a long silence, shines quietly like a star in the night sky — yet clearer than anyone else's."),
        P('기다림의 시간만큼 더 깊어진 모습을 이번 컴백에서 만나게 될 거예요. 그 모든 순간을 마음에 새겨 둘게요.', 'Gidarimui siganmankeum deo gipeojin moseubeul ibeon keombaekeseo mannage doel geoyeyo. Geu modeun sunganeul maeume saegyeo dulgeyo.', "In this comeback I'll meet the you who has grown deeper through the waiting. I'll engrave every one of those moments in my heart.")
      ],
      bestie: [
        P('컴백 축하해, 일단 앨범부터 들을게! 티저 보고 이미 설레서 잠 못 잤거든. 이번 타이틀곡 반드시 터진다!', 'Keombaek chukhahae, ildan aelbeombuteo deureulge! Tijeo bogo imi seolleseo jam mot jatgeodeun. Ibeon taiteulgok bandeusi teojinda!', "Congrats on the comeback — okay, I'm playing the album first! I already couldn't sleep because the teaser got me so excited. This title track is definitely blowing up!"),
        P('야, 이번 컴백 진짜 기다렸다? 나는 무대 직캠 기다리느라 벌써 목 빠질 것 같아. 빨리 보여 줘!', 'Ya, ibeon keombaek jinjja gidaryeotda? Naneun mudae jikgaem gidarineura beolsseo mok ppajil geot gata. Ppalli boyeo jwo!', "Hey, did you wait for this comeback? I'm already dying waiting for the stage fan-cams. Show us already!"),
        P('이번 컴백도 내가 끝까지 같이 달린다! 스밍하고, 기록 남기고, 안 빠지고! 내가 알바다!', 'Ibeon keombaekdo naega kkeutkkaji gachi dallinda! Seuminghago, girok namgigo, an ppajigo! Naega albada!', "I'm running with you to the end this comeback too! Streaming, logging, never missing a thing! That's what I'm here for!")
      ]
    },
    birthday: {
      sweet: [
        P('생일 진심으로 축하해! 태어나 줘서 고마워.', 'Saengil jinsimeuro chukhahae! Taeeona jwoseo gomawo.', 'Happy birthday, truly! Thank you for being born.'),
        P('오늘 하루는 세상에서 제일 행복하게 보내길 바랄게. 소원 전부 다 이루어져.', 'Oneul haruneun sesangeseo jeil haengbokhage bonaegil baralge. Sowon jeonbu da irueojyeo.', 'I hope you spend today happier than anyone in the world. May all your wishes come true.'),
        P('우리 {nick}의 생일이라니, 나까지 기분이 좋아. 축하해 주러 왔어!', 'Uri {nick}ui saengirirani, nakkaji gibuni joa. Chukhahae jureo wasseo!', "It's our {nick}'s birthday — even I'm happy! I came to celebrate you!")
      ],
      respectful: [
        P('생일을 진심으로 축하드립니다. 태어나 주셔서 감사하고, 오늘 하루가 축복으로 가득하길 기원합니다.', 'Saengireul jinsimeuro chukhadeurimnida. Taeeona jusyeoseo gamsahago, oneul haruga chukbogeuro gadeuk hagil giwonhamnida.', 'I sincerely congratulate you on your birthday. Thank you for being born, and I wish that today is full of blessings.'),
        P('생일을 맞이하여 마음 깊이 축하드립니다. 늘 좋은 모습에 큰 힘을 받고 있습니다.', 'Saengireul majihayeo maeum gipi chukhadeurimnida. Neul joeun moseube keun himeul batgo itseumnida.', 'I congratulate you from the bottom of my heart on your birthday. I always draw great strength from you.'),
        P('한 해 동안 웃는 날이 더 많으시길 바랍니다. 늘 응원하고 있겠습니다.', 'Han hae dongan unneun nari deo manheusigil baramnida. Neul eungwonhago itgetseumnida.', 'I hope the coming year holds more days of laughter for you. I am always cheering for you.')
      ],
      playful: [
        P('생일이라고? 이건 내가 케이크 들고 축하하러 가야 하는 건데! 오늘은 {nick}{s} 세상에서 제일 주인공이야!', 'Saengirirago? Igeon naega keikeu deulgo chukhahareo gaya haneun geonde! Oneureun {nick}{s} sesangeseo jeil juingongiya!', "It's your birthday?! Then I should grab a cake and come celebrate! Today you're the star of the whole world, {nick}!"),
        P('생일 축하해! 오늘 하루만큼은 최애도 잠깐 내려놓고... 농담! 생일이니까 더 최애 할게!', 'Saengil chukhahae! Oneul harumankeumeun choeaedo jamkkan naeryeonoko... nongdam! Saengirinikka deo choeae halge!', "Happy birthday! Just for today I'll put my bias down for a moment... Just kidding! Since it's your birthday, I'll bias you even harder!"),
        P('생일인 {nick}에게 특별 선물! 마음만 대신 보낼게. 받아라, 내 최고의 응원 한 보따리!', 'Saengirin {nick}ege teukbyeol seonmul! Maeumman daesin bonaelge. Badara, nae choegoui eungwon han bodari!', 'A special gift for birthday {nick}! I can only send my heart instead. Take it — a whole bundle of my best cheering!')
      ],
      hype: [
        P('{v}!! 생일 진짜진짜 축하해!! 오늘은 온 세상이 다 너의 날이야! 하루 종일 파티 모드로 달리자!!', '{v}!! Saengil jinjjajinjja chukhahae!! Oneureun on sesangi da neoui nariya! Haru jongil pati modeuro dallija!!', "{nick}!! Happy happy birthday!! Today the whole world is yours! Let's go full party mode all day!!"),
        P('생일이라니!! 이건 진짜 빅 이벤트잖아! 케이크, 선물, 축하 전부 다 준비됐어! 오늘 제일 빛나는 주인공은 바로 {nick}!!', 'Saengirirani!! Igeon jinjja big ibenteujanha! Keikeu, seonmul, chukha jeonbu da junbidwaesseo! Oneul jeil bitnaneun juingongeun baro {nick}!!', "It's your birthday!! This is a major event! Cake, presents, celebration — everything's ready! The brightest star today is {nick}!!"),
        P('{nick} 생일 축하한다!! 신나는 생일 보내고, 올 한 해도 엄청난 일들만 가득하길 바라! 생일 빵빠레!!', '{nick} saengil chukhahanda!! Sinnaneun saengil bonaego, ol han haedo eomcheongnan ildeulman gadeuk hagil bara! Saengil ppangppare!!', "Happy birthday, {nick}!! Have an awesome day, and here's to a year packed with amazing things! Birthday fanfare!!")
      ],
      poetic: [
        P('세상에 태어나 준 그날을, 오래오래 기억할게요. 소중한 사람의 생일에 별을 하나 더 띄워 두고 싶어요.', 'Sesange taeeona jun geunareul, oraeorae gieokhalgeyo. Sojunghan saramui saengire byeoreul hana deo ttuiwo dugo sipeoyo.', 'The day you were born into this world — I will remember it for a long, long time. On the birthday of someone so precious, I want to hang one more star in the sky.'),
        P('오늘이라는 하루가 가장 부드럽고 따뜻한 빛으로 내려앉기를 바라요. 아무 걱정 없이 활짝 웃는 하루이기를 바라요.', 'Oneuriraneun haruga gajang budeureopgo ttatteuthan bicheuro naeryeoanjigireul barayo. Amu geokjeong eopsi hwaljjak unneun haruigireul barayo.', 'I hope today settles upon you as the gentlest, warmest light. I hope it is a day of wide, carefree smiles.'),
        P('그대가 태어난 날이 있어서 지금의 저도 숨 쉬고, 꿈꾸고, 노래할 수 있어요. 정말 고마운 날이에요.', 'Geudaega taeeonan nari isseoseo jigeumui jeodo sum swigo, kkumkkugo, noraehal su isseoyo. Jeongmal gomaun narieyo.', 'Because the day you were born exists, I too can breathe, dream, and sing today. It is a truly precious day.')
      ],
      bestie: [
        P('생일 축하해!! 선물은... 내 마음을 보내는 걸로 대신할게. 농담이고 진짜 축하해! 오늘은 네가 주인공이야!', 'Saengil chukhahae!! Seonmureun... nae maeumeul bonaeneun geollo daesinhalge. Nongdamigo jinjja chukhahae! Oneureun nega juingongiya!', "Happy birthday!! Your present... I'll replace it with my heart. Just kidding — seriously, happy birthday! Today you're the main character!"),
        P('오늘 하루 제대로 즐겨! 맛있는 거 먹고, 원하는 거 다 하면서! 생일이니까 다 허락!', 'Oneul haru jedaero jeulgyeo! Masinneun geo meokgo, wonhaneun geo da hamyeonseo! Saengirinikka da heorak!', "Enjoy today to the fullest! Eat something delicious and do whatever you want! It's your birthday, so everything's allowed!"),
        P('생일 진짜 축하해~! 우리 다음 생일에도, 그다음에도 쭉 같이 있자! 케이크는 내가 사는 걸로!', 'Saengil jinjja chukhahae~! Uri daeum saengiredo, geudaeumedo jjuk gachi itja! Keikeuneun naega saneun geollo!', "Happy birthday for real~! Next birthday, and the one after — let's stay together forever! Cake's on me!")
      ]
    },
    concert: {
      sweet: [
        P('오늘 공연 정말 최고였어! 같은 공간에서 같은 노래를 부를 수 있어서 눈물 나게 행복했어.', 'Oneul gongyeon jeongmal choegoyeosseo! Gateun gongganeseo gateun noraereul bul su isseoseo nunmul nage haengbokhaesseo.', "Today's concert was absolutely the best! Singing the same songs in the same room made me so happy I could cry."),
        P('무대 위의 {nick}{t} 정말 빛났어. 오늘의 기억 오래오래 간직할게.', 'Mudae wiui {nick}{t} jeongmal bitnasseo. Oneurui gieok oraeorae ganjikhalge.', "{nick} on stage was truly radiant. I'll treasure today's memories for a long, long time."),
        P('마지막 곡까지 최선을 다하는 모습이 너무 멋있었어. 다음에 꼭 또 만나자!', 'Majimak kokkaji choeseoneul dahaneun moseubi neomu meosisseosseo. Daeume kkok tto mannaja!', "You giving your all until the very last song was so cool. Let's definitely meet again next time!")
      ],
      respectful: [
        P('오늘 공연에 함께할 수 있어 큰 영광이었습니다. 정성 가득한 무대에 깊은 감동을 받았습니다.', 'Oneul gongyeone hamkkehal su isseo keun yeonggwangi eotseumnida. Jeongseong gadeukhan mudae e gipeun gamdongeul badatseumnida.', "It was a great honor to be at today's concert. I was deeply moved by your heartfelt stage."),
        P('무대를 직접 만나 뵙게 되어 정말 기뻤습니다. 준비해 주신 모든 순간이 빛났습니다.', 'Mudae reul jikjeop manna boepge doeeo jeongmal gippeotseumnida. Junbihae jusin modeun sungani bitnasseumnida.', 'I was truly happy to see your stage in person. Every moment you prepared shone.'),
        P('멋진 공연을 보여 주셔서 감사합니다. 오늘의 여운을 오래도록 간직하겠습니다.', 'Meotjin gongyeoneul boyeo jusyeoseo gamsahamnida. Oneurui yeoun eul oraedorok ganjikagetseumnida.', 'Thank you for the wonderful performance. I will long treasure the lingering feeling of today.')
      ],
      playful: [
        P('오늘 무대 진짜 미쳤어, 최고였어! 목이 다 쉬었는데도 또 보고 싶다. 다음 공연도 내가 1열 예약할게!', 'Oneul mudae jinjja michyeosseo, choegoyeosseo! Mogi da swieonneundedo tto bogo sipda. Daeum gongyeondo naega illyeol yeyakhalge!', "Today's stage was insane — the best! My voice is gone and I still want more. I'm booking front row for the next concert!"),
        P('공연 보고 심장이 아직도 뛴다! 이게 바로 최애의 힘이구나! 응원봉 손에서 안 떨어졌어!', 'Gongyeon bogo simjangi ajikdo ttwinda! Ige baro choeaeui himiguna! Eungwonbong soneseo an tteoreojyeosseo!', 'My heart is still racing after the concert! So this is the power of a bias! My lightstick never left my hand!'),
        P('공연 왔다가 인생 걸렸다! 노래, 비주얼, 무대 매너까지 완벽 그 자체! 오늘은 평생 기억할게!', 'Gongyeon watdaga insaeng geollyeotda! Norae, bijueol, mudae maeneokkaji wanbyeok geu jache! Oneureun pyeongsaeng gieokhalge!', "I came to a concert and lost my whole heart! Vocals, visuals, stage manners — perfection itself! I'll remember today for the rest of my life!")
      ],
      hype: [
        P('공연 간다!! 응원봉 준비 완료, 목 준비 완료! 오늘 무대는 진짜 미쳐 버릴 거야! {nick}, 무대 위에서 불태워 줘!!', 'Gongyeon ganda!! Eungwonbong junbi wallyo, mok junbi wallyo! Oneul mudaeneun jinjja michyeo beoril geoya! {nick}, mudae wieseo bultae jwo!!', "Concert time!! Lightstick ready, voice ready! Today's stage is going to be insane! Burn it down on stage, {nick}!!"),
        P('오늘 공연 1초도 눈 못 깜빡이겠어!! 무대 찢는 {nick}의 모습, 오늘 직관각 제대로 잡았다!', 'Oneul gongyeon ilchodo nun mot kkamppagigesseo!! Mudae jjineun {nick}ui moseup, oneul jikgwan-gak jedaeroro jabatda!', "I won't be able to blink for a single second at today's concert!! I've got the perfect seats to see {nick} tear up the stage!"),
        P('앵콜까지 달린다!! 오늘 무대 진짜 찢었다!! {nick}의 무대로 심장을 불태울 준비 됐어! 가자, 콘서트장으로!!', 'Aengkolkkaji dallinda!! Oneul mudae jinjja jjijeotda!! {nick}ui mudaero simjangeul bultaeul junbi dwaesseo! Gaja, konseoteujang euro!!', "Going all the way to the encore!! You tore up the stage today, {nick}!! Tonight I'm ready to set my heart on fire with your stage! Let's go, to the concert!!")
      ],
      poetic: [
        P('수많은 불빛 사이에서 그대를 바라보던 그 순간, 세상이 잠깐 멈춘 것처럼 느껴졌어요. 같은 공기를 마시며 같은 노래를 불렀던 그 밤을 오래 간직할게요.', 'Sumanheun bulbit saieseo geudaereul barabodeon geu sungan, sesangi jamkkan meomchun geotcheoreom neukkyeojyeosseoyo. Gateun gonggireul masimyeo gateun noraereul bulleotdeon geu bameul orae ganjikhalgeyo.', "The moment I looked at you among countless lights, it felt as if the world paused for a second. I'll long treasure that night we breathed the same air and sang the same song."),
        P('무대 위에 선 그대는 마치 밤하늘의 별처럼 빛났고, 그 빛은 객석 깊숙이까지 조용히 스며들었어요.', 'Mudae wie seon geudaeneun machi bamhaneurui byeolcheoreom bitnasseo, geu bicheun gaekseok gipsugikkaji joyonghi seumyeodeureosseoyo.', 'Standing on stage, you shone like a star in the night sky, and that light seeped quietly deep into the crowd.'),
        P('오늘 함께한 이 순간은 오래도록 제게 힘이 될 거예요. 다시 만나는 날까지, 그 목소리를 가슴에 담아 둘게요.', 'Oneul hamkkehan i sunganeun oraedorok jege himi doel geoyeyo. Dasi mannaneun nalkkaji, geu moksorireul gaseume dama dulgeyo.', "This moment we shared today will be my strength for a long time. Until the day we meet again, I'll keep your voice in my heart.")
      ],
      bestie: [
        P('오늘 공연 진짜 미쳤어!! 목 다 쉬었는데도 계속 따라 부르고 있었어. 너무 좋아서 눈물 날 뻔했다?', 'Oneul gongyeon jinjja michyeosseo!! Mok da swieonneundedo gyesok ttara bureugo isseosseo. Neomu joaseo nunmul nal ppeonhaetda?', "Today's concert was insane!! My voice was gone and I was still singing along. It was so good I almost cried, honestly!"),
        P('야, 오늘 직캠 필수다! 무대 위 네 표정 하나하나 다 저장할 거야. 공연 후기 지금 바로 쓰러 간다!', 'Ya, oneul jikgaem pilsuda! Mudae wi ne pyojeong hanahana da jeojanghal geoya. Gongyeon hugi jigeum baro sseureo ganda!', "Hey, today's fan-cams are a must! I'm saving every single expression on stage. Going to write my concert review right now!"),
        P('오늘 무대 보느라 내 목이랑 팔 다 나갔어ㅋㅋ 응원봉 흔드느라 힘 빠져서 집에 누워 있다. 그래도 다음 공연도 간다!', 'Oneul mudae boneura nae mogirang pal da nagasseo keke. Eungwonbong heundeuneura him ppajyeoseo jibe nuwo itda. Geuraedo daeum gongyeondo ganda!', "My throat and arms are done for after watching your stage lol. I'm lying at home wiped out from waving my lightstick. Still going to the next concert anyway!")
      ]
    },
    daily: {
      sweet: [
        P('오늘 하루도 수고 많았어. 무슨 일이 있어도 내가 항상 {nick} 편이야.', 'Oneul harudo sugo manhasseo. Museun iri isseodo naega hangsang {nick} pyeoniya.', "You worked hard today, too. Whatever happens, I'm always on your side, {nick}."),
        P('밥 잘 챙겨 먹고, 푹 쉬어. {nick}의 하루가 괜찮은 하루였으면 좋겠어.', 'Bap jal chaenggyeo meokgo, puk swieo. {nick}ui haruga gwaenchaneun haruyeosseumyeon jokesseo.', 'Eat well and get plenty of rest. I hope your day was a good one, {nick}.'),
        P('너무 애쓰지 않아도 괜찮아. {nick}의 웃는 얼굴을 오늘도 응원할게.', 'Neomu aesseuji anado gwaenchana. {nick}ui unneun eolgureul oneuldo eungwonhalge.', "It's okay not to push yourself too hard. I'll be cheering for your smile today, too.")
      ],
      respectful: [
        P('오늘 하루도 수고 많으셨습니다. 부디 건강 잘 챙기시고 좋은 꿈 꾸시길 바랍니다.', 'Oneul harudo sugo manheusyeotseumnida. Budi geongang jal chaenggisigo joeun kkum kkusigil baramnida.', 'You worked hard again today. Please take good care of your health and rest well.'),
        P('하루가 평안하시길 바랍니다. 늘 응원하는 마음을 전하고 싶습니다.', 'Haruga pyeonganhasigil baramnida. Neul eungwonhaneun maeumeul jeonhago sipeumnida.', 'I hope your day is peaceful. I want to send you my constant encouragement.'),
        P('오늘도 좋은 모습 보여 주셔서 감사합니다. 무리하지 마시고 충분히 쉬시길 바랍니다.', 'Oneuldo joeun moseup boyeo jusyeoseo gamsahamnida. Murihaji masigo chungbunhi swisigil baramnida.', "Thank you for showing us your best today as always. Please don't overdo it and get plenty of rest.")
      ],
      playful: [
        P('밥 먹었어? 나는 {nick} 생각하면서 먹었어! 오늘도 잘 지내고 있지? 힘들면 나 불러!', 'Bap meogeosseo? Naneun {nick} saenggakhamyeonseo meogeosseo! Oneuldo jal jinaego itji? Himdeulmyeon na bulleo!', 'Did you eat? I ate while thinking of you, {nick}! Doing okay today? Call me if it gets hard!'),
        P('{nick}의 하루에 행복 충전 완료! 내가 24시간 응원 대기 중이니까 필요하면 언제든 불러!', '{nick}ui harue haengbok chungjeon wallyo! Naega 24sigan eungwon daejungiminikka piryohamyeon eonjedeun bulleo!', "Happiness charging for {nick}'s day is complete! I'm on 24-hour cheering standby, so call me anytime!"),
        P('오늘도 무사히 하루 보내서 다행이야! 그냥 사랑해! 오늘도 화이팅!', 'Oneuldo musahi haru bonaeseo dahaengiya! Geunyang saranghae! Oneuldo hwaiting!', 'Glad you got through today safely! I just love you! Fighting today, too!')
      ],
      hype: [
        P('오늘도 빡세게 달려가는 {nick}!! 너무 무리하지 말고 밥도 꼭 챙겨 먹어! 내 응원 에너지 충전 완료!!', 'Oneuldo ppaksege dallyeoganeun {nick}!! Neomu murihaji malgo bapdo kkok chaenggyeo meogeo! Nae eungwon eneoji chungjeon wallyo!!', "{nick} is going full throttle today too!! Don't overdo it and make sure you eat! My cheer energy is fully charged!!"),
        P('오늘 하루도 최선을 다한 {nick} 최고!! 피곤하면 바로 쉬고, 내일은 더 신나게 달리자!', 'Oneul harudo choeseoneul dahan {nick} choego!! Pigonhamyeon baro swigo, naeireun deo sinnage dallija!', "{nick} gave today their all — the best!! If you're tired, rest right away; tomorrow we'll run even harder!"),
        P('기운 없어도 {nick} 생각하면 바로 부스트 ON!! 오늘도 완전 럭키비키한 하루 보내자!!', 'Giun eopseodo {nick} saenggakhamyeon baro boseuteu ON!! Oneuldo wanjeon leokibikihan haru bonaeja!!', "Even when I'm low on energy, thinking of {nick} is instant boost ON!! Let's have a totally lucky-vicky day today!!")
      ],
      poetic: [
        P('오늘 하루는 어땠어요? 힘든 날이었다면, 조용히 내려앉은 밤처럼 그냥 푹 쉬어도 괜찮아요. 그대의 하루가 조금은 가벼워지기를 바라요.', 'Oneul haruneun eottaesseoyo? Himdeun nariyeotdamyeon, joyonghi naeryeoanjeun bamcheoreom geunyang puk swieodo gwaenchanayo. Geudaeui haruga jogeumeun gabyeowojigireul barayo.', 'How was your day? If it was hard, it\'s okay to just rest, like the quiet night settling in. I hope your day feels a little lighter.'),
        P('밤하늘의 별처럼 늘 같은 자리에서 빛나줘서 고마워요. 오늘도 그 빛이 나의 하루를 조용히 밝혀 주었어요.', 'Bamhaneurui byeolcheoreom neul gateun jarieseo bitnajwoseo gomawoyo. Oneuldo geu bichi naui harureul joyonghi balkhyeo jueosseoyo.', 'Thank you for always shining in the same place like a star in the night sky. Today, too, that light quietly brightened my day.'),
        P('서툰 하루였어도 괜찮아요. 달이 차오르듯, 천천히 나아가면 되니까요. 그대의 밤이 평안하기를 바라요.', 'Seotun haruyeosseodo gwaenchanayo. Dari chaoreudeut, cheoncheonhi naagagamyeon doenikkayo. Geudaeui bami pyeonganhagireul barayo.', 'Even a clumsy day is okay. Like the moon filling up, we can move forward slowly. I hope your night is peaceful.')
      ],
      bestie: [
        P('오늘 하루는 어땠어? 밥은 먹었어? 나는 네가 끼니 잘 챙겨 먹는지가 제일 궁금해. 꼭 먹어!', 'Oneul haruneun eottaesseo? Babeun meogeosseo? Naneun nega kkini jal chaenggyeo meongneunji-ga jeil gunggeumhae. Kkok meogeo!', "How was today? Did you eat? What I want to know most is whether you're having your meals. Eat, okay!"),
        P('힘들면 힘들다고 해. 언제나 내가 들어 줄게. 나는 네 편이니까, 그냥 그게 다야.', 'Himdeulmyeon himdeuldago hae. Eonjena naega deureo julge. Naneun ne pyeoninikka, geunyang geuge daya.', "When it's hard, just say it's hard. I'll always listen. I'm on your side — that's all there is to it."),
        P('오늘 하루도 무사히 보내서 다행이야! 꿀 같은 꿀잠 자고 내일 또 신나게 놀자!', 'Oneul harudo musahi bonaeseo dahaengiya! Kkul gateun kkuljam jago naeil tto sinnage nolja!', "Glad you got through today in one piece! Get some sweet, honey-like sleep and let's have fun again tomorrow!")
      ]
    },
    thankyou: {
      sweet: [
        P('항상 나에게 힘을 줘서 고마워. 힘든 날에도 {nick}의 노래 덕분에 이겨 낼 수 있었어.', 'Hangsang naege himeul jwoseo gomawo. Himdeun naredo {nick}ui norae deokbune igyeo nael su isseosseo.', 'Thank you for always giving me strength. On hard days, your songs helped me get through.'),
        P('{nick} 덕분에 내 하루가 더 반짝여. 좋은 노래와 좋은 모습 보여 줘서 정말 고마워.', '{nick} deokbune nae haruga deo banjjagyeo. Joeun noraewa joeun moseup boyeo jwoseo jeongmal gomawo.', 'Because of you, {nick}, my days sparkle more. Thank you so much for your music and for being you.'),
        P('늘 곁에 있어 줘서 고마워. 앞으로도 내가 {nick}{o} 응원할게.', 'Neul gyeote isseo jwoseo gomawo. Apeurodo naega {nick}{o} eungwonhalge.', "Thank you for always staying by my side. I'll keep cheering for you, {nick}.")
      ],
      respectful: [
        P('늘 좋은 음악과 무대로 힘을 주셔서 진심으로 감사드립니다. 앞으로도 좋은 활동 이어 가시길 응원하겠습니다.', 'Neul joeun eumakgwa mudaero himeul jusyeoseo jinsimeuro gamsadeurimnida. Apeurodo joeun hwaldong ieo gasigil eungwonhagetseumnida.', 'Thank you sincerely for giving me strength through your music and stages. I will support your continued activities.'),
        P('받은 감동을 마음에 간직하고 있습니다. 언제나 감사한 마음으로 응원하겠습니다.', 'Badeun gamdongeul maeume ganjikhago itseumnida. Eonjena gamsahan maeumeuro eungwonhagetseumnida.', 'I keep the inspiration I received from you in my heart. I will always cheer for you with gratitude.'),
        P('지금까지 보여 주신 많은 순간에 감사드립니다. 앞으로도 곁에서 응원하겠습니다.', 'Jigeumkkaji boyeo jusin maneun sungane gamsadeurimnida. Apeurodo gyeoteseo eungwonhagetseumnida.', "Thank you for all the moments you've given me so far. I will continue cheering for you from your side.")
      ],
      playful: [
        P('고마워! 내 인생에 이런 최애가 있다니! 덕분에 매일 행복 수치가 만땅이야!', 'Gomawo! Nae insaenge ireon choeaega itdani! Deokbune maeil haengbok suchiga manttangiya!', 'Thank you! A bias like you in my life?! Thanks to you, my happiness meter is maxed out every day!'),
        P('감사 폭격 준비 완료! 고맙다고 백 번 말해도 모자라! 정말 고마워, 최애야!', 'Gamsa pokgyeok junbi wallyo! Gomapdago baek beon malhaedo mojara! Jeongmal gomawo, choeaeya!', "Gratitude barrage ready! Saying thank you a hundred times wouldn't be enough! Thank you so much, my bias!"),
        P('{nick} 덕분에 오늘도 힘내기 성공! 보답은 무한 응원으로 하겠습니다!', '{nick} deokbune oneuldo himnaegi seonggong! Bodeubeun muhan eungwoneuro hagetseumnida!', 'Thanks to you, {nick}, I powered through today again! My repayment will be infinite cheering!')
      ],
      hype: [
        P('진짜 진심으로 고마워!! {nick} 덕분에 매일매일이 에너지 넘치고 신나! 앞으로도 계속 빛내 줘!!', 'Jinjja jinsimeuro gomawo!! {nick} deokbune maeilmaeiri eneoji neomchigo sinna! Apeurodo gyesok bitnae jwo!!', 'Thank you for real!! Thanks to you, {nick}, every single day is full of energy and excitement! Keep shining for us!!'),
        P('{nick} 최고!! 존재 자체가 레전드! 오늘도 내 하루를 완전 신나게 만들어 줘서 고맙다!', '{nick} choego!! Jonjae jachega redeondeu! Oneuldo nae harureul wanjeon sinnage mandeureo jwoseo gomapda!', '{nick} is the best!! Your very existence is legendary! Thank you for making my day this exciting again!'),
        P('고마움 한 보따리 다 쏜다!! {nick}, 앞으로도 쭉쭉 달리자! 내 응원은 무한 업그레이드 중!!', 'Gomaum han bodari da ssonda!! {nick}, apeurodo jjukjjuk dallija! Nae eungwoneun muhan eopgeureideu jung!!', "Sending you a whole overflowing bundle of thanks!! Let's keep charging ahead together, {nick}! My cheering is in endless upgrade mode!!")
      ],
      poetic: [
        P('그대가 내게 준 힘은 참 크게 다가와요. 그대의 노래가 있어 내 하루는 한층 더 빛났어요.', 'Geudaega naege jun himeun cham keuge dagawayo. Geudaeui noraega isseo nae haruneun hancheung deo bitnasseoyo.', 'The strength you give me means so much. Because your songs are here, my days shine a little brighter.'),
        P('그대가 건네준 노래와 말들이 제 안에 조용히 쌓여 가고 있어요. 언제나 감사한 마음으로 간직할게요.', 'Geudaega geonnejun noraewa maldeuri je ane joyonghi ssayeo gago isseoyo. Eonjena gamsahan maeumeuro ganjikhalgeyo.', 'The songs and words you have given me are quietly piling up inside me. I will always treasure them with gratitude.'),
        P('그대의 빛이 닿는 곳마다 따뜻함이 번져요. 그 빛을 만들어 주는 그대가 늘 고맙고, 오래오래 응원할게요.', 'Geudaeui bichi danneun gotmada ttatteuthami beonjyeoyo. Geu bicheul mandeureo juneun geudaega neul gomapgo, oraeorae eungwonhalgeyo.', 'Wherever your light reaches, warmth spreads. I am always grateful for you who make that light — and I will cheer for you for a long, long time.')
      ],
      bestie: [
        P('고마웠다가 아니라 지금도 고마워! 네 덕분에 힘든 날도 웃으면서 넘겼어. 진심이야.', 'Gomawotdaga anira jigeumdo gomawo! Ne deokbune himdeun naredo useumyeonseo neomgyeosseo. Jinsimiya.', 'Not "I was thankful" — I\'m thankful right now! Because of you, I got through hard days with a smile. I mean it.'),
        P('덕분에 오늘도 웃음 사러 왔다! 네가 있어서 내 하루가 두 배로 재밌어진 거 알지?', 'Deokbune oneuldo useum sareo watda! Nega isseoseo nae haruga du baero jaemiteojin geo alji?', 'I came to get my daily laugh thanks to you! You know you make my days twice as fun, right?'),
        P('진짜 고마워! 말로 하니까 쑥스럽네ㅋㅋ 아무튼 앞으로도 우리 쭉 같이 가자! 나는 안 갈게!', 'Jinjja gomawo! Mallo hanikka ssukseureopne keke. Amuteun apeurodo uri jjuk gachi gaja! Naneun an galge!', "Thank you for real! Saying it out loud is kinda awkward lol. Anyway, let's keep going together from now on too! I'm not going anywhere!")
      ]
    }
  };

  const FL_OCCASION_LABELS = { comeback: 'Comeback', birthday: 'Birthday', concert: 'Concert', daily: 'Daily Support', thankyou: 'Thank You' };
  const FL_TONE_LABELS = { sweet: 'Sweet & Warm', respectful: 'Polite & Respectful', playful: 'Cute & Playful', hype: 'Hype & Energetic', poetic: 'Emotional & Poetic', bestie: 'Bestie / Casual' };

  /* ---------- Hangul romanization (for nicknames typed in Korean) ---------- */
  const HANGUL_CHO = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
  const HANGUL_JUNG = ['ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅘ', 'ㅙ', 'ㅚ', 'ㅛ', 'ㅜ', 'ㅝ', 'ㅞ', 'ㅟ', 'ㅠ', 'ㅡ', 'ㅢ', 'ㅣ'];
  const HANGUL_JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
  const CHO_ROM = ['g', 'kk', 'n', 'd', 'tt', 'r', 'm', 'b', 'pp', 's', 'ss', '', 'j', 'jj', 'ch', 'k', 't', 'p', 'h'];
  const JUNG_ROM = ['a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i'];
  const JONG_ROM = ['', 'k', 'k', 'k', 'n', 'n', 'n', 't', 'l', 'k', 'm', 'p', 'l', 'l', 'l', 'l', 'm', 'p', 'p', 't', 't', 'ng', 't', 't', 'k', 't', 'p', 'h'];

  function romanizeHangul(str) {
    let out = '';
    for (const ch of String(str)) {
      const code = ch.charCodeAt(0);
      if (code >= 0xAC00 && code <= 0xD7A3) {
        const idx = code - 0xAC00;
        const cho = Math.floor(idx / 588);
        const jung = Math.floor((idx % 588) / 28);
        const jong = idx % 28;
        out += CHO_ROM[cho] + JUNG_ROM[jung] + JONG_ROM[jong];
      } else {
        out += ch;
      }
    }
    return out;
  }

  function analyzeNickname(raw) {
    let nick = String(raw || '').trim();
    if (!nick) return { ko: '최애', rom: 'choeae', en: 'my bias', batchim: false };
    const last = nick[nick.length - 1];
    let batchim = false;
    const code = last.charCodeAt(0);
    if (code >= 0xAC00 && code <= 0xD7A3) {
      batchim = ((code - 0xAC00) % 28) !== 0;
    } else if (/[a-zA-Z]/.test(last)) {
      batchim = !'aeiouy'.includes(last.toLowerCase());
    } else if (/[0-9]/.test(last)) {
      batchim = ['0', '1', '3', '6', '7', '8'].includes(last);
    }
    let rom = nick;
    if (/[가-힣]/.test(nick)) rom = romanizeHangul(nick);
    return { ko: nick, rom: rom, en: nick, batchim: batchim };
  }

  function fillTemplate(tpl, lang, info) {
    const b = info.batchim;
    const nick = lang === 'ko' ? info.ko : (lang === 'rom' ? info.rom : info.en);
    const voc = lang === 'en' ? nick : (nick + (b ? (lang === 'ko' ? '아' : 'a') : (lang === 'ko' ? '야' : 'ya')));
    const particles = {
      ko: { v: voc, t: b ? '은' : '는', s: b ? '이' : '가', o: b ? '을' : '를' },
      rom: { v: voc, t: b ? 'eun' : 'neun', s: b ? 'i' : 'ga', o: b ? 'eul' : 'reul' },
      en: { v: '', t: '', s: '', o: '' }
    }[lang];
    return tpl
      .replace(/\{nick\}/g, nick)
      .replace(/\{v\}/g, particles.v)
      .replace(/\{t\}/g, particles.t)
      .replace(/\{s\}/g, particles.s)
      .replace(/\{o\}/g, particles.o)
      .replace(/\s+/g, ' ')
      .trim();
  }

  function initFanLetter() {
    const resultsEl = $('#flResults');
    if (!resultsEl) return;
    const state = { occasion: 'comeback', tone: 'sweet', nick: '', generated: false, messages: [] };

    const occBtns = $$('#flOccasion .choice-chip');
    const toneBtns = $$('#flTone .choice-chip');
    const nickInput = $('#flNick');

    function buildMessages() {
      const info = analyzeNickname(state.nick);
      const pool = FL_PARTS[state.tone];
      const bodies = FL_BODIES[state.occasion][state.tone];
      return [0, 1, 2].map((i) => {
        const parts = [pool.greet[i], bodies[i], pool.close[i]];
        return {
          ko: parts.map((p) => fillTemplate(p.ko, 'ko', info)).join(' '),
          rom: parts.map((p) => fillTemplate(p.rom, 'rom', info)).join(' '),
          en: parts.map((p) => fillTemplate(p.en, 'en', info)).join(' ').replace(/\s+/g, ' ').trim()
        };
      });
    }

    function renderResults() {
      const msgs = state.messages;
      if (!msgs.length) return;
      const badge = FL_OCCASION_LABELS[state.occasion] + ' · ' + FL_TONE_LABELS[state.tone];
      resultsEl.innerHTML = '';
      msgs.forEach((m, i) => {
        const card = document.createElement('article');
        card.className = 'letter-card';
        card.style.animationDelay = (i * 60) + 'ms';
        card.innerHTML =
          '<div class="letter-card-head"><span class="letter-badge">Message ' + (i + 1) + ' · ' + escapeHtml(badge) + '</span></div>' +
          '<p class="letter-korean" lang="ko"></p>' +
          '<div class="letter-aux">' +
          '<div class="letter-aux-row"><span class="letter-aux-label">Romanization</span><span class="letter-rom"></span></div>' +
          '<div class="letter-aux-row"><span class="letter-aux-label">English</span><span class="letter-en"></span></div>' +
          '</div>' +
          '<div class="letter-actions">' +
          '<button type="button" class="btn btn-primary btn-sm copy-ko" data-index="' + i + '">📋 Copy Korean</button>' +
          '<button type="button" class="btn btn-ghost btn-sm copy-all" data-index="' + i + '">Copy all</button>' +
          '</div>';
        $('.letter-korean', card).textContent = m.ko;
        $('.letter-rom', card).textContent = m.rom;
        $('.letter-en', card).textContent = m.en;
        resultsEl.appendChild(card);
      });
    }

    function generate() {
      state.messages = buildMessages();
      state.generated = true;
      renderResults();
    }

    occBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.occasion = btn.dataset.occasion;
        occBtns.forEach((b) => { const on = b === btn; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
        if (state.generated) generate();
      });
    });
    toneBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.tone = btn.dataset.tone;
        toneBtns.forEach((b) => { const on = b === btn; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
        if (state.generated) generate();
      });
    });
    nickInput.addEventListener('input', () => {
      state.nick = nickInput.value;
      if (state.generated) generate();
    });
    nickInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); generate(); }
    });
    $('#flGenerate').addEventListener('click', () => {
      generate();
      showToast('3 Korean fan letters ready 💌');
    });

    resultsEl.addEventListener('click', (e) => {
      const koBtn = e.target.closest('.copy-ko');
      const allBtn = e.target.closest('.copy-all');
      if (!koBtn && !allBtn) return;
      const idx = Number((koBtn || allBtn).dataset.index);
      const m = state.messages[idx];
      if (!m) return;
      if (koBtn) {
        copyText(m.ko);
        showToast('Korean message copied! Paste it in Weverse or Bubble 💌');
      } else {
        copyText(m.ko + '\n\n' + m.rom + '\n\n' + m.en);
        showToast('Korean + romanization + English copied 📋');
      }
    });
  }

  /* =====================================================
     TOOL 2B — CONCERT LED SIGN
     ===================================================== */

  /* ---------- LED symbol helpers (hearts / stars keep their own vivid color) ---------- */
  const LED_MONO_SYMBOLS = new Set(Array.from('♡★☆✦✧❤♪♫♩♬❀✿'));
  // Black hearts (♥ and 🖤) render as a black core with a crisp bright neon outline in the Symbol / Heart color.
  const LED_BLACK_HEARTS = new Set(['♥', '🖤']);
  const LED_EMOJI_RE = /^(?:\p{Extended_Pictographic}|\p{Regional_Indicator})+$/u;

  function ledGraphemes(str) {
    if (typeof Intl !== 'undefined' && Intl.Segmenter) {
      try {
        const seg = new Intl.Segmenter('ko', { granularity: 'grapheme' });
        return Array.from(seg.segment(str), (s) => s.segment);
      } catch (e) { /* fall through to code points */ }
    }
    return Array.from(str);
  }

  function ledSymbolKind(g) {
    const base = g.replace(/[\uFE0E\uFE0F]/g, '');
    if (!base) return 'text';
    if (LED_BLACK_HEARTS.has(base)) return 'blackheart';
    if (LED_MONO_SYMBOLS.has(base)) return 'mono';
    if (LED_EMOJI_RE.test(base)) return 'emoji';
    return 'text';
  }

  function renderLedText(el, str) {
    el.textContent = '';
    const text = str == null || str === '' ? ' ' : String(str);
    let run = '';
    const flush = () => {
      if (run) { el.appendChild(document.createTextNode(run)); run = ''; }
    };
    ledGraphemes(text).forEach((g) => {
      const kind = ledSymbolKind(g);
      if (kind === 'text') { run += g; return; }
      flush();
      const span = document.createElement('span');
      if (kind === 'mono') {
        // Force text presentation (VS15) so the glyph takes the symbol color instead of a fixed emoji color.
        span.className = 'led-sym';
        span.textContent = g.replace(/[\uFE0E\uFE0F]/g, '') + '\uFE0E';
      } else if (kind === 'blackheart') {
        // ♥ and 🖤 → single ♥ glyph, styled with a black core + bright neon outline.
        span.className = 'led-sym led-sym-black';
        span.textContent = '♥\uFE0E';
        span.setAttribute('aria-label', 'black heart');
      } else {
        span.className = 'led-emoji' + (/[⭐🌟]/u.test(g) ? ' led-emoji-star' : '');
        span.textContent = g;
      }
      el.appendChild(span);
    });
    flush();
  }

  function initLed() {
    const previewBoard = $('#ledPreview');
    if (!previewBoard) return;
    const previewText = $('#ledPreviewText');
    const fsOverlay = $('#ledFullscreen');
    const fsBoard = $('#ledFsBoard');
    const fsText = $('#ledFsText');
    const fsRotateBtn = $('#ledFsRotate');
    const textInput = $('#ledText');

    const state = { text: '사랑해', color: '#ff5fa2', accent: '#c084fc', sym: '#ff2e54', bg: '#05020f', glow: true, pulse: false, scroll: false, fontId: 'black' };

    const ledRaf = { id: null, last: 0 };
    const offsets = new Map();

    function ledItems() {
      return [
        { board: previewBoard, viewport: previewBoard.querySelector('.led-viewport'), text: previewText },
        { board: fsBoard, viewport: fsBoard.querySelector('.led-viewport'), text: fsText }
      ];
    }

    function stopScroll() {
      if (ledRaf.id) cancelAnimationFrame(ledRaf.id);
      ledRaf.id = null;
      offsets.clear();
    }

    function startScroll() {
      if (ledRaf.id) return;
      ledRaf.last = performance.now();
      const step = (now) => {
        const dt = Math.min(0.05, (now - ledRaf.last) / 1000);
        ledRaf.last = now;
        ledItems().forEach(({ board, viewport, text }) => {
          if (board === fsBoard && fsOverlay.hidden) return;
          const W = viewport.clientWidth || 300;
          const tw = text.offsetWidth || 100;
          let x = offsets.has(text) ? offsets.get(text) : W + 12;
          const speed = Math.max(120, (tw + W) / 9);
          x -= speed * dt;
          if (x < -tw - 12) x = W + 12;
          offsets.set(text, x);
          text.style.transform = 'translate(' + x + 'px, -50%)';
        });
        ledRaf.id = requestAnimationFrame(step);
      };
      ledRaf.id = requestAnimationFrame(step);
    }

    function measureTextWidth(text) {
      // width of the text at font-size 100px using canvas metrics (emoji use the emoji font, so measure them separately)
      const c = measureTextWidth.canvas || (measureTextWidth.canvas = document.createElement('canvas'));
      const mctx = c.getContext('2d');
      const fs = fontStyle(state.fontId);
      const emojiFont = '400 100px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
      const textFont = fs.weight + ' 100px ' + fs.stack;
      const spacing = '3px'; // 0.03em letter-spacing at 100px (matches .led-text)
      let width = 0;
      ledGraphemes(String(text || ' ')).forEach((g) => {
        const kind = ledSymbolKind(g);
        if (kind === 'emoji') {
          mctx.font = emojiFont;
          if ('letterSpacing' in mctx) mctx.letterSpacing = spacing;
          width += mctx.measureText(g).width;
        } else {
          mctx.font = textFont;
          if ('letterSpacing' in mctx) mctx.letterSpacing = spacing;
          const glyph = kind === 'mono' || kind === 'blackheart' ? g.replace(/[\uFE0E\uFE0F]/g, '') : g;
          width += mctx.measureText(kind === 'blackheart' ? '♥' : glyph).width;
        }
      });
      return Math.max(1, width);
    }

    let pendingRelayoutKey = '';
    function scheduleFontRelayout() {
      // Symbol glyphs (♥ ♡ ★ …) may load a font subset after first render, so re-measure once fonts are ready.
      if (!document.fonts || !document.fonts.ready) return;
      const key = state.text + '|' + state.fontId;
      if (pendingRelayoutKey === key) return;
      pendingRelayoutKey = key;
      document.fonts.ready.then(() => { pendingRelayoutKey = ''; layout(); }).catch(() => { pendingRelayoutKey = ''; });
    }

    function layout() {
      ledItems().forEach(({ board, viewport, text }) => {
        if (!board || board.hidden) return;
        const W = viewport.clientWidth;
        const H = viewport.clientHeight;
        if (!W || !H) return;
        text.style.fontSize = '';
        text.style.transform = '';
        if (state.scroll) {
          offsets.delete(text);
          const fs = Math.max(30, Math.min(H * 0.56, W * 0.42));
          text.style.fontSize = fs + 'px';
          text.style.top = '50%';
          offsets.set(text, W + 12);
          text.style.transform = 'translate(' + (W + 12) + 'px, -50%)';
        } else {
          const per100 = Math.max(1, measureTextWidth(state.text || ' '));
          const byWidth = (W * 0.9) / (per100 / 100);
          const fs = Math.max(16, Math.min(H * 0.58, byWidth));
          text.style.fontSize = fs + 'px';
        }
      });
      if (state.scroll) startScroll(); else stopScroll();
    }

    function apply() {
      const fs = fontStyle(state.fontId);
      ledItems().forEach(({ board, text }) => {
        board.style.setProperty('--led-color', state.color);
        board.style.setProperty('--led-accent', state.accent);
        board.style.setProperty('--led-sym', state.sym);
        board.style.setProperty('--led-bg', state.bg);
        board.style.setProperty('--led-font', fs.stack);
        board.style.setProperty('--led-weight', String(fs.weight));
        board.classList.toggle('has-glow', state.glow);
        board.classList.toggle('has-pulse', state.pulse);
        board.classList.toggle('is-scroll', state.scroll);
        renderLedText(text, state.text || ' ');
      });
      layout();
      scheduleFontRelayout();
    }
    fontRerenders.push(() => { apply(); });

    // text input
    textInput.addEventListener('input', () => {
      state.text = textInput.value;
      syncPresetActive();
      apply();
    });
    const presetBtns = $$('#ledPresets .led-preset');
    function syncPresetActive() {
      presetBtns.forEach((b) => {
        const on = b.dataset.text === state.text;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
    syncPresetActive();
    presetBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.text = btn.dataset.text;
        textInput.value = state.text;
        syncPresetActive();
        apply();
      });
    });

    // quick-insert symbols — tap to append to the end of the sign text
    const symbolBtns = $$('#ledSymbols .led-symbol');
    symbolBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const sym = btn.dataset.symbol || btn.textContent;
        const max = textInput.maxLength > 0 ? textInput.maxLength : 60;
        let next = (textInput.value || '') + sym;
        if (next.length > max) {
          next = next.slice(0, max);
          const last = next.charCodeAt(next.length - 1);
          if (last >= 0xd800 && last <= 0xdbff) next = next.slice(0, -1); // never cut an emoji surrogate pair
          showToast('Sign text is limited to ' + max + ' characters');
        }
        textInput.value = next;
        state.text = next;
        syncPresetActive();
        apply();
        textInput.focus({ preventScroll: true });
        try { textInput.setSelectionRange(next.length, next.length); } catch (e) { /* ignore */ }
      });
    });

    // neon color swatches
    const colorBtns = $$('#ledColors .color-swatch');
    const colorCustom = $('#ledColorCustom');
    function setColor(c) {
      state.color = c;
      colorCustom.value = c;
      colorBtns.forEach((b) => {
        const on = b.dataset.ledColor.toLowerCase() === c.toLowerCase();
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      apply();
    }
    colorBtns.forEach((b) => b.addEventListener('click', () => setColor(b.dataset.ledColor)));
    colorCustom.addEventListener('input', () => setColor(colorCustom.value));

    // backgrounds
    const bgBtns = $$('#ledBgs .color-swatch');
    const bgCustom = $('#ledBgCustom');
    function setBg(c) {
      state.bg = c;
      bgCustom.value = c;
      bgBtns.forEach((b) => {
        const on = b.dataset.ledBg.toLowerCase() === c.toLowerCase();
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      apply();
    }
    bgBtns.forEach((b) => b.addEventListener('click', () => setBg(b.dataset.ledBg)));
    bgCustom.addEventListener('input', () => setBg(bgCustom.value));

    // accent neon swatches
    const accentBtns = $$('#ledAccents .color-swatch');
    const accentCustom = $('#ledAccentCustom');
    function setAccent(c) {
      state.accent = c;
      accentCustom.value = c;
      accentBtns.forEach((b) => {
        const on = b.dataset.ledAccent.toLowerCase() === c.toLowerCase();
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      apply();
    }
    accentBtns.forEach((b) => b.addEventListener('click', () => setAccent(b.dataset.ledAccent)));
    accentCustom.addEventListener('input', () => setAccent(accentCustom.value));

    // symbol / heart color swatches
    const symBtns = $$('#ledSymbolColors .color-swatch');
    const symCustom = $('#ledSymbolCustom');
    function setSym(c) {
      state.sym = c;
      if (symCustom) symCustom.value = c;
      symBtns.forEach((b) => {
        const on = b.dataset.ledSym.toLowerCase() === c.toLowerCase();
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      apply();
    }
    symBtns.forEach((b) => b.addEventListener('click', () => setSym(b.dataset.ledSym)));
    if (symCustom) symCustom.addEventListener('input', () => setSym(symCustom.value));

    // font style
    const ledFontBtns = buildFontButtons($('#ledFonts'), (f, btn) => {
      state.fontId = f.id;
      ledFontBtns.forEach((b) => { const on = b === btn; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      apply();
      refreshFonts();
    }, state.fontId);

    // effect toggles
    $('#ledGlow').addEventListener('change', (e) => { state.glow = e.target.checked; apply(); });
    $('#ledPulse').addEventListener('change', (e) => { state.pulse = e.target.checked; apply(); });
    $('#ledScroll').addEventListener('change', (e) => { state.scroll = e.target.checked; apply(); });

    // fullscreen
    let fsRotated = false;
    function syncFsRotateUI() {
      fsOverlay.classList.toggle('is-rotated', fsRotated);
      if (fsRotateBtn) {
        fsRotateBtn.textContent = fsRotated ? '🔄 Portrait' : '🔄 Landscape';
        fsRotateBtn.setAttribute('aria-pressed', fsRotated ? 'true' : 'false');
        fsRotateBtn.setAttribute('aria-label', fsRotated ? 'Rotate the LED sign back to portrait' : 'Rotate the LED sign 90 degrees to landscape');
      }
      const hint = fsOverlay.querySelector('.led-fs-hint');
      if (hint) hint.textContent = fsRotated
        ? 'Rotated 90° to landscape — tap “🔄 Portrait” to turn it back · Press Esc to exit'
        : 'Rotate your phone sideways — or tap “🔄 Landscape” if rotation lock is on · Press Esc to exit';
    }
    function toggleFsRotate() {
      if (fsOverlay.hidden) return;
      fsRotated = !fsRotated;
      syncFsRotateUI();
      // the board’s un-rotated box (100dvh × 100dvw) is now the wide sign — re-fit the text to it
      layout();
      requestAnimationFrame(() => { layout(); });
    }
    function onFsChange() {
      if (!document.fullscreenElement && !fsOverlay.hidden) closeFullscreen();
    }
    function openFullscreen() {
      fsRotated = false;
      syncFsRotateUI();
      fsOverlay.hidden = false;
      document.body.classList.add('led-fs-open');
      apply();
      requestAnimationFrame(layout);
      const btn = $('#ledFsExit');
      if (btn) btn.focus();
      try {
        const p = fsOverlay.requestFullscreen && fsOverlay.requestFullscreen();
        if (p && p.catch) p.catch(() => {});
      } catch (e) { /* overlay still covers the screen */ }
      document.addEventListener('fullscreenchange', onFsChange);
    }
    function closeFullscreen() {
      if (fsOverlay.hidden) return;
      fsRotated = false;
      syncFsRotateUI();
      fsOverlay.hidden = true;
      document.body.classList.remove('led-fs-open');
      document.removeEventListener('fullscreenchange', onFsChange);
      if (document.fullscreenElement) {
        try { const p = document.exitFullscreen(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* ignore */ }
      }
      apply();
      const openBtn = $('#ledFullscreenBtn');
      if (openBtn) openBtn.focus();
    }
    $('#ledFullscreenBtn').addEventListener('click', openFullscreen);
    $('#ledFsExit').addEventListener('click', closeFullscreen);
    if (fsRotateBtn) fsRotateBtn.addEventListener('click', toggleFsRotate);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !fsOverlay.hidden) closeFullscreen();
    });

    window.addEventListener('resize', () => { layout(); });

    apply();
  }

  /* =====================================================
     TOOL 3 — BIAS COLOR & HANGUL NAME LOCKSCREEN
     ===================================================== */

  /* ---------- English → Hangul smart transliteration ---------- */
  const NAME_DICT = {
    // girls' / unisex names
    emily: '에밀리', emma: '엠마', olivia: '올리비아', sophia: '소피아', sophie: '소피', isabella: '이사벨라', mia: '미아', ava: '에이바',
    amelia: '아멜리아', harper: '하퍼', evelyn: '에블린', abigail: '애비게일', ella: '엘라', elizabeth: '엘리자베스', camila: '카밀라', luna: '루나',
    avery: '에이버리', mila: '밀라', aria: '아리아', scarlett: '스칼렛', penelope: '페넬로피', layla: '레일라', chloe: '클로이', victoria: '빅토리아',
    madison: '매디슨', eleanor: '엘리너', grace: '그레이스', nora: '노라', riley: '라일리', zoey: '조이', zoe: '조이', hannah: '한나',
    hazel: '헤이즐', lily: '릴리', ellie: '엘리', violet: '바이올렛', lillian: '릴리언', stella: '스텔라', aurora: '오로라', natalie: '나탈리',
    emilia: '에밀리아', leah: '레아', aubrey: '오브리', willow: '윌로우', addison: '애디슨', lucy: '루시', audrey: '오드리', bella: '벨라',
    claire: '클레어', skylar: '스카일러', lucia: '루시아', josephine: '조세핀', sarah: '사라', sara: '사라', alice: '앨리스', ruby: '루비',
    eva: '에바', autumn: '오텀', gianna: '지아나', valentina: '발렌티나', sadie: '세이디', julia: '줄리아', hailey: '헤일리', ivy: '아이비',
    kaylee: '케일리', brielle: '브리엘', madelyn: '매들린', natalia: '나탈리아', quinn: '퀸', brooke: '브룩', jade: '제이드', kylie: '카일리',
    jenna: '제나', jenny: '제니', jessica: '제시카', tiffany: '티파니', katie: '케이티', kate: '케이트', amy: '에이미', anna: '안나',
    annie: '애니', ashley: '애슐리', rachel: '레이첼', megan: '메건', nicole: '니콜', stephanie: '스테파니', jennifer: '제니퍼', michelle: '미셸',
    amanda: '아만다', melissa: '멜리사', danielle: '대니엘', jasmine: '재스민', diana: '다이애나', laura: '로라', lauren: '로렌', kelly: '켈리',
    kaitlyn: '케이틀린', morgan: '모건', sydney: '시드니', taylor: '테일러', jordan: '조던', casey: '케이시', jamie: '제이미', alex: '알렉스',
    sam: '샘', max: '맥스', charlie: '찰리', robin: '로빈', dana: '데이나', erin: '에린', tina: '티나', gina: '지나', nina: '니나',
    mina: '미나', sora: '소라', yuna: '유나', hana: '하나', sakura: '사쿠라', may: '메이', june: '준', april: '에이프릴', summer: '서머',
    rose: '로즈', rosie: '로지', daisy: '데이지', poppy: '포피', iris: '아이리스', flora: '플로라', clara: '클라라', cora: '코라', freya: '프레야',
    astrid: '아스트리드', elsa: '엘사', sofia: '소피아', camille: '카미유', celine: '셀린', amelie: '아멜리', noemi: '노에미', valeria: '발레리아',
    gabriela: '가브리엘라', isabel: '이사벨', maria: '마리아', ximena: '히메나', paula: '파울라', daniela: '다니엘라', carla: '카를라', elena: '엘레나',
    tatiana: '타티아나', katya: '카탸', anastasia: '아나스타시아', svetlana: '스베틀라나', yuki: '유키', aoi: '아오이', hina: '히나', rin: '린',
    priya: '프리야', ananya: '아난야', aisha: '아이샤', fatima: '파티마', noor: '누르', amira: '아미라', leila: '레일라', nadia: '나디아',
    zara: '자라', sienna: '시에나', melody: '멜로디', harmony: '하모니', serenity: '세레니티', mya: '마야', maya: '마야', lina: '리나', lena: '레나',
    lila: '릴라', kyla: '카일라', tess: '테스', willa: '윌라', isla: '아일라', skye: '스카이', wren: '렌', nova: '노바', aria: '아리아',
    // boys' / unisex names
    james: '제임스', michael: '마이클', robert: '로버트', john: '존', david: '데이비드', william: '윌리엄', richard: '리처드', joseph: '조지프',
    thomas: '토머스', charles: '찰스', christopher: '크리스토퍼', daniel: '대니얼', matthew: '매슈', anthony: '앤서니', mark: '마크', donald: '도널드',
    steven: '스티븐', paul: '폴', andrew: '앤드루', joshua: '조슈아', kenneth: '케네스', kevin: '케빈', brian: '브라이언', george: '조지',
    timothy: '티모시', ronald: '로널드', edward: '에드워드', jason: '제이슨', jeffrey: '제프리', ryan: '라이언', jacob: '제이콥', gary: '게리',
    nicholas: '니컬러스', eric: '에릭', jonathan: '조너선', stephen: '스티븐', justin: '저스틴', scott: '스콧', brandon: '브랜던', benjamin: '벤저민',
    samuel: '새뮤얼', gregory: '그레고리', alexander: '알렉산더', frank: '프랭크', patrick: '패트릭', raymond: '레이먼드', jack: '잭', dennis: '데니스',
    jerry: '제리', tyler: '타일러', aaron: '에런', adam: '애덤', henry: '헨리', nathan: '네이선', douglas: '더글러스', zachary: '재커리',
    peter: '피터', kyle: '카일', walter: '월터', ethan: '이선', jeremy: '제러미', christian: '크리스천', keith: '키스', roger: '로저', terry: '테리',
    gerald: '제럴드', harold: '해럴드', sean: '숀', austin: '오스틴', carl: '칼', arthur: '아서', lawrence: '로런스', dylan: '딜런', jesse: '제시',
    billy: '빌리', bruce: '브루스', albert: '앨버트', gabriel: '게이브리얼', logan: '로건', alan: '앨런', wayne: '웨인', roy: '로이', ralph: '랠프',
    randy: '랜디', eugene: '유진', vincent: '빈센트', russell: '러셀', louis: '루이', philip: '필립', johnny: '조니', bradley: '브래들리', mason: '메이슨',
    lucas: '루카스', luke: '루크', oliver: '올리버', leo: '레오', noah: '노아', liam: '리암', aiden: '에이든', caleb: '케일럽', owen: '오언',
    isaac: '아이작', connor: '코너', chris: '크리스', tom: '톰', ben: '벤', dan: '댄', mike: '마이크', nick: '닉', matt: '매트', josh: '조시',
    harry: '해리', ron: '론', theo: '테오', theodore: '테오도어', felix: '펠릭스', hugo: '휴고', arlo: '알로', finn: '핀', miles: '마일스',
    leon: '리언', jonas: '조나스', nico: '니코', marco: '마르코', luca: '루카', mateo: '마테오', diego: '디에고', carlos: '카를로스', miguel: '미겔',
    juan: '후안', luis: '루이스', jose: '호세', antonio: '안토니오', francisco: '프란시스코', alejandro: '알레한드로', andres: '안드레스', fernando: '페르난도',
    rafael: '라파엘', pedro: '페드로', pablo: '파블로', sergio: '세르히오', adrian: '에이드리언', oscar: '오스카', victor: '빅터', eduardo: '에두아르도',
    emil: '에밀', erik: '에리크', hans: '한스', lars: '라르스', olaf: '올라프', sven: '스벤', ivan: '이반', dmitri: '드미트리', maksim: '막심',
    alexei: '알렉세이', raj: '라지', arjun: '아르준', rohan: '로한', jake: '제이크', milo: '마일로', noa: '노아', ezra: '에즈라', asher: '애셔',
    atlas: '아틀라스', river: '리버', rowan: '로언', soren: '소렌', evan: '에번', ian: '이언', nolan: '놀런', parker: '파커', hunter: '헌터',
    carter: '카터', jay: '제이', ray: '레이', kai: '카이', ravi: '라비', dev: '데브',
    // Korean surnames (romanized)
    kim: '킴', lee: '리', park: '박', choi: '최', jung: '정', kang: '강', cho: '조', yoon: '윤', jang: '장', lim: '임', han: '한', oh: '오',
    seo: '서', shin: '신', kwon: '권', hwang: '황', ahn: '안', song: '송', nam: '남', moon: '문', bae: '배', jin: '진', cha: '차', koo: '구',
    hong: '홍', jeon: '전', min: '민', yang: '양', son: '손', baek: '백', heo: '허', yu: '유', ko: '고', go: '고'
  };

  const HANGUL_CHO_MAP = { b: 'ㅂ', p: 'ㅍ', d: 'ㄷ', t: 'ㅌ', g: 'ㄱ', k: 'ㅋ', f: 'ㅍ', v: 'ㅂ', s: 'ㅅ', z: 'ㅈ', m: 'ㅁ', n: 'ㄴ', l: 'ㄹ', r: 'ㄹ', h: 'ㅎ', j: 'ㅈ', ch: 'ㅊ', sh: 'ㅅ', ng: 'ㅇ', y: 'ㅇ', w: 'ㅇ' };
  function composeHangul(cho, jung, jong) {
    const ci = HANGUL_CHO.indexOf(cho);
    const vi = HANGUL_JUNG.indexOf(jung);
    const fi = HANGUL_JONG.indexOf(jong || '');
    if (ci < 0 || vi < 0 || fi < 0) return '';
    return String.fromCharCode(0xAC00 + (ci * 21 + vi) * 28 + fi);
  }

  function engWordToHangul(input) {
    let w = String(input || '').toLowerCase().replace(/[^a-z]/g, '');
    if (!w) return '';
    if (NAME_DICT[w]) return NAME_DICT[w];

    // silent final e handling
    let silentE = false;
    if (w.length > 2 && w.endsWith('e')) {
      const prev = w[w.length - 2];
      if (!'aeiouy'.includes(prev)) { silentE = true; w = w.slice(0, -1); }
    }

    const isVowelAt = (i) => {
      const c = w[i];
      if (c === undefined) return false;
      if ('aeiou'.includes(c)) return true;
      if (c === 'y') {
        const n = w[i + 1];
        return !(n && 'aeiou'.includes(n));
      }
      return false;
    };

    // ---- tokenize ----
    const tokens = [];
    let i = 0;
    const vowelGroups = ['eigh', 'igh', 'eau', 'ee', 'ea', 'ie', 'oo', 'ou', 'oa', 'oi', 'oy', 'ai', 'ay', 'ey', 'ei', 'au', 'aw', 'ue', 'ew', 'ui', 'oe'];
    const VGROUP = {
      ee: ['ㅣ'], ea: ['ㅣ'], ie: ['ㅣ'], oo: ['ㅜ'], ou: ['ㅏ', 'ㅜ'], oa: ['ㅗ'], oi: ['ㅗ', 'ㅣ'], oy: ['ㅗ', 'ㅣ'],
      ai: ['ㅔ', 'ㅣ'], ay: ['ㅔ', 'ㅣ'], ey: ['ㅔ', 'ㅣ'], ei: ['ㅔ', 'ㅣ'], au: ['ㅗ'], aw: ['ㅗ'], ue: ['ㅜ'], ew: ['ㅜ'],
      ui: ['ㅜ', 'ㅣ'], oe: ['ㅗ', 'ㅣ'], igh: ['ㅏ', 'ㅣ'], eigh: ['ㅔ', 'ㅣ'], eau: ['ㅗ']
    };
    const SINGLE_V = { a: ['ㅏ'], e: ['ㅔ'], i: ['ㅣ'], o: ['ㅗ'], u: ['ㅜ'], y: ['ㅣ'] };
    const R_VOWEL = { ar: ['ㅏ'], er: ['ㅓ'], ir: ['ㅓ'], or: ['ㅗ'], ur: ['ㅓ'] };

    while (i < w.length) {
      const c = w[i];
      const two = w.slice(i, i + 2);
      const three = w.slice(i, i + 3);
      const nextIsVowel = i + 1 < w.length && isVowelAt(i + 1);

      // vowel letters / vowel y
      if ('aeiou'.includes(c) || (c === 'y' && !nextIsVowel)) {
        // r-colored single vowel
        if (w[i + 1] === 'r' && !isVowelAt(i + 2)) {
          tokens.push({ t: 'V', v: c, j: (R_VOWEL[c + 'r'] || SINGLE_V[c]).slice() });
          i += 2;
          continue;
        }
        const g3 = vowelGroups.find((g) => g.length === 3 && w.startsWith(g, i));
        if (g3) { tokens.push({ t: 'V', v: g3, j: VGROUP[g3].slice() }); i += 3; continue; }
        const g2 = vowelGroups.find((g) => g.length === 2 && w.startsWith(g, i));
        if (g2) {
          // 'ew'/'ue' etc.
          tokens.push({ t: 'V', v: g2, j: VGROUP[g2].slice() });
          i += 2;
          continue;
        }
        tokens.push({ t: 'V', v: c, j: SINGLE_V[c].slice() });
        i += 1;
        continue;
      }

      // consonant graphs
      if (three === 'tch') { tokens.push({ t: 'C', v: 'ch' }); i += 3; continue; }
      if (i === 0 && (two === 'kn')) { tokens.push({ t: 'C', v: 'n' }); i += 2; continue; }
      if (i === 0 && (two === 'wr')) { tokens.push({ t: 'C', v: 'r' }); i += 2; continue; }
      if (i === 0 && (two === 'gn')) { tokens.push({ t: 'C', v: 'n' }); i += 2; continue; }
      if (i === 0 && (two === 'ps')) { tokens.push({ t: 'C', v: 's' }); i += 2; continue; }
      if (two === 'wh') { tokens.push({ t: 'C', v: 'w' }); i += 2; continue; }
      if (two === 'ph') { tokens.push({ t: 'C', v: 'f' }); i += 2; continue; }
      if (two === 'sh') { tokens.push({ t: 'C', v: 'sh' }); i += 2; continue; }
      if (two === 'ch') { tokens.push({ t: 'C', v: 'ch' }); i += 2; continue; }
      if (two === 'th') { tokens.push({ t: 'C', v: i === 0 ? 't' : 's' }); i += 2; continue; }
      if (two === 'ck') { tokens.push({ t: 'C', v: 'k' }); i += 2; continue; }
      if (two === 'qu') { tokens.push({ t: 'C', v: 'k' }); tokens.push({ t: 'C', v: 'w' }); i += 2; continue; }
      if (two === 'gh') { i += 2; continue; }
      if (two === 'ng' && !isVowelAt(i + 2)) { tokens.push({ t: 'C', v: 'ng' }); i += 2; continue; }
      if (two === 'sc' && 'eiy'.includes(w[i + 2] || '')) { tokens.push({ t: 'C', v: 's' }); i += 2; continue; }

      if (c === 'c') {
        tokens.push({ t: 'C', v: 'eiy'.includes(w[i + 1] || '') ? 's' : 'k' });
        i += 1; continue;
      }
      if (c === 'q') { tokens.push({ t: 'C', v: 'k' }); i += 1; continue; }
      if (c === 'x') {
        if (i === 0) { tokens.push({ t: 'C', v: 'z' }); i += 1; continue; }
        tokens.push({ t: 'C', v: 'k' }); tokens.push({ t: 'C', v: 's' }); i += 1; continue;
      }
      if (c === 'h' && i === w.length - 1) { i += 1; continue; } // silent final h
      if (c === 'y') { tokens.push({ t: 'C', v: 'y' }); i += 1; continue; }
      if ('bpdfgklmnrstvwzjh'.includes(c)) {
        tokens.push({ t: 'C', v: c });
        i += 1; continue;
      }
      // unknown char: skip
      i += 1;
    }

    // apply silent-e long vowel to the last vowel token
    if (silentE) {
      for (let k = tokens.length - 1; k >= 0; k--) {
        if (tokens[k].t === 'V') {
          const j = tokens[k].j;
          if (tokens[k].v === 'a') tokens[k].j = ['ㅔ', 'ㅣ'];
          else if (tokens[k].v === 'e') tokens[k].j = ['ㅣ'];
          else if (tokens[k].v === 'i' || tokens[k].v === 'y') tokens[k].j = ['ㅏ', 'ㅣ'];
          else if (tokens[k].v === 'o') tokens[k].j = ['ㅗ'];
          else if (tokens[k].v === 'u') tokens[k].j = ['ㅜ'];
          if (j) tokens[k].long = true;
          break;
        }
      }
    }

    // ---- build syllables ----
    const out = [];
    function push(cho, jung, jong) { out.push({ cho: cho, jung: jung, jong: jong || '' }); }
    function codaOf(sym) {
      if (sym === 'm') return 'ㅁ';
      if (sym === 'n') return 'ㄴ';
      if (sym === 'ng') return 'ㅇ';
      if (sym === 'l') return 'ㄹ';
      if (sym === 'r') return 'ㄹ';
      return null;
    }
    function standalone(sym) {
      if (sym === 'ng') { push('ㅇ', 'ㅡ', ''); return; }
      const cho = HANGUL_CHO_MAP[sym] || 'ㅇ';
      // sh → 시, ch → 치, others → 으
      if (sym === 'sh') { push('ㅅ', 'ㅣ', ''); return; }
      if (sym === 'ch') { push('ㅊ', 'ㅣ', ''); return; }
      push(cho, 'ㅡ', '');
    }
    function glidedJung(onsetSym, jung) {
      if (onsetSym === 'sh') {
        return ({ 'ㅏ': 'ㅑ', 'ㅔ': 'ㅖ', 'ㅣ': 'ㅣ', 'ㅗ': 'ㅛ', 'ㅜ': 'ㅠ' })[jung] || jung;
      }
      if (onsetSym === 'y') {
        return ({ 'ㅏ': 'ㅑ', 'ㅔ': 'ㅖ', 'ㅣ': 'ㅣ', 'ㅗ': 'ㅛ', 'ㅜ': 'ㅠ' })[jung] || jung;
      }
      if (onsetSym === 'w') {
        return ({ 'ㅏ': 'ㅘ', 'ㅔ': 'ㅞ', 'ㅣ': 'ㅟ', 'ㅗ': 'ㅝ', 'ㅜ': 'ㅜ' })[jung] || jung;
      }
      return jung;
    }
    function lastSyl() { return out[out.length - 1]; }
    function attachFinalCluster(cluster, prevLong) {
      const target = lastSyl();
      if (!target || !cluster.length) return;
      // collapse identical doubles (Will, Belle, ...)
      if (cluster.length === 2 && cluster[0] === cluster[1]) cluster = [cluster[0]];

      if (cluster.length === 1) {
        const c = cluster[0];
        const cd = codaOf(c);
        if (cd) { if (!target.jong) target.jong = cd; else standalone(c); return; }
        if (c === 'k') { if (prevLong || target.jong) standalone('k'); else target.jong = 'ㄱ'; return; }
        if (c === 't' || c === 'th') { if (prevLong || target.jong) standalone('t'); else target.jong = 'ㅅ'; return; }
        if (c === 'p') { if (prevLong || target.jong) standalone('p'); else target.jong = 'ㅂ'; return; }
        if (c === 'b') { if (prevLong || target.jong) standalone('b'); else target.jong = 'ㅂ'; return; }
        if (c === 'd') { standalone('d'); return; }
        if (c === 'g') { standalone('g'); return; }
        if (c === 's') { standalone('s'); return; }
        if (c === 'z') { standalone('z'); return; }
        if (c === 'f') { standalone('f'); return; }
        if (c === 'v') { standalone('v'); return; }
        if (c === 'r') { push('ㅇ', 'ㅓ', ''); return; }
        if (c === 'ch') { standalone('ch'); return; }
        if (c === 'sh') { standalone('sh'); return; }
        if (c === 'j') { standalone('j'); return; }
        if (c === 'h') { return; }
        standalone(c);
        return;
      }
      // ---- multiple final consonants ----
      const first = cluster[0];
      const rest = cluster.slice(1);
      if (first === 'n' && (rest[0] === 'k' || rest[0] === 'g')) {
        // Frank → 프랭크, Pink → 핑크
        target.jong = 'ㅇ';
        rest.forEach((s) => standalone(s === 'g' ? 'g' : s));
        return;
      }
      if (first === 'ng') {
        target.jong = 'ㅇ';
        rest.forEach((s) => standalone(s));
        return;
      }
      if (first === 'k' && rest.length === 1 && rest[0] === 's') {
        // Max → 맥스, Alex → 알렉스
        if (!target.jong) target.jong = 'ㄱ'; else standalone('k');
        standalone('s');
        return;
      }
      if ((first === 'n' || first === 'l' || first === 'm') && rest.length === 1) {
        // nd, nt, ns, lt, ...
        if (!target.jong) target.jong = codaOf(first); else standalone(first);
        rest.forEach((s) => standalone(s));
        return;
      }
      if (first === 's' && rest.length === 1) {
        if (!target.jong) target.jong = 'ㅅ'; else standalone('s');
        standalone(rest[0]);
        return;
      }
      // generic fallback: close the syllable if possible, spell the rest
      const cd2 = codaOf(first);
      if (cd2 && !target.jong) target.jong = cd2; else standalone(first);
      rest.forEach((s) => standalone(s));
    }

    let pending = [];
    let lastVowelToken = null;
    i = 0;
    while (i < tokens.length) {
      const tk = tokens[i];
      if (tk.t === 'V') {
        let onsetSym = null;
        let onsetCho = 'ㅇ';
        if (pending.length === 1) { onsetSym = pending[0]; onsetCho = HANGUL_CHO_MAP[onsetSym] || 'ㅇ'; }
        else if (pending.length > 1) {
          for (let k = 0; k < pending.length - 1; k++) standalone(pending[k]);
          onsetSym = pending[pending.length - 1];
          onsetCho = HANGUL_CHO_MAP[onsetSym] || 'ㅇ';
        }
        pending = [];
        const jungs = tk.j.slice();
        const j0 = glidedJung(onsetSym, jungs[0]);
        push(onsetCho, j0, '');
        for (let k = 1; k < jungs.length; k++) push('ㅇ', jungs[k], '');
        lastVowelToken = tk;
        i++;

        // gather consonant cluster after this vowel
        const cluster = [];
        while (i < tokens.length && tokens[i].t === 'C') { cluster.push(tokens[i].v); i++; }
        if (cluster.length) {
          const nextIsV = i < tokens.length && tokens[i].t === 'V';
          if (nextIsV) {
            // last consonant opens the next syllable, the rest closes this one
            pending = [cluster.pop()];
            cluster.forEach((c) => {
              const target = lastSyl();
              const cd = codaOf(c);
              if (cd && target && !target.jong) target.jong = cd; else standalone(c);
            });
          } else {
            attachFinalCluster(cluster, !!lastVowelToken.long);
          }
        }
      } else {
        pending.push(tk.v);
        i++;
      }
    }
    pending.forEach((c) => standalone(c));

    return out.map((s) => composeHangul(s.cho, s.jung, s.jong)).join('');
  }

  function transliterateName(str) {
    const raw = String(str || '').trim();
    if (!raw) return '';
    if (/[가-힣]/.test(raw) && !/[a-zA-Z]/.test(raw)) return raw;
    return raw.split(/\s+/).map((word) => {
      if (/^[가-힣]+$/.test(word)) return word;
      if (/[a-zA-Z]/.test(word)) return engWordToHangul(word) || word;
      return word;
    }).join(' ');
  }

  /* ---------- Lockscreen tool ---------- */
  const LS_W = 1080;
  const LS_H = 1920;
  const LS_PHRASES = ['오늘도 빛나는 너', '너는 나의 별', '사랑해, 영원히', '내 우주는 너야', '빛나는 너에게', '함께라서 행복해', '너의 계절을 응원해', '오늘도 내 최애'];
  const LS_DESIGNS = [
    { id: 'aura', label: '✨ Dreamy Aura' },
    { id: 'starry', label: '🌌 Starry Night' },
    { id: 'holo', label: '🪩 Y2K Holo' },
    { id: 'clouds', label: '☁️ Pastel Clouds' },
    { id: 'coquette', label: '🎀 Coquette Grid' },
    { id: 'editorial', label: '🖤 Minimal Editorial' }
  ];

  function initLockscreen() {
    const canvas = $('#lsCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const nameInput = $('#lsName');
    const hangulInput = $('#lsHangul');
    const customInput = $('#lsCustomPhrase');
    const biasInput = $('#lsBiasColor');
    const fandomInput = $('#lsFandomColor');
    const biasDot = $('#lsBiasDot');
    const fandomDot = $('#lsFandomDot');
    const dimInput = $('#lsDim');
    const dimVal = $('#lsDimVal');
    const fileInput = $('#lsFileInput');
    const photoBtn = $('#lsPhotoBtn');
    const photoRemove = $('#lsPhotoRemove');
    const photoName = $('#lsPhotoName');

    const state = {
      enName: '', hangul: '', phraseIndex: 0, customPhrase: '',
      bias: FANDOM_THEMES[0].primary, fandom: FANDOM_THEMES[0].accent,
      fontId: 'jua', design: 'aura',
      img: null, imgUrl: '', dim: 0.55
    };

    function drawCoverFull(img) {
      const s = Math.max(LS_W / img.naturalWidth, LS_H / img.naturalHeight);
      const dw = img.naturalWidth * s, dh = img.naturalHeight * s;
      ctx.drawImage(img, (LS_W - dw) / 2, (LS_H - dh) / 2, dw, dh);
    }

    function drawSpacedText(text, cx, y, font, color, spacing, shadow) {
      ctx.save();
      ctx.font = font;
      ctx.fillStyle = color;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      const chars = Array.from(text);
      const widths = chars.map((c) => ctx.measureText(c).width);
      const total = widths.reduce((a, b) => a + b, 0) + spacing * Math.max(0, chars.length - 1);
      let x = cx - total / 2;
      if (shadow) { ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4; }
      chars.forEach((c, idx) => { ctx.fillText(c, x, y); x += widths[idx] + spacing; });
      ctx.restore();
    }

    function fitFontSize(text, maxSize, maxWidth, weight, family) {
      let size = maxSize;
      while (size > 16) {
        ctx.font = weight + ' ' + size + 'px ' + family;
        if (ctx.measureText(text).width <= maxWidth) break;
        size -= 4;
      }
      return size;
    }

    function drawDecor(isLight) {
      const rgb = isLight ? '46,33,69' : '255,255,255';
      const mul = isLight ? 0.55 : 1;
      // deterministic scattered sparkles & dots
      const seeds = [
        [0.14, 0.11, 20, 0.85], [0.82, 0.08, 14, 0.7], [0.9, 0.2, 10, 0.6],
        [0.1, 0.26, 12, 0.6], [0.88, 0.62, 18, 0.75], [0.08, 0.72, 14, 0.65],
        [0.16, 0.88, 12, 0.55], [0.84, 0.9, 16, 0.65], [0.72, 0.24, 9, 0.5],
        [0.28, 0.06, 10, 0.6], [0.63, 0.95, 10, 0.5]
      ];
      seeds.forEach(([px, py, s, a]) => drawSparkle(ctx, px * LS_W, py * LS_H, s, 'rgba(' + rgb + ',1)', a * mul));
      ctx.save();
      ctx.fillStyle = 'rgba(' + rgb + ',0.55)';
      [[0.05, 0.5, 4], [0.95, 0.44, 4], [0.22, 0.34, 3], [0.78, 0.36, 3], [0.2, 0.78, 3], [0.8, 0.76, 4]].forEach(([px, py, r]) => {
        ctx.beginPath(); ctx.arc(px * LS_W, py * LS_H, r, 0, Math.PI * 2); ctx.fill();
      });
      ctx.restore();
    }

    function drawMiniWing(x, y, dir, s, alpha, color) {
      ctx.save();
      ctx.translate(x, y); ctx.scale(dir, 1); ctx.globalAlpha = alpha; ctx.fillStyle = color || '#ffffff';
      for (let k = 0; k < 3; k++) {
        const len = s * (1 - k * 0.22);
        ctx.save(); ctx.rotate(-0.62 + k * 0.42);
        ctx.beginPath(); ctx.ellipse(len * 0.55, -len * 0.05, len * 0.55, s * 0.15, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    function drawTrackedText(text, x, y, align, font, color, spacing, shadow) {
      ctx.save();
      ctx.font = font;
      ctx.fillStyle = color;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      const chars = Array.from(text);
      const widths = chars.map((c) => ctx.measureText(c).width);
      const total = widths.reduce((a, b) => a + b, 0) + spacing * Math.max(0, chars.length - 1);
      let cx = align === 'right' ? x - total : (align === 'center' ? x - total / 2 : x);
      if (shadow) { ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4; }
      chars.forEach((c, idx) => { ctx.fillText(c, cx, y); cx += widths[idx] + spacing; });
      ctx.restore();
    }

    /* ---------- 6 wallpaper design artworks (drawn with Primary & Accent) ---------- */
    function drawWallpaperDesign(design, isLight) {
      const primary = state.bias, accent = state.fandom;
      if (design === 'starry') drawStarryNight(primary, accent);
      else if (design === 'holo') drawY2kHolo(primary, accent);
      else if (design === 'clouds') drawPastelClouds(primary, accent);
      else if (design === 'coquette') drawCoquetteGrid(primary, accent);
      else if (design === 'editorial') drawMinimalEditorial(primary, accent);
      else drawDreamyAura(primary, accent, isLight);
    }

    /* 1) ✨ Dreamy Aura — the original soft glowing aura orbs + subtle bokeh */
    function drawDreamyAura(primary, accent, isLight) {
      const g = ctx.createLinearGradient(0, 0, LS_W, LS_H);
      g.addColorStop(0, primary);
      g.addColorStop(1, accent);
      ctx.fillStyle = g; ctx.fillRect(0, 0, LS_W, LS_H);
      // glow blobs
      const b1 = ctx.createRadialGradient(LS_W * 0.16, LS_H * 0.18, 0, LS_W * 0.16, LS_H * 0.18, LS_W * 0.85);
      b1.addColorStop(0, 'rgba(255,255,255,0.4)'); b1.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = b1; ctx.fillRect(0, 0, LS_W, LS_H);
      const b2 = ctx.createRadialGradient(LS_W * 0.86, LS_H * 0.82, 0, LS_W * 0.86, LS_H * 0.82, LS_W * 0.9);
      b2.addColorStop(0, 'rgba(10,5,30,0.35)'); b2.addColorStop(1, 'rgba(10,5,30,0)');
      ctx.fillStyle = b2; ctx.fillRect(0, 0, LS_W, LS_H);
      // light palettes stay bright pastel — deep ink text keeps everything crisp
      const v = ctx.createLinearGradient(0, 0, 0, LS_H);
      if (isLight) {
        v.addColorStop(0, 'rgba(255,255,255,0.14)');
        v.addColorStop(0.5, 'rgba(255,255,255,0.06)');
        v.addColorStop(1, 'rgba(255,255,255,0.2)');
      } else {
        v.addColorStop(0, 'rgba(10,5,25,0.26)');
        v.addColorStop(0.5, 'rgba(10,5,25,0.14)');
        v.addColorStop(1, 'rgba(10,5,25,0.52)');
      }
      ctx.fillStyle = v; ctx.fillRect(0, 0, LS_W, LS_H);
      // soft aura bokeh orbs in the fandom hues
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      [[0.2, 0.34, 0.34, accent, 0.24], [0.82, 0.22, 0.3, primary, 0.3], [0.78, 0.66, 0.36, accent, 0.2], [0.24, 0.8, 0.3, primary, 0.22]].forEach(([px, py, rad, col, a]) => {
        const bo = ctx.createRadialGradient(px * LS_W, py * LS_H, 0, px * LS_W, py * LS_H, LS_W * rad);
        bo.addColorStop(0, hexToRgba(col, a)); bo.addColorStop(0.55, hexToRgba(col, a * 0.45)); bo.addColorStop(1, hexToRgba(col, 0));
        ctx.fillStyle = bo; ctx.fillRect(0, 0, LS_W, LS_H);
      });
      ctx.restore();
      // subtle floating bokeh circles
      ctx.save();
      [[140, 420, 26, 0.2], [930, 640, 34, 0.16], [210, 860, 16, 0.2], [880, 1090, 22, 0.14], [120, 1510, 30, 0.16], [930, 1650, 20, 0.18]].forEach(([x, y, r, a]) => {
        const bok = ctx.createRadialGradient(x, y, 0, x, y, r);
        bok.addColorStop(0, 'rgba(255,255,255,' + a + ')'); bok.addColorStop(0.7, 'rgba(255,255,255,' + (a * 0.5) + ')'); bok.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = bok; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      });
      ctx.restore();
    }

    /* 2) 🌌 Starry Night — deep gradient sky, 4-point stars, glowing crescent moon, constellations */
    function drawStarryNight(primary, accent) {
      const deep1 = mixColor('#030216', primary, 0.22);
      const deep2 = mixColor('#090628', primary, 0.3);
      const deep3 = mixColor('#0e082e', accent, 0.36);
      const sky = ctx.createLinearGradient(0, 0, 0, LS_H);
      sky.addColorStop(0, deep1); sky.addColorStop(0.5, deep2); sky.addColorStop(1, deep3);
      ctx.fillStyle = sky; ctx.fillRect(0, 0, LS_W, LS_H);

      // Primary / Accent nebula glows
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      [[0.16, 0.2, 0.7, primary, 0.5], [0.86, 0.28, 0.55, accent, 0.34], [0.8, 0.78, 0.8, primary, 0.38], [0.14, 0.88, 0.62, accent, 0.34], [0.5, 0.56, 0.55, accent, 0.16]].forEach(([px, py, rad, col, a]) => {
        const g = ctx.createRadialGradient(px * LS_W, py * LS_H, 0, px * LS_W, py * LS_H, LS_W * rad);
        g.addColorStop(0, hexToRgba(col, a)); g.addColorStop(0.5, hexToRgba(col, a * 0.42)); g.addColorStop(1, hexToRgba(col, 0));
        ctx.fillStyle = g; ctx.fillRect(0, 0, LS_W, LS_H);
      });
      ctx.restore();

      const rand = seededRandom(20261219);
      // tiny star dust
      for (let i = 0; i < 190; i++) {
        const x = rand() * LS_W, y = rand() * LS_H;
        const r = 0.8 + rand() * 2.1;
        const a = 0.22 + rand() * 0.62;
        ctx.fillStyle = 'rgba(255,255,255,' + a.toFixed(2) + ')';
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      }
      // twinkling 4-point stars in white, Primary & Accent hues (kept clear of the text block)
      let placed = 0, guard = 0;
      while (placed < 26 && guard < 400) {
        guard++;
        const x = 40 + rand() * (LS_W - 80), y = 50 + rand() * (LS_H - 100);
        if (x > 95 && x < 985 && ((y > 1000 && y < 1540) || (y > 220 && y < 320))) continue;
        const s = 9 + rand() * 20;
        const kind = placed % 3;
        const col = kind === 0 ? mixColor(accent, '#ffffff', 0.4) : (kind === 1 ? mixColor(primary, '#ffffff', 0.5) : '#ffffff');
        const halo = ctx.createRadialGradient(x, y, 0, x, y, s * 2.8);
        halo.addColorStop(0, hexToRgba(col, 0.42)); halo.addColorStop(1, hexToRgba(col, 0));
        ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(x, y, s * 2.8, 0, Math.PI * 2); ctx.fill();
        drawSparkle(ctx, x, y, s, col, 0.95);
        if (s > 17) drawSparkle(ctx, x, y, s * 0.32, '#ffffff', 0.95);
        placed++;
      }

      // subtle constellations in Primary / Accent hues
      function constellation(points, color) {
        ctx.save();
        ctx.strokeStyle = hexToRgba(color, 0.5);
        ctx.lineWidth = 2;
        ctx.beginPath();
        points.forEach(([px, py], i) => { const x = px * LS_W, y = py * LS_H; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
        ctx.stroke();
        points.forEach(([px, py], i) => {
          const x = px * LS_W, y = py * LS_H;
          const g = ctx.createRadialGradient(x, y, 0, x, y, 28);
          g.addColorStop(0, hexToRgba(color, 0.8)); g.addColorStop(1, hexToRgba(color, 0));
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 28, 0, Math.PI * 2); ctx.fill();
          drawSparkle(ctx, x, y, i % 2 ? 10 : 15, '#ffffff', 0.95);
        });
        ctx.restore();
      }
      constellation([[0.07, 0.095], [0.15, 0.06], [0.24, 0.105], [0.33, 0.065], [0.42, 0.11], [0.51, 0.08]], mixColor(accent, '#ffffff', 0.35));
      constellation([[0.72, 0.44], [0.82, 0.39], [0.9, 0.47], [0.83, 0.55], [0.72, 0.44]], mixColor(primary, '#ffffff', 0.45));
      constellation([[0.08, 0.74], [0.16, 0.8], [0.24, 0.75], [0.3, 0.83]], mixColor(accent, '#ffffff', 0.4));
      constellation([[0.78, 0.88], [0.86, 0.84], [0.93, 0.9], [0.88, 0.96]], mixColor(primary, '#ffffff', 0.4));

      // glowing crescent moon (upper right)
      const mx = LS_W * 0.79, my = LS_H * 0.125, R = 84;
      const moonGlowCol = mixColor(accent, '#fff2c4', 0.55);
      const moonHalo = ctx.createRadialGradient(mx, my, R * 0.3, mx, my, R * 4.2);
      moonHalo.addColorStop(0, hexToRgba(moonGlowCol, 0.58));
      moonHalo.addColorStop(0.45, hexToRgba(moonGlowCol, 0.2));
      moonHalo.addColorStop(1, hexToRgba(moonGlowCol, 0));
      ctx.fillStyle = moonHalo; ctx.beginPath(); ctx.arc(mx, my, R * 4.2, 0, Math.PI * 2); ctx.fill();
      // crescent built on an offscreen canvas: full disc minus offset disc
      const mc = document.createElement('canvas'); mc.width = 260; mc.height = 260;
      const m = mc.getContext('2d');
      m.fillStyle = '#ffffff';
      m.beginPath(); m.arc(130, 130, R, 0, Math.PI * 2); m.fill();
      m.globalCompositeOperation = 'destination-out';
      m.beginPath(); m.arc(130 + R * 0.46, 130 - R * 0.1, R * 0.86, 0, Math.PI * 2); m.fill();
      m.globalCompositeOperation = 'source-in';
      const mg = m.createLinearGradient(40, 40, 220, 220);
      mg.addColorStop(0, '#fffef4'); mg.addColorStop(0.55, mixColor(accent, '#fff7d6', 0.62)); mg.addColorStop(1, mixColor(primary, '#ffe9a8', 0.4));
      m.fillStyle = mg; m.fillRect(0, 0, 260, 260);
      ctx.save();
      ctx.shadowColor = hexToRgba(moonGlowCol, 0.95); ctx.shadowBlur = 56;
      ctx.drawImage(mc, mx - 130, my - 130);
      ctx.restore();
      // two tiny companion stars by the moon
      drawSparkle(ctx, mx - R * 1.5, my + R * 0.8, 13, '#ffffff', 0.9);
      drawSparkle(ctx, mx - R * 0.2, my + R * 1.75, 9, mixColor(accent, '#ffffff', 0.5), 0.9);
    }

    /* 3) 🪩 Y2K Holo — diagonal iridescent holo waves, pixel/Y2K stars, glossy chrome-tint highlights */
    function drawY2kHolo(primary, accent) {
      const hp = hexToHsl(primary), ha = hexToHsl(accent);
      // pastel iridescent base
      const base = ctx.createLinearGradient(0, 0, LS_W, LS_H);
      base.addColorStop(0, mixColor(primary, '#ffffff', 0.66));
      base.addColorStop(0.3, mixColor(accent, '#ffffff', 0.5));
      base.addColorStop(0.55, mixColor(accent, '#d9f4ff', 0.62));
      base.addColorStop(0.78, mixColor(primary, '#ffe3f8', 0.6));
      base.addColorStop(1, mixColor(primary, '#ffffff', 0.55));
      ctx.fillStyle = base; ctx.fillRect(0, 0, LS_W, LS_H);

      function holoStops(h0, alpha) {
        return [
          [0, hslCss(h0, 95, 86, alpha)],
          [0.16, hslCss(h0 + 40, 98, 82, alpha)],
          [0.32, hslCss(h0 + 105, 96, 85, alpha)],
          [0.5, hslCss(h0 + 165, 98, 86, alpha)],
          [0.67, hslCss(h0 + 225, 96, 84, alpha)],
          [0.84, hslCss(h0 + 295, 98, 84, alpha)],
          [1, hslCss(h0, 95, 88, alpha)]
        ];
      }

      // diagonal holo ribbons
      ctx.save();
      ctx.translate(LS_W / 2, LS_H / 2);
      ctx.rotate(-Math.PI / 6);
      function ribbon(y0, amp, wavelength, phase, thick, h0, alpha) {
        const x0 = -1500, x1 = 1500, step = 30;
        ctx.beginPath();
        for (let x = x0; x <= x1; x += step) {
          const y = y0 + Math.sin((x / wavelength) * Math.PI * 2 + phase) * amp;
          if (x === x0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        for (let x = x1; x >= x0; x -= step) {
          const t = (x - x0) / (x1 - x0);
          const yy = y0 + Math.sin((x / wavelength) * Math.PI * 2 + phase) * amp + thick * (0.55 + 0.45 * Math.sin(t * Math.PI));
          ctx.lineTo(x, yy);
        }
        ctx.closePath();
        const g = ctx.createLinearGradient(x0, 0, x1, 0);
        holoStops(h0, alpha).forEach(([o, c]) => g.addColorStop(o, c));
        ctx.fillStyle = g; ctx.fill();
        // crisp white specular edge along the top of each ribbon
        ctx.beginPath();
        for (let x = x0; x <= x1; x += step) {
          const y = y0 + Math.sin((x / wavelength) * Math.PI * 2 + phase) * amp;
          if (x === x0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = 'rgba(255,255,255,0.62)';
        ctx.lineWidth = 5;
        ctx.stroke();
      }
      ribbon(-880, 110, 900, 0.4, 250, hp.h, 0.66);
      ribbon(-590, 130, 760, 2.1, 200, ha.h, 0.62);
      ribbon(-290, 100, 820, 4.0, 230, hp.h + 30, 0.58);
      ribbon(30, 140, 940, 1.2, 210, ha.h + 20, 0.58);
      ribbon(350, 120, 800, 3.2, 250, hp.h + 60, 0.62);
      ribbon(650, 110, 880, 5.1, 240, ha.h, 0.6);
      ribbon(940, 100, 840, 2.6, 220, hp.h, 0.55);
      // glossy chrome-tint sheen streaks
      function sheen(yy, hh) {
        const g = ctx.createLinearGradient(-1500, 0, 1500, 0);
        g.addColorStop(0, 'rgba(255,255,255,0)');
        g.addColorStop(0.2, 'rgba(255,255,255,0.55)');
        g.addColorStop(0.35, 'rgba(255,255,255,0.06)');
        g.addColorStop(0.6, 'rgba(255,255,255,0.6)');
        g.addColorStop(0.78, 'rgba(255,255,255,0.08)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g; ctx.fillRect(-1500, yy, 3000, hh);
      }
      sheen(-420, 46);
      sheen(-60, 62);
      sheen(300, 38);
      ctx.restore();

      // glossy chrome-tint orbs at the corners
      function chromeOrb(x, y, r, tint) {
        const g = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.24, mixColor(tint, '#ffffff', 0.35));
        g.addColorStop(0.42, mixColor('#cbd5e1', tint, 0.28));
        g.addColorStop(0.58, '#ffffff');
        g.addColorStop(0.76, mixColor(tint, '#94a3b8', 0.4));
        g.addColorStop(1, '#f8fafc');
        ctx.save();
        ctx.shadowColor = hexToRgba(tint, 0.45); ctx.shadowBlur = 30; ctx.shadowOffsetY = 10;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
        ctx.restore();
        ctx.save();
        ctx.lineWidth = Math.max(2, r * 0.045); ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.beginPath(); ctx.arc(x, y, r - 1, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(x - r * 0.3, y - r * 0.4, r * 0.4, r * 0.18, -0.55, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fill();
        ctx.restore();
      }
      chromeOrb(150, 330, 104, primary);
      chromeOrb(930, 470, 60, accent);
      chromeOrb(910, 1630, 96, primary);
      chromeOrb(165, 1590, 58, accent);

      // crisp pixel / Y2K stars
      function pixelStar(cx, cy, unit, color) {
        const pattern = ['00100', '01110', '11111', '01110', '00100'];
        ctx.save();
        ctx.translate(cx - unit * 2.5, cy - unit * 2.5);
        ctx.fillStyle = color;
        for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) if (pattern[r][c] === '1') ctx.fillRect(c * unit, r * unit, unit + 0.5, unit + 0.5);
        ctx.restore();
      }
      function y2kStar(cx, cy, s, color) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, -s); ctx.quadraticCurveTo(s * 0.12, -s * 0.12, s, 0);
        ctx.quadraticCurveTo(s * 0.12, s * 0.12, 0, s);
        ctx.quadraticCurveTo(-s * 0.12, s * 0.12, -s, 0);
        ctx.quadraticCurveTo(-s * 0.12, -s * 0.12, 0, -s);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      const pixelPositions = [
        [110, 150, 7], [260, 240, 5], [420, 130, 6], [670, 190, 5], [960, 180, 7],
        [90, 560, 5], [330, 520, 6], [1010, 640, 6], [80, 760, 6], [280, 880, 10],
        [800, 820, 6], [1000, 900, 5], [70, 1130, 6], [1010, 1240, 7], [120, 1460, 8],
        [960, 1440, 5], [230, 1690, 6], [790, 1700, 5], [560, 1780, 5], [470, 1680, 4]
      ];
      pixelPositions.forEach(([x, y, u], i) => {
        const col = i % 3 === 0 ? hexToRgba(accent, 0.9) : (i % 3 === 1 ? 'rgba(255,255,255,0.95)' : hexToRgba(primary, 0.85));
        pixelStar(x, y, u, col);
      });
      [[350, 300, 34], [890, 310, 26], [140, 900, 22], [970, 1090, 30], [330, 1740, 24], [930, 1730, 20], [700, 620, 18]].forEach(([x, y, s]) => {
        y2kStar(x, y, s, 'rgba(255,255,255,0.95)');
        ctx.save(); ctx.strokeStyle = hexToRgba(accent, 0.55); ctx.lineWidth = 2;
        y2kStar(x, y, s, 'rgba(255,255,255,0)');
        ctx.restore();
      });
    }

    /* 4) ☁️ Pastel Clouds — layered dreamy pastel sky, fluffy soft-lit clouds & warm glow */
    function drawPastelClouds(primary, accent) {
      const skyTop = mixColor(mixColor('#b9e0ff', accent, 0.22), '#ffffff', 0.16);
      const skyMid = mixColor(mixColor('#ffe2ef', primary, 0.32), '#fff8fb', 0.25);
      const skyLow = mixColor(mixColor('#fff0d8', accent, 0.2), '#ffffff', 0.25);
      const sky = ctx.createLinearGradient(0, 0, 0, LS_H);
      sky.addColorStop(0, skyTop);
      sky.addColorStop(0.45, mixColor(skyTop, skyMid, 0.7));
      sky.addColorStop(0.75, skyMid);
      sky.addColorStop(1, skyLow);
      ctx.fillStyle = sky; ctx.fillRect(0, 0, LS_W, LS_H);

      // warm glow
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const warm = ctx.createRadialGradient(LS_W * 0.74, LS_H * 0.32, 0, LS_W * 0.74, LS_H * 0.32, LS_W * 0.62);
      warm.addColorStop(0, 'rgba(255,243,204,0.92)');
      warm.addColorStop(0.4, 'rgba(255,226,204,0.4)');
      warm.addColorStop(1, 'rgba(255,226,204,0)');
      ctx.fillStyle = warm; ctx.fillRect(0, 0, LS_W, LS_H);
      ctx.restore();

      function cloud(cx, cy, s, lit, shade, alpha) {
        const puffs = [[-1.05, 0.10, 0.42], [-0.55, -0.16, 0.54], [0.02, -0.34, 0.64], [0.58, -0.12, 0.5], [1.06, 0.1, 0.4], [0.4, 0.2, 0.44], [-0.3, 0.22, 0.46]];
        ctx.save();
        ctx.globalAlpha = alpha == null ? 1 : alpha;
        // shaded underside
        ctx.fillStyle = shade;
        puffs.forEach(([dx, dy, r]) => { ctx.beginPath(); ctx.arc(cx + dx * s, cy + dy * s + 0.13 * s, r * s, 0, Math.PI * 2); ctx.fill(); });
        roundRectPath(ctx, cx - 1.44 * s, cy + 0.08 * s, 2.88 * s, 0.42 * s, 0.21 * s); ctx.fill();
        // soft body
        const g = ctx.createLinearGradient(0, cy - 0.95 * s, 0, cy + 0.5 * s);
        g.addColorStop(0, lit);
        g.addColorStop(1, mixColor(lit, shade, 0.62));
        ctx.fillStyle = g;
        puffs.forEach(([dx, dy, r]) => { ctx.beginPath(); ctx.arc(cx + dx * s, cy + dy * s, r * s, 0, Math.PI * 2); ctx.fill(); });
        roundRectPath(ctx, cx - 1.42 * s, cy + 0.02 * s, 2.84 * s, 0.38 * s, 0.19 * s); ctx.fill();
        // soft top light
        const hg = ctx.createRadialGradient(cx - 0.1 * s, cy - 0.42 * s, 0, cx - 0.1 * s, cy - 0.42 * s, 0.6 * s);
        hg.addColorStop(0, 'rgba(255,255,255,0.75)'); hg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = hg;
        ctx.beginPath(); ctx.ellipse(cx - 0.1 * s, cy - 0.36 * s, 0.62 * s, 0.3 * s, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      const lit = mixColor('#ffffff', primary, 0.06);
      const shade = mixColor(mixColor(mixColor('#ffffff', primary, 0.3), '#bcd4ff', 0.4), '#9aa9d6', 0.35);
      // distant small clouds
      cloud(880, 190, 70, lit, shade, 0.72);
      cloud(210, 610, 78, lit, shade, 0.6);
      cloud(880, 790, 68, lit, shade, 0.55);
      // main clouds framing the name block
      cloud(180, 360, 140, lit, shade, 0.96);
      cloud(800, 350, 96, lit, shade, 0.92);
      cloud(110, 900, 110, lit, shade, 0.9);
      cloud(965, 1040, 90, lit, shade, 0.78);
      cloud(190, 1555, 150, lit, shade, 0.97);
      cloud(860, 1540, 130, lit, shade, 0.95);
      cloud(520, 1830, 190, lit, shade, 0.98);
      cloud(330, 1000, 58, lit, shade, 0.45);

      // dreamy white sparkles around the edges
      const rand = seededRandom(4127);
      for (let i = 0; i < 18; i++) {
        const x = 60 + rand() * (LS_W - 120), y = 80 + rand() * (LS_H - 160);
        if (x > 150 && x < 930 && y > 1000 && y < 1500) continue;
        drawSparkle(ctx, x, y, 8 + rand() * 12, '#ffffff', 0.8);
      }
    }

    /* 5) 🎀 Coquette Grid — soft pastel gingham texture + delicate bows & hearts border accents */
    function drawCoquetteGrid(primary, accent) {
      const paper = mixColor('#fff5f8', accent, 0.16);
      ctx.fillStyle = paper; ctx.fillRect(0, 0, LS_W, LS_H);
      const cell = 108;
      const stripe = mixColor(primary, accent, 0.4);
      ctx.save();
      ctx.fillStyle = hexToRgba(stripe, 0.18);
      for (let x = 0; x < LS_W; x += cell * 2) ctx.fillRect(x, 0, cell, LS_H);
      for (let y = 0; y < LS_H; y += cell * 2) ctx.fillRect(0, y, LS_W, cell);
      ctx.restore();
      // fine crisp white grid lines
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 4;
      ctx.beginPath();
      for (let x = 0; x <= LS_W; x += cell) { ctx.moveTo(x, 0); ctx.lineTo(x, LS_H); }
      for (let y = 0; y <= LS_H; y += cell) { ctx.moveTo(0, y); ctx.lineTo(LS_W, y); }
      ctx.stroke();
      ctx.restore();
      // soft light wash to keep the gingham airy
      const wash = ctx.createLinearGradient(0, 0, 0, LS_H);
      wash.addColorStop(0, 'rgba(255,255,255,0.24)'); wash.addColorStop(0.5, 'rgba(255,255,255,0.36)'); wash.addColorStop(1, 'rgba(255,255,255,0.2)');
      ctx.fillStyle = wash; ctx.fillRect(0, 0, LS_W, LS_H);

      // lace border frame
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.lineWidth = 10;
      roundRectPath(ctx, 26, 26, LS_W - 52, LS_H - 52, 46); ctx.stroke();
      ctx.strokeStyle = hexToRgba(primary, 0.5); ctx.lineWidth = 4;
      ctx.setLineDash([16, 12]);
      roundRectPath(ctx, 48, 48, LS_W - 96, LS_H - 96, 34); ctx.stroke();
      ctx.restore();

      // little hearts down both side borders
      ctx.save();
      const hcol = [accent, primary];
      for (let i = 0; i < 8; i++) {
        const y = 250 + i * 200;
        [62, LS_W - 62].forEach((x, k) => {
          heartPath(ctx, x, y, 13);
          ctx.fillStyle = hexToRgba(hcol[(i + k) % 2], 0.72); ctx.fill();
          ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.stroke();
        });
      }
      ctx.restore();

      // white lace panel behind the name block for crisp legibility
      ctx.save();
      ctx.shadowColor = hexToRgba(primary, 0.22); ctx.shadowBlur = 34; ctx.shadowOffsetY = 10;
      roundRectPath(ctx, 84, 968, LS_W - 168, 570, 66);
      ctx.fillStyle = 'rgba(255,255,255,0.68)'; ctx.fill();
      ctx.restore();
      ctx.save();
      roundRectPath(ctx, 104, 988, LS_W - 208, 530, 52);
      ctx.strokeStyle = hexToRgba(accent, 0.72); ctx.lineWidth = 4;
      ctx.setLineDash([14, 12]); ctx.stroke();
      ctx.restore();

      // satin ribbon bows
      function drawBow(cx, cy, s, rot, c1, c2) {
        ctx.save();
        ctx.translate(cx, cy); ctx.rotate(rot || 0);
        // ribbon tails
        ctx.fillStyle = c2;
        [-1, 1].forEach((d) => {
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(d * s * 0.55, s * 0.75, d * s * 0.5, s * 1.45);
          ctx.quadraticCurveTo(d * s * 0.32, s * 1.5, d * s * 0.26, s * 1.28);
          ctx.quadraticCurveTo(d * s * 0.18, s * 0.8, 0, s * 0.25);
          ctx.closePath(); ctx.fill();
        });
        // loops
        [-1, 1].forEach((d) => {
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.bezierCurveTo(d * s * 0.55, -s * 0.75, d * s * 1.35, -s * 0.7, d * s * 1.25, -s * 0.05);
          ctx.bezierCurveTo(d * s * 1.2, s * 0.5, d * s * 0.55, s * 0.55, 0, s * 0.12);
          ctx.closePath();
          const lg = ctx.createLinearGradient(0, -s * 0.6, 0, s * 0.5);
          lg.addColorStop(0, mixColor(c1, '#ffffff', 0.35)); lg.addColorStop(1, c1);
          ctx.fillStyle = lg; ctx.fill();
          // satin sheen
          ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = Math.max(2, s * 0.05);
          ctx.beginPath(); ctx.moveTo(d * s * 0.22, -s * 0.05); ctx.quadraticCurveTo(d * s * 0.62, -s * 0.42, d * s * 1.02, -s * 0.22); ctx.stroke();
        });
        // knot
        roundRectPath(ctx, -s * 0.2, -s * 0.2, s * 0.4, s * 0.44, s * 0.16);
        ctx.fillStyle = mixColor(c2, '#000000', 0.05); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = Math.max(1.5, s * 0.035); ctx.stroke();
        ctx.restore();
      }
      const bowMain = mixColor(primary, '#ffffff', 0.1);
      const bowDark = mixColor(primary, '#3b0a2a', 0.35);
      const bowAcc = mixColor(accent, '#ffffff', 0.05);
      const bowAccDark = mixColor(accent, '#3b0a2a', 0.3);
      drawBow(540, 106, 62, 0, bowMain, bowDark);
      drawBow(118, 150, 44, -0.28, bowAcc, bowAccDark);
      drawBow(LS_W - 118, 150, 44, 0.28, bowAcc, bowAccDark);
      drawBow(126, LS_H - 168, 50, -0.2, bowMain, bowDark);
      drawBow(LS_W - 126, LS_H - 168, 50, 0.2, bowMain, bowDark);
      drawBow(540, 968, 36, 0, bowAcc, bowAccDark);
      drawBow(540, 1538, 36, 0, bowAcc, bowAccDark);
    }

    /* 6) 🖤 Minimal Editorial — high-fashion magazine frame, clean color blocks & hairline border */
    function drawMinimalEditorial(primary, accent) {
      const paper = mixColor('#f6f2ec', primary, 0.05);
      ctx.fillStyle = paper; ctx.fillRect(0, 0, LS_W, LS_H);
      const bx = 56, bw = LS_W - bx * 2;
      // clean Primary color block (top)
      const bg = ctx.createLinearGradient(bx, 0, bx + bw, 0);
      bg.addColorStop(0, primary);
      bg.addColorStop(1, mixColor(primary, '#000000', 0.12));
      ctx.fillStyle = bg;
      ctx.fillRect(bx, 56, bw, 552);
      // clean Accent block band under it
      ctx.fillStyle = accent;
      ctx.fillRect(bx, 608, bw, 40);
      // small clean color blocks near the bottom
      ctx.fillRect(bx, 1652, 168, 46);
      ctx.fillStyle = primary;
      ctx.fillRect(LS_W - bx - 168, 1652, 168, 46);
      // small accent square in the field
      ctx.fillStyle = accent;
      ctx.fillRect(LS_W - bx - 128, 770, 128, 128);
      ctx.fillRect(bx, 770, 46, 128);

      // editorial micro masthead inside the block
      const blockDark = hexLuminance(primary) <= 0.45;
      const onBlock = blockDark ? 'rgba(255,255,255,0.86)' : 'rgba(26,20,36,0.78)';
      drawTrackedText('THE BIAS ISSUE', bx + 36, 112, 'left', '600 22px ' + UI_FONT, onBlock, 8, false);
      drawTrackedText('VOL. 01', bx + bw - 36, 112, 'right', '600 22px ' + UI_FONT, onBlock, 8, false);

      // thin editorial hairline border (double rule) on the paper margin
      ctx.save();
      ctx.strokeStyle = 'rgba(26,20,36,0.55)'; ctx.lineWidth = 2.5;
      ctx.strokeRect(30, 30, LS_W - 60, LS_H - 60);
      ctx.strokeStyle = 'rgba(26,20,36,0.22)'; ctx.lineWidth = 1.5;
      ctx.strokeRect(42, 42, LS_W - 84, LS_H - 84);
      ctx.restore();
    }

    function render() {
      ctx.clearRect(0, 0, LS_W, LS_H);
      const lightAvg = (hexLuminance(state.bias) + hexLuminance(state.fandom)) / 2;
      const isLight = lightAvg > 0.52;
      const design = state.design || 'aura';

      if (state.img) {
        drawCoverFull(state.img);
        const dim = state.dim;
        const g = ctx.createLinearGradient(0, 0, 0, LS_H);
        g.addColorStop(0, 'rgba(8,4,22,' + (0.25 + dim * 0.45).toFixed(3) + ')');
        g.addColorStop(0.45, 'rgba(8,4,22,' + (0.12 + dim * 0.3).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(8,4,22,' + (0.35 + dim * 0.6).toFixed(3) + ')');
        ctx.fillStyle = g; ctx.fillRect(0, 0, LS_W, LS_H);
        const t1 = ctx.createRadialGradient(LS_W * 0.12, LS_H * 0.12, 0, LS_W * 0.12, LS_H * 0.12, LS_W * 0.95);
        t1.addColorStop(0, hexToRgba(state.bias, 0.42 * dim + 0.08)); t1.addColorStop(1, hexToRgba(state.bias, 0));
        ctx.fillStyle = t1; ctx.fillRect(0, 0, LS_W, LS_H);
        const t2 = ctx.createRadialGradient(LS_W * 0.9, LS_H * 0.86, 0, LS_W * 0.9, LS_H * 0.86, LS_W * 1.05);
        t2.addColorStop(0, hexToRgba(state.fandom, 0.45 * dim + 0.08)); t2.addColorStop(1, hexToRgba(state.fandom, 0));
        ctx.fillStyle = t2; ctx.fillRect(0, 0, LS_W, LS_H);
      } else {
        drawWallpaperDesign(design, isLight);
      }
      const lightMode = state.img ? false : (design === 'aura' ? isLight : design !== 'starry');

      // contrast scrim behind the text block so it stays crisp on every design
      if (!state.img) {
        if (design === 'starry') {
          const s1 = ctx.createRadialGradient(LS_W / 2, 1205, 40, LS_W / 2, 1205, 600);
          s1.addColorStop(0, 'rgba(4,2,18,0.5)'); s1.addColorStop(0.62, 'rgba(4,2,18,0.26)'); s1.addColorStop(1, 'rgba(4,2,18,0)');
          ctx.fillStyle = s1; ctx.fillRect(0, 560, LS_W, 1300);
          const s2 = ctx.createRadialGradient(LS_W / 2, 270, 0, LS_W / 2, 270, 460);
          s2.addColorStop(0, 'rgba(4,2,18,0.42)'); s2.addColorStop(1, 'rgba(4,2,18,0)');
          ctx.fillStyle = s2; ctx.fillRect(0, 0, LS_W, 760);
        } else if (design === 'holo' || design === 'clouds') {
          const sc = ctx.createRadialGradient(LS_W / 2, 1200, 40, LS_W / 2, 1200, 560);
          sc.addColorStop(0, 'rgba(255,255,255,0.62)'); sc.addColorStop(0.6, 'rgba(255,255,255,0.34)'); sc.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = sc; ctx.fillRect(0, 580, LS_W, 1250);
        } else if (design === 'editorial') {
          const sc = ctx.createRadialGradient(LS_W / 2, 1200, 40, LS_W / 2, 1200, 520);
          sc.addColorStop(0, 'rgba(255,255,255,0.5)'); sc.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = sc; ctx.fillRect(0, 620, LS_W, 1100);
        }
      }

      // soft glow behind the name block
      const glow = ctx.createRadialGradient(LS_W / 2, 1180, 0, LS_W / 2, 1180, 500);
      if (lightMode) {
        glow.addColorStop(0, 'rgba(255,255,255,0.42)'); glow.addColorStop(1, 'rgba(255,255,255,0)');
      } else {
        glow.addColorStop(0, hexToRgba(state.accent, 0.34)); glow.addColorStop(0.55, hexToRgba(state.primary, 0.12)); glow.addColorStop(1, hexToRgba(state.accent, 0));
      }
      ctx.fillStyle = glow; ctx.fillRect(0, 520, LS_W, 1220);

      if (state.img || design === 'aura') drawDecor(lightMode);

      const fst = fontStyle(state.fontId);
      const fam = fst.stack;
      const wt = String(fst.weight);
      const ink = '46,33,69';
      const cLabel = lightMode ? 'rgba(' + ink + ',0.78)' : 'rgba(255,255,255,0.88)';
      const cName = lightMode ? '#2b1f44' : '#ffffff';
      const cEn = lightMode ? 'rgba(' + ink + ',0.82)' : 'rgba(255,255,255,0.9)';
      const cLine = lightMode ? 'rgba(' + ink + ',0.42)' : 'rgba(255,255,255,0.55)';
      const cPhrase = lightMode ? 'rgba(43,31,68,0.96)' : 'rgba(255,255,255,0.97)';
      const cBrand = lightMode ? 'rgba(' + ink + ',0.5)' : 'rgba(255,255,255,0.5)';
      // on the editorial design the top label sits inside the Primary color block
      let labelColor = cLabel;
      let labelShadow = !lightMode;
      if (!state.img && design === 'editorial') {
        const blockDark = hexLuminance(state.bias) <= 0.45;
        labelColor = blockDark ? 'rgba(255,255,255,0.94)' : 'rgba(26,20,36,0.84)';
        labelShadow = false;
      }

      // top label
      drawSpacedText('✦ FOR MY BIAS ✦', LS_W / 2, 270, '600 30px ' + UI_FONT, labelColor, 10, labelShadow);

      // Hangul name
      const hangul = (state.hangul || '').trim() || '이름';
      const nameSize = fitFontSize(hangul, 172, 920, wt, fam);
      ctx.save();
      ctx.font = wt + ' ' + nameSize + 'px ' + fam;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = cName;
      if (lightMode) {
        ctx.shadowColor = 'rgba(255,255,255,0.9)'; ctx.shadowBlur = 28;
        ctx.fillText(hangul, LS_W / 2, 1126);
        ctx.shadowColor = 'rgba(46,33,69,0.3)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 4;
        ctx.fillText(hangul, LS_W / 2, 1126);
      } else {
        ctx.shadowColor = hexToRgba(state.accent, 0.95); ctx.shadowBlur = 48;
        ctx.fillText(hangul, LS_W / 2, 1126);
        ctx.shadowColor = hexToRgba(state.primary, 0.6); ctx.shadowBlur = 24;
        ctx.fillText(hangul, LS_W / 2, 1126);
        ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 6;
        ctx.fillText(hangul, LS_W / 2, 1126);
      }
      ctx.restore();

      // English name
      const en = (state.enName || '').trim().toUpperCase() || 'YOUR NAME';
      const enSize = fitFontSize(en, 40, 860, '600', UI_FONT);
      drawSpacedText(en, LS_W / 2, 1246, '600 ' + enSize + 'px ' + UI_FONT, cEn, 10, !lightMode);

      // divider with sparkle + little wings
      ctx.save();
      ctx.strokeStyle = cLine; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(LS_W / 2 - 238, 1314); ctx.lineTo(LS_W / 2 - 34, 1314); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(LS_W / 2 + 34, 1314); ctx.lineTo(LS_W / 2 + 238, 1314); ctx.stroke();
      ctx.restore();
      drawSparkle(ctx, LS_W / 2, 1314, 16, lightMode ? 'rgba(' + ink + ',0.6)' : '#ffffff', 0.95);
      drawMiniWing(LS_W / 2 - 252, 1310, -1, 30, lightMode ? 0.55 : 0.78, lightMode ? 'rgb(' + ink + ')' : '#ffffff');
      drawMiniWing(LS_W / 2 + 252, 1310, 1, 30, lightMode ? 0.55 : 0.78, lightMode ? 'rgb(' + ink + ')' : '#ffffff');

      // phrase
      const phrase = (state.customPhrase || '').trim() || (state.phraseIndex === 'none' ? '' : LS_PHRASES[Number(state.phraseIndex)]);
      if (phrase) {
        const pSize = fitFontSize(phrase, 66, 900, wt, fam);
        ctx.save();
        ctx.font = wt + ' ' + pSize + 'px ' + fam;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        if (lightMode) {
          ctx.shadowColor = 'rgba(255,255,255,0.75)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 2;
        } else {
          ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 6;
        }
        ctx.fillStyle = cPhrase;
        ctx.fillText(phrase, LS_W / 2, 1424);
        ctx.restore();
      }

      // bottom brand
      drawSpacedText('K-POP FAN STUDIO', LS_W / 2, 1836, '600 24px ' + UI_FONT, cBrand, 6, false);
    }

    // ---- inputs ----
    nameInput.addEventListener('input', () => {
      state.enName = nameInput.value;
      const hangul = transliterateName(state.enName);
      state.hangul = hangul;
      hangulInput.value = hangul;
      render();
    });
    hangulInput.addEventListener('input', () => {
      state.hangul = hangulInput.value;
      render();
    });
    customInput.addEventListener('input', () => {
      state.customPhrase = customInput.value;
      render();
    });

    const phraseBtns = $$('#lsPhrases .phrase-chip');
    phraseBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.lsPhrase;
        state.phraseIndex = val === 'none' ? 'none' : Number(val);
        if (val !== 'none') {
          state.customPhrase = '';
          customInput.value = '';
        }
        phraseBtns.forEach((b) => {
          const on = b === btn;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        render();
      });
    });

    let themeBtns = [];
    function setColors(bias, fandom, fromTheme) {
      state.bias = bias;
      state.fandom = fandom;
      biasInput.value = bias;
      fandomInput.value = fandom;
      biasDot.style.background = bias;
      fandomDot.style.background = fandom;
      biasDot.style.color = bias;
      fandomDot.style.color = fandom;
      themeBtns.forEach((b) => {
        const on = !!fromTheme && b.dataset.primary.toLowerCase() === bias.toLowerCase() && b.dataset.accent.toLowerCase() === fandom.toLowerCase();
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      render();
    }
    themeBtns = buildThemeButtons($('#lsThemes'), (t) => setColors(t.primary, t.accent, true));
    biasInput.addEventListener('input', () => setColors(biasInput.value, state.fandom, true));
    fandomInput.addEventListener('input', () => setColors(state.bias, fandomInput.value, true));

    // wallpaper design
    let designBtns = [];
    function setDesign(id, silent) {
      state.design = LS_DESIGNS.some((d) => d.id === id) ? id : 'aura';
      designBtns.forEach((b) => {
        const on = b.dataset.design === state.design;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      if (!silent) render();
    }
    designBtns = buildDesignButtons($('#lsDesigns'), (d) => setDesign(d.id), state.design);

    // font style
    const lsFontBtns = buildFontButtons($('#lsFonts'), (f, btn) => {
      state.fontId = f.id;
      lsFontBtns.forEach((b) => { const on = b === btn; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      render();
      refreshFonts();
    }, state.fontId);
    fontRerenders.push(render);

    dimInput.addEventListener('input', () => {
      state.dim = Math.max(0.2, Math.min(0.85, Number(dimInput.value) / 100 || 0.55));
      dimVal.textContent = Math.round(state.dim * 100) + '%';
      render();
    });

    photoBtn.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', () => {
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;
      if (!file.type || !file.type.startsWith('image/')) {
        showToast('Please choose an image file (JPG, PNG, WEBP).');
        fileInput.value = '';
        return;
      }
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        if (state.imgUrl) URL.revokeObjectURL(state.imgUrl);
        state.img = img;
        state.imgUrl = url;
        photoName.textContent = 'Background photo: ' + (file.name || 'photo') + ' — processed 100% locally, never uploaded.';
        photoRemove.hidden = false;
        render();
        showToast('Background photo added — stays on your device 🔒');
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        showToast("Couldn't read that image. Try another file.");
      };
      img.src = url;
    });
    photoRemove.addEventListener('click', () => {
      if (state.imgUrl) URL.revokeObjectURL(state.imgUrl);
      state.img = null; state.imgUrl = '';
      fileInput.value = '';
      photoName.textContent = 'No photo — your gradient shows. Photos are processed 100% locally in your browser.';
      photoRemove.hidden = true;
      render();
    });

    $('#lsDownload').addEventListener('click', () => {
      const slug = (state.enName || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'lockscreen';
      afterFontsLoaded(() => {
        render();
        downloadCanvasPng(canvas, 'kpop-lockscreen-' + slug + '.png', 'Lockscreen PNG saved! Check your downloads ✨', 'Could not export PNG.');
      });
    });

    // reset everything back to defaults (wallpaper design → ✨ Dreamy Aura)
    $('#lsReset').addEventListener('click', () => {
      if (state.imgUrl) URL.revokeObjectURL(state.imgUrl);
      state.enName = ''; state.hangul = ''; state.phraseIndex = 0; state.customPhrase = '';
      state.bias = FANDOM_THEMES[0].primary; state.fandom = FANDOM_THEMES[0].accent;
      state.fontId = 'jua'; state.design = 'aura';
      state.img = null; state.imgUrl = ''; state.dim = 0.55;
      nameInput.value = ''; hangulInput.value = ''; customInput.value = ''; fileInput.value = '';
      dimInput.value = '55'; dimVal.textContent = '55%';
      photoName.textContent = 'No photo — your gradient shows. Photos are processed 100% locally in your browser.';
      photoRemove.hidden = true;
      phraseBtns.forEach((b) => {
        const on = b.dataset.lsPhrase === '0';
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      lsFontBtns.forEach((b) => {
        const on = b.dataset.font === 'jua';
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      setDesign('aura', true);
      setColors(state.bias, state.fandom, true);
      showToast('Lockscreen reset to defaults ↺');
    });

    // initial
    setColors(state.bias, state.fandom, true);
  }

  /* =====================================================
     INIT
     ===================================================== */
  function init() {
    initTabs();
    initKofi();
    initShare();
    initPhotocard();
    initFanLetter();
    initLed();
    initLockscreen();
    // once the Google Fonts arrive, re-render every canvas / LED with the chosen font
    refreshFonts();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // Small public API (handy for testing / power users)
  window.KPopFanStudio = {
    version: '1.0.0',
    transliterateName: transliterateName
  };
})();
