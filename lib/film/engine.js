/* eslint-disable */
// The film engine. A page is a list of scenes played by
// scrolling: a fixed character grid behind everything draws each scene's ASCII art from its progress,
// the scene's heading and text decode out of cipher glyphs, scenes dissolve into each other through
// glyphs, and leaving the page dissolves the screen before the site's router opens the next one.
// Scene: { id, vh, chapter, layout: 'top'|'center'|'read'|'quiz'|'stage', eyebrow, title, sub,
//          actions: [{label, href, primary}], html | slot, art(api, p), update(p, head), mount(head) }
// A scene with `slot` gets an empty element (returned in `slots`) that the page fills itself.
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
const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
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


export function mountFilm(root, opts) {
  const scenes = opts.scenes.map((s) => ({ ...s }));
  let TOTAL = 0;
  for (const s of scenes) { s.vh = s.vh || 1.6; s.start = TOTAL; TOTAL += s.vh; s.end = TOTAL; }
  const { RTL, t } = opts;
  const params = new URLSearchParams(location.search);
  const SHOT = params.has('shot');

  // ------------------------------------------------------------------ DOM
  root.innerHTML = `
    <div class="film-bg" aria-hidden="true"></div><div class="film-over"></div><div class="film-heads"></div>
    <nav class="film-chapters" aria-label="${t('الفصول', 'Chapters')}"></nav>
    <div class="film-track"></div>`;
  const track = root.querySelector('.film-track');
  const headsEl = root.querySelector('.film-heads');
  const overEl = root.querySelector('.film-over');
  const chaptersEl = root.querySelector('.film-chapters');
  const slots = {};
  scenes.forEach((s, n) => {
    const tag = opts.ownsHeading && n === 0 ? 'h1' : 'h2';
    const spacer = document.createElement('section');
    spacer.id = s.id; spacer.className = 'spacer'; spacer.setAttribute('aria-label', s.chapter || s.title || s.id);
    if (s.anchor) spacer.dataset.anchor = s.anchor;
    track.appendChild(spacer); s.spacer = spacer;
    const h = document.createElement('div');
    h.className = 'head ' + (s.layout || 'top');
    const actions = (s.actions || []).map((a) => `<a class="enter${a.primary ? ' primary' : ''}" href="${a.href}">${a.label}</a>`).join('');
    h.innerHTML = (s.eyebrow ? `<span class="eyebrow c">${s.eyebrow}</span>` : '') +
      (s.title ? `<${tag} class="c${s.big ? ' big' : ''}">${s.title}</${tag}>` : '') +
      (s.sub ? `<p class="c sub">${s.sub}</p>` : '') +
      (s.html || s.slot ? `<div class="panel"><div class="inner">${s.html || ''}</div></div>` : '') +
      (actions ? `<div class="actions">${actions}</div>` : '');
    headsEl.appendChild(h); s.head = h;
    s.inner = h.querySelector('.inner');
    if (s.slot) { const el = document.createElement('div'); el.className = 'slot'; s.inner.appendChild(el); slots[s.id] = el; }
    if (s.chapter) {
      const ch = document.createElement('a');
      ch.href = '#' + s.id; ch.dataset.name = s.chapter; ch.textContent = s.chapter;
      ch.addEventListener('click', (e) => { e.preventDefault(); scrollTo({ top: track.offsetTop + (s.start + Math.min(0.3, s.vh * 0.2)) * innerHeight, behavior: reduced ? 'auto' : 'smooth' }); });
      chaptersEl.appendChild(ch); s.chEl = ch;
    }
    if (s.mount) s.mount(h);
  });

  const g = grid(root.querySelector('.film-bg'));
  const L = { dim: 1, green: 2, cyan: 3, rose: 4, hot: 5, amber: 6 };

  // ------------------------------------------------------------------ labels lined up with the grid
  const labels = new Map();
  let used = new Set();
  function label(key, html, c, r, wCells, cls, op, href) {
    let e = labels.get(key);
    if (!e) {
      e = document.createElement(href ? 'a' : 'div');
      if (href) e.href = href;
      e.className = 'glabel ' + (cls || '') + (href ? ' link' : '');
      e.innerHTML = html;
      overEl.appendChild(e); labels.set(key, e);
    }
    used.add(key);
    e.style.transform = `translate(${(c * g.cw).toFixed(1)}px, ${(r * g.ch).toFixed(1)}px)`;
    if (wCells) e.style.width = (wCells * g.cw).toFixed(1) + 'px';
    e.style.opacity = String(op);
    e.style.pointerEvents = op > 0.5 ? 'auto' : 'none';
  }

  // ------------------------------------------------------------------ art helpers
  let time = 0;
  const api = {
    g, L, label,
    get C() { return g.cols; }, get R() { return g.rows; }, get time() { return time; },
    rain(density, speed = 1) {
      for (let c = 0; c < g.cols; c++) {
        const h = hash2(c, 99);
        if ((h % 1000) / 1000 > density) continue;
        const len = 6 + (h % 14);
        const head = ((time * (6 + (h % 9)) * speed + (h % 300)) % (g.rows + len + 10)) - 5;
        for (let k = 0; k < len; k++) {
          const r = Math.floor(head - k);
          if (r < 0 || r >= g.rows) continue;
          g.put(c, r, (hash2(c, r + Math.floor(time * 3)) & 1) ? '1' : '0', k === 0 ? L.hot : k < 4 ? L.green : L.dim);
        }
      }
    },
    stars() {
      for (let r = 0; r < g.rows; r++) for (let c = 0; c < g.cols; c++) {
        const h = hash2(c, r);
        if (h % 211 !== 0) continue;
        if (!reduced && (h + Math.floor(time * 1.3 + (h % 13))) % 7 === 0) continue;
        g.put(c, r, h % 5 === 0 ? '*' : '.', L.dim);
      }
    },
    // a reading rail at the side: how far into this scene you are
    rail(p) {
      // on the side away from the chapter dots
      const r0 = Math.floor(g.rows * 0.2), r1 = Math.floor(g.rows * 0.86), c = RTL ? g.cols - 3 : 2;
      for (let r = r0; r <= r1; r++) g.put(c, r, (r - r0) / (r1 - r0) <= p ? '#' : '|', (r - r0) / (r1 - r0) <= p ? L.green : L.dim);
    },
    // boxes that draw themselves, with real-text labels; items: {key, html, href, bits}
    cards(items, p, o = {}) {
      const C = g.cols, R = g.rows;
      const n = o.cols ? o.cols(C) : C >= 140 ? 5 : C >= 100 ? 4 : 2;
      const gap = 2, margin = C >= 112 ? 22 : 6;
      const cw = Math.floor((C - margin - (n - 1) * gap) / n);
      const rows = Math.ceil(items.length / n);
      const top = Math.floor(R * (o.top ?? 0.34));
      const chh = Math.max(4, Math.min(o.h ?? 6, Math.floor((R - top - 2) / rows) - 1));
      const left = Math.floor((C - (n * cw + (n - 1) * gap)) / 2);
      items.forEach((it, k) => {
        const col = k % n, row = Math.floor(k / n);
        const c0 = left + (RTL ? n - 1 - col : col) * (cw + gap), r0 = top + row * (chh + 1);
        if (r0 + chh > R) return;
        const a = (k / items.length) * 0.55 + 0.04;
        const prog = span(a, a + 0.2, p);
        if (prog <= 0) return;
        g.box(c0, r0, cw, chh, ease(prog), prog < 1 ? L.hot : it.color ?? L.green);
        if (prog >= 1 && it.bits !== undefined) {
          const barW = cw - 4, fill = Math.round(barW * clamp(it.bits));
          for (let i = 0; i < barW; i++) g.put(c0 + 2 + i, r0 + chh - 2, i < fill ? ((hash2(i, k) & 1) ? '1' : '0') : '.', i < fill ? L.green : L.dim);
        }
        label(it.key, it.html, c0 + 1, r0 + 0.6, cw - 2, 'gcard', span(0.85, 1, prog), it.href);
      });
    },
    // lines from a start to several ends, like a metro map; items: {key, html, href, stations}
    metro(items, p, o = {}) {
      const C = g.cols, R = g.rows;
      const sx = Math.floor(C * 0.08), sy = Math.floor(R * (o.sy ?? 0.62));
      const x1 = Math.floor(C * (C >= 112 ? 0.58 : 0.5));
      const n = items.length;
      g.text(sx - 2, sy, o.start ?? '[YOU]', L.hot);
      items.forEach((it, i) => {
        const ty = n === 1 ? sy : Math.round(lerp(R * (o.top ?? 0.3), R * (o.bottom ?? 0.96), i / (n - 1)));
        const xa = sx + 5, xb = Math.min(x1 - 8, xa + 3 + Math.round(Math.abs(ty - sy) * 1.6));
        const a = (i / n) * 0.55 + 0.05;
        const prog = span(a, a + 0.3, p);
        if (prog <= 0) return;
        const cells = [];
        for (let c = sx + 3; c < xa; c++) cells.push([c, sy, '=']);
        const dx = xb - xa, dy = ty - sy, steps = Math.max(Math.abs(dx), Math.abs(dy) * 1.6, 1);
        for (let k = 0; k <= steps; k++) cells.push([xa + (dx * k) / steps, sy + (dy * k) / steps, dy === 0 ? '=' : Math.abs(dy) * 1.9 > Math.abs(dx) * 1.2 ? '|' : dy < 0 ? '/' : '\\']);
        for (let c = xb + 1; c <= x1; c++) cells.push([c, ty, '=']);
        const m = Math.floor(cells.length * prog);
        for (let k = 0; k < m; k++) g.put(cells[k][0], cells[k][1], cells[k][2], prog < 1 ? L.hot : L.cyan);
        if (prog >= 1) {
          for (let k = 1; k <= (it.stations || 0); k++) g.put(xb + Math.round(((x1 - xb) * k) / (it.stations + 1)), ty, 'o', L.green);
          g.put(x1 + 1, ty, '@', L.rose);
          if (!reduced) { const cell = cells[Math.floor(((time * 0.25 + i * 0.13) % 1) * (cells.length - 1))]; g.put(cell[0], cell[1], '#', L.hot); }
        }
        label(it.key, it.html, x1 + 3, ty - 0.45, 0, 'pathl', span(0.8, 1, prog), it.href);
      });
    },
    // a terminal window; lines: [[text, layer]] typed out as p grows
    terminal(lines, p, o = {}) {
      const C = g.cols, R = g.rows;
      const w = Math.min(C - 6, o.w ?? 78), h = Math.min(R - 4, o.h ?? lines.length + 5);
      const c0 = o.c0 ?? Math.floor((C - w) / 2), r0 = o.r0 ?? Math.floor(R * 0.34);
      const frame = span(0, 0.12, p);
      g.box(c0, r0, w, h, frame, L.cyan);
      if (frame < 1) return;
      for (let r = r0 + 1; r < r0 + h - 1; r++) for (let c = c0 + 1; c < c0 + w - 1; c++) g.put(c, r, ' ', L.dim);
      g.text(c0 + 2, r0 + 1, ('( ) ( ) ( )   ' + (o.title ?? 'imbegnal')).slice(0, w - 4), L.dim);
      for (let i = 1; i < w - 1; i++) g.put(c0 + i, r0 + 2, '-', L.dim);
      const total = lines.reduce((s, l) => s + l[0].length + 1, 0);
      let left = Math.floor(total * span(0.12, o.until ?? 0.85, p));
      lines.slice(0, h - 4).forEach(([txt, layer], i) => {
        const n = Math.min(left, txt.length);
        g.text(c0 + 2, r0 + 3 + i, txt.slice(0, w - 4), layer, n);
        if (left > 0 && left <= txt.length && Math.floor(time * 2) % 2) g.put(c0 + 2 + n, r0 + 3 + i, '_', L.hot);
        left -= txt.length + 1;
      });
      return { c0, r0, w, h };
    },
    lock(p, lc, lr) {
      const open = span(0.3, 0.55, p);
      const lift = Math.round(open * 3);
      for (let r = lr - 4; r < lr + 11; r++) for (let c = lc - 2; c < lc + 17; c++) g.put(c, r, ' ', L.cyan);
      ['  .--------.  ', ' /  .----.  \\ ', ' | |      | | ', ' | |      | | '].forEach((line, i) => g.text(lc, lr + i - lift, line, open >= 1 ? L.green : L.amber));
      const code = open >= 1 ? '1337' : Array.from({ length: 4 }, (_, i) => String(hash2(i, Math.floor(time * 12)) % 10)).join('');
      ['.-+--------+-.', '|            |', `|   [${code}]   |`, '|            |', "'------------'"].forEach((line, i) => g.text(lc, lr + 4 + i, line, open >= 1 ? L.green : i === 2 ? L.rose : L.amber));
      if (open >= 1) g.text(lc - 1, lr + 10, ' FLAG{unlocked} ', L.hot);
    },
    hexdump(p) {
      const off = Math.floor(time * 2 + p * 40);
      for (let r = 0; r < g.rows; r += 2) {
        let s = '0x' + ((r + off) * 16).toString(16).padStart(6, '0') + '  ';
        for (let k = 0; k < 40; k++) s += (hash2(r + off, k) % 256).toString(16).padStart(2, '0') + ' ';
        g.text(0, r, s.slice(0, g.cols), L.dim);
      }
    },
    // stamped seals; items: {key, name, sub, href}
    seals(items, p) {
      const C = g.cols, R = g.rows, top = Math.floor(R * 0.34), mx = C >= 112 ? 11 : 3;
      let c = mx, r = top;
      items.forEach((it, k) => {
        const name = it.name.length > 22 ? it.name.slice(0, 21) + '.' : it.name;
        const w = name.length + 4;
        if (c + w > C - mx) { c = mx; r += 5; }
        const a = (k / items.length) * 0.7 + 0.03;
        const prog = span(a, a + 0.12, p);
        const x = RTL ? C - c - w : c;
        c += w + 3;
        if (prog <= 0 || r + 3 >= R) return;
        if (prog < 0.5) for (let q = 0; q < 14; q++) { const an = (q / 14) * Math.PI * 2; g.put(x + w / 2 + Math.cos(an) * (1 + prog * 8) * 1.8, r + 1 + Math.sin(an) * (1 + prog * 8) * 0.5, '*', L.hot); }
        const colr = prog < 1 ? L.hot : L.amber;
        g.text(x, r, ' .' + '-'.repeat(w - 4) + '. ', colr);
        g.text(x, r + 1, '( ' + name + ' )', prog < 1 ? L.hot : L.green);
        g.text(x, r + 2, " '" + '-'.repeat(w - 4) + "' ", colr);
        g.text(x + 2, r + 3, (it.sub || '').slice(0, w - 3), L.dim);
        if (it.href) label(it.key, '', x, r, w, 'hit', prog >= 1 ? 1 : 0, it.href);
      });
    },
    // before -> this -> after, three columns joined by lines
    chain(before, center, after, p) {
      const C = g.cols, R = g.rows;
      const cy = Math.floor(R * 0.6), colX = RTL ? [Math.floor(C * 0.78), Math.floor(C * 0.47), Math.floor(C * 0.16)] : [Math.floor(C * 0.16), Math.floor(C * 0.47), Math.floor(C * 0.78)];
      const fwd = RTL ? 1 : -1; // which side of a box faces the centre
      const place = (list, x, t0, kind) => list.forEach((it, i) => {
        const y = list.length === 1 ? cy : Math.round(lerp(cy - 8, cy + 8, i / (list.length - 1)));
        const prog = span(t0 + i * 0.05, t0 + 0.2 + i * 0.05, p);
        if (prog <= 0) return;
        g.box(x - 10, y - 1, 21, 3, ease(prog), kind === 'this' ? L.hot : L.cyan);
        label(it.key, it.html, x - 9, y - 0.45, 19, 'chainl', span(0.85, 1, prog), it.href);
        const link = span(t0 + 0.15, t0 + 0.35, p);
        if (kind !== 'this' && link > 0) {
          const xs = kind === 'before' ? x - 11 * fwd : x + 11 * fwd, xe = kind === 'before' ? colX[1] + 11 * fwd : colX[1] - 11 * fwd;
          const steps = Math.abs(xe - xs);
          for (let k = 0; k <= steps * link; k++) {
            const t = k / steps;
            const cx = lerp(xs, xe, t), yy = lerp(y, cy, smoothT(t));
            g.put(cx, yy, (Math.floor(k - time * 6) % 3 + 3) % 3 === 0 ? '•' : '·', L.cyan);
          }
        }
      });
      const smoothT = (t) => t * t * (3 - 2 * t);
      place([center], colX[1], 0.02, 'this');
      place(before, colX[0], 0.12, 'before');
      place(after, colX[2], 0.3, 'after');
      if (!before.length) g.text(colX[0] - 6, cy, RTL ? 'start here >' : '< start here', L.dim);
      if (!after.length) g.text(colX[2] - 6, cy, RTL ? '< the top' : 'the top >', L.dim);
    },
  };

  // ------------------------------------------------------------------ the frame
  let S = 0, target = 0;
  const XF = 0.16;
  const sceneIndex = (s) => { const i = scenes.findIndex((x) => s < x.end); return i < 0 ? scenes.length - 1 : i; };
  const progOf = (sc, s) => span(sc.start, sc.end, s);
  let veil = { t0: performance.now(), dir: -1, href: null }; // -1 opening, +1 leaving

  function composite(A, B, k, layer = 3) {
    const buf = new Array(A.buf.length), lay = new Uint8Array(A.buf.length);
    for (let r = 0; r < g.rows; r++) for (let c = 0; c < g.cols; c++) {
      const idx = r * g.cols + c;
      const h = (hash2(c, r) % 1000) / 1000;
      if (h < k - 0.15) { buf[idx] = B.buf[idx]; lay[idx] = B.lay[idx]; }
      else if (h < k + 0.15) {
        if (A.lay[idx] || B.lay[idx] || (hash2(r, c) % 17 === 0)) { buf[idx] = GLYPHS[hash2(c + Math.floor(time * 20), r) % GLYPHS.length]; lay[idx] = layer; }
        else { buf[idx] = ' '; lay[idx] = 0; }
      } else { buf[idx] = A.buf[idx]; lay[idx] = A.lay[idx]; }
    }
    g.restore({ buf, lay });
  }

  function render() {
    used = new Set();
    const i = sceneIndex(S);
    const sc = scenes[i];
    const p = progOf(sc, S);
    const next = scenes[i + 1];
    const k = next ? span(1 - XF, 1, p) : 0;
    g.clear();
    if (sc.art) sc.art(api, Math.min(p / (1 - XF), 1));
    if (k > 0) {
      const A = g.snapshot(), keep = used;
      g.clear(); used = new Set();
      if (next.art) next.art(api, 0);
      const B = g.snapshot();
      used = keep;
      composite(A, B, k);
      for (const [key, e] of labels) if (used.has(key)) e.style.opacity = String(Math.min(Number(e.style.opacity || 1), 1 - k));
    }
    // opening and leaving the page: the screen dissolves
    const vt = clamp((performance.now() - veil.t0) / 420);
    const vk = veil.dir < 0 ? 1 - vt : vt;
    if (vk > 0 && !reduced && !SHOT) {
      const A = g.snapshot();
      const B = { buf: new Array(A.buf.length).fill(' '), lay: new Uint8Array(A.buf.length) };
      composite(A, B, vk * 1.3, 2);
    }
    if (veil.dir > 0 && vt >= 1 && veil.href) { const h = veil.href; veil.href = null; opts.navigate(h); }
    for (const [key, e] of labels) if (!used.has(key)) { e.style.opacity = '0'; e.style.pointerEvents = 'none'; }
    g.flush();

    scenes.forEach((s, j) => {
      const sp = progOf(s, S);
      const inP = j === 0 ? 1 : span(0, Math.min(0.1, 0.25 / s.vh), sp);
      const outP = scenes[j + 1] ? 1 - span(1 - XF, 1 - XF * 0.3, sp) : 1;
      const v = j === i ? Math.min(inP, outP) : 0;
      s.head.style.visibility = v > 0 ? 'visible' : 'hidden';
      s.head.style.pointerEvents = v > 0.6 ? 'auto' : 'none';
      s.head.querySelectorAll(':scope > .c').forEach((el, q) => cipher(el, span(q * 0.15, 0.6 + q * 0.15, v)));
      const acts = s.head.querySelector('.actions');
      if (acts) acts.style.opacity = String(span(0.7, 1, v));
      if (s.inner && j === i && s.layout === 'read') readPanel(s, sp, v);
      if (s.update && j === i) s.update(sp, s.head);
      if (s.chEl) s.chEl.classList.toggle('on', j === i);
    });
  }
  // a reading panel: the text scrolls through a window as the scene plays
  function readPanel(s, sp, v) {
    const panel = s.inner.parentElement;
    panel.style.opacity = String(v);
    const ph = panel.clientHeight, ih = s.inner.scrollHeight;
    const travel = Math.max(0, ih - ph * 0.82);
    const t = span(0.06, 0.9, sp);
    const y = travel * t;
    s.inner.style.transform = `translateY(${(-y).toFixed(1)}px)`;
    for (const b of s.inner.children) {
      const top = b.offsetTop - y, bottom = top + b.offsetHeight;
      const vis = clamp((ph - top) / Math.min(160, ph * 0.3)) * clamp(bottom / 60);
      b.style.opacity = (0.08 + vis * 0.92).toFixed(3);
      if (b.matches('h3,h4')) cipher(b, vis > 0.5 ? 1 : span(0, 0.5, vis) * 2);
    }
  }

  function loop(now) {
    if (!alive) return;
    time = now / 1000;
    // page content after the film has scrolled over it: nothing to draw
    const covered = !SHOT && track.getBoundingClientRect().bottom <= 80; // 80: under the site bar
    root.classList.toggle('covered', covered);
    if (!SHOT) target = clamp((scrollY - track.offsetTop) / innerHeight, 0, TOTAL - 0.001);
    S = reduced || SHOT ? target : Math.abs(target - S) < 0.0005 ? target : S + (target - S) * 0.14;
    if (!covered) render();
    requestAnimationFrame(loop);
  }
  function layout() {
    g.measure();
    scenes.forEach((s) => { s.spacer.style.height = s.vh * innerHeight + 'px'; });
    track.style.paddingBottom = innerHeight + 'px';
  }
  // every link to another film page leaves through the dissolve
  const onClick = (e) => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank' || a.hasAttribute('download')) return;
    const href = a.getAttribute('href');
    if (!href || /^[a-z]+:/i.test(href) || href.startsWith('#')) return;
    e.preventDefault();
    if (reduced) { opts.navigate(href); return; }
    veil = { t0: performance.now(), dir: 1, href };
  };
  document.addEventListener('click', onClick, true);
  addEventListener('resize', layout);
  layout();
  const startAt = params.has('at') ? parseFloat(params.get('at')) : opts.initialS;
  if (startAt) { target = S = clamp(startAt || 0, 0, TOTAL - 0.001); if (!SHOT) scrollTo({ top: track.offsetTop + target * innerHeight, behavior: "instant" }); }
  render();
  let alive = true;
  requestAnimationFrame(loop);
  return {
    slots,
    getS: () => S,
    destroy() {
      alive = false;
      document.removeEventListener('click', onClick, true);
      removeEventListener('resize', layout);
      root.innerHTML = '';
    },
  };
}
