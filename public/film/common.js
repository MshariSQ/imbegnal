'use strict';
// Shared pieces of the scroll prototypes: a character grid split into colour layers, and text that
// decodes out of cipher glyphs as its progress goes from 0 to 1.
window.Film = (() => {
  const GLYPHS = '#§λ01x?!%&/░▒▓';
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const span = (a, b, x) => clamp((x - a) / (b - a));
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const lerp = (a, b, t) => a + (b - a) * t;
  function hash2(a, b) {
    let h = Math.imul(a | 0, 374761393) ^ Math.imul((b | 0) + 0x9e3779b9, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (h ^ (h >>> 16)) >>> 0;
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const glyph = (seed) => GLYPHS[seed % GLYPHS.length];

  // layers: 1 dim, 2 green, 3 cyan, 4 rose, 5 white/hot, 6 amber
  function grid(stage, nLayers = 6) {
    const pres = [];
    for (let l = 1; l <= nLayers; l++) { const p = document.createElement('pre'); p.className = 'g' + l; stage.appendChild(p); pres[l] = p; }
    const shown = [];
    const g = { cols: 150, rows: 45, cw: 6, ch: 11, buf: [], lay: new Uint8Array(0) };
    g.measure = () => {
      const W = stage.clientWidth || innerWidth, H = stage.clientHeight || innerHeight;
      g.cols = W >= 1000 ? 150 : W >= 640 ? 112 : 70;
      const widthOf = (t) => { const q = document.createElement('pre'); q.className = 'g1 probe'; q.textContent = t.repeat(40); stage.appendChild(q); const w = q.getBoundingClientRect().width / 4000; q.remove(); return w; };
      if (Math.abs(widthOf('M') - widthOf('.')) > 0.01) stage.style.setProperty('--mono', 'monospace');
      const ratio = widthOf('M') || 0.6;
      const fs = W / (g.cols * ratio);
      g.cw = fs * ratio; g.ch = fs * 1.15;
      g.rows = Math.ceil(H / g.ch) + 1;
      g.buf = new Array(g.cols * g.rows).fill(' ');
      g.lay = new Uint8Array(g.cols * g.rows);
      stage.style.setProperty('--fs', fs + 'px');
      shown.length = 0;
    };
    g.clear = () => { g.buf.fill(' '); g.lay.fill(0); };
    g.put = (c, r, chr, L) => {
      c = Math.round(c); r = Math.round(r);
      if (c < 0 || r < 0 || c >= g.cols || r >= g.rows) return;
      const i = r * g.cols + c;
      if (L >= g.lay[i]) { g.buf[i] = chr; g.lay[i] = L; }
    };
    g.text = (c, r, s, L, upto = s.length) => { for (let i = 0; i < Math.min(upto, s.length); i++) if (s[i] !== ' ') g.put(c + i, r, s[i], L); };
    // a box whose outline draws itself clockwise from the top-left as g goes 0 -> 1
    g.box = (c0, r0, w, h, prog, L) => {
      const per = 2 * (w - 1) + 2 * (h - 1);
      const n = Math.floor(per * prog);
      for (let k = 0; k < n; k++) {
        let c, r, chr;
        if (k < w - 1) { c = c0 + k; r = r0; chr = k === 0 ? '+' : '-'; }
        else if (k < w - 1 + h - 1) { c = c0 + w - 1; r = r0 + (k - (w - 1)); chr = r === r0 ? '+' : '|'; }
        else if (k < 2 * (w - 1) + h - 1) { c = c0 + w - 1 - (k - (w - 1 + h - 1)); r = r0 + h - 1; chr = c === c0 + w - 1 ? '+' : '-'; }
        else { c = c0; r = r0 + h - 1 - (k - (2 * (w - 1) + h - 1)); chr = r === r0 + h - 1 ? '+' : '|'; }
        g.put(c, r, chr, L);
      }
      if (prog >= 1) { g.put(c0, r0, '+', L); g.put(c0 + w - 1, r0, '+', L); g.put(c0, r0 + h - 1, '+', L); g.put(c0 + w - 1, r0 + h - 1, '+', L); }
    };
    g.flush = () => {
      for (let l = 1; l <= nLayers; l++) {
        let s = '', any = false;
        for (let r = 0; r < g.rows; r++) {
          let line = '';
          const o = r * g.cols;
          for (let c = 0; c < g.cols; c++) { if (g.lay[o + c] === l) { line += g.buf[o + c]; any = true; } else line += ' '; }
          s += line + '\n';
        }
        if (!any) s = '';
        if (s !== shown[l]) { pres[l].textContent = s; shown[l] = s; }
      }
    };
    // copy of the current picture (for cross-dissolves between scenes)
    g.snapshot = () => ({ buf: g.buf.slice(), lay: g.lay.slice() });
    g.restore = (s) => { g.buf = s.buf; g.lay = s.lay; };
    return g;
  }

  // Text that decodes from cipher glyphs: p <= 0 hidden, p >= 1 plain. The full text lives in data-full.
  function cipher(el, p) {
    const full = el.dataset.full ?? (el.dataset.full = el.textContent);
    const key = p <= 0 ? 'h' : p >= 1 ? 'f' : String(Math.floor(p * 40));
    if (el.dataset.k === key) return;
    el.dataset.k = key;
    el.style.opacity = p <= 0 ? '0' : '1';
    if (p >= 1 || reduced) { el.textContent = full; return; }
    const upto = Math.floor(full.length * p);
    let s = '';
    for (let i = 0; i < full.length; i++) s += i < upto || full[i] === ' ' ? full[i] : GLYPHS[(Math.random() * GLYPHS.length) | 0];
    el.textContent = s;
  }

  let lang = 'ar';
  try { lang = localStorage.getItem('film-lang') === 'en' ? 'en' : 'ar'; } catch { /* storage blocked */ }
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  const RTL = lang === 'ar';
  // t('عربي', 'English'): the words of the interface in the current language
  const t = (a, e) => (RTL ? a : e);
  const L10 = (v) => (v && typeof v === 'object' ? v[lang] || v.en : v);
  return { GLYPHS, clamp, span, ease, lerp, hash2, glyph, reduced, grid, cipher, L10, lang, RTL, t };
})();
