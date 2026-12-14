'use strict';
// The film engine every page runs on. A page is a list of scenes played by scrolling:
//   - a fixed character grid behind everything (the scene's ASCII art, drawn from its progress)
//   - the scene's heading, text and buttons on top, decoding out of cipher glyphs
//   - between scenes the whole grid dissolves through glyphs into the next scene
//   - leaving a page dissolves the screen, and the next page opens out of the same dissolve
// Scene: { id, vh, chapter, layout: 'top'|'center'|'read'|'quiz', eyebrow, title, sub,
//          actions: [{label, href, primary}], html (read/quiz body), art(api, p) }
window.FilmPage = (opts) => {
  const { clamp, span, ease, lerp, hash2, GLYPHS, reduced, grid, cipher, RTL, t } = window.Film;
  const params = new URLSearchParams(location.search);
  const SHOT = params.has('shot');
  const scenes = opts.scenes;
  let TOTAL = 0;
  for (const s of scenes) { s.vh = s.vh || 1.6; s.start = TOTAL; TOTAL += s.vh; s.end = TOTAL; }

  // ------------------------------------------------------------------ DOM
  document.body.classList.add('film');
  document.body.insertAdjacentHTML('afterbegin', `
    <div id="bg" aria-hidden="true"></div><div id="over"></div><div id="heads"></div>
    <nav id="chapters" aria-label="${t('الفصول', 'Chapters')}"></nav>
    <header id="bar"><a class="brand" href="index.html">⚡ IMBEGNAL</a><nav class="crumbs" aria-label="${t('وين أنت', 'You are here')}"></nav><button class="langbtn" type="button" lang="${RTL ? 'en' : 'ar'}">${RTL ? 'EN' : 'عربي'}</button></header>
    <main id="track"></main>`);
  const crumbsEl = document.querySelector('.crumbs');
  crumbsEl.innerHTML = (opts.crumbs || []).map(([label, href], i, a) => (i === a.length - 1 || !href ? `<span>${label}</span>` : `<a href="${href}">${label}</a>`)).join('<i>›</i>');
  const track = document.getElementById('track');
  const headsEl = document.getElementById('heads');
  const overEl = document.getElementById('over');
  const chaptersEl = document.getElementById('chapters');
  for (const s of scenes) {
    const spacer = document.createElement('section');
    spacer.id = s.id; spacer.className = 'spacer'; spacer.setAttribute('aria-label', s.chapter || s.title || s.id);
    track.appendChild(spacer); s.spacer = spacer;
    const h = document.createElement('div');
    h.className = 'head ' + (s.layout || 'top');
    const actions = (s.actions || []).map((a) => `<a class="enter${a.primary ? ' primary' : ''}" href="${a.href}">${a.label}</a>`).join('');
    h.innerHTML = (s.eyebrow ? `<span class="eyebrow c">${s.eyebrow}</span>` : '') +
      (s.title ? `<${s.layout === 'center' && s.big ? 'h1' : 'h2'} class="c${s.big ? ' big' : ''}">${s.title}</${s.layout === 'center' && s.big ? 'h1' : 'h2'}>` : '') +
      (s.sub ? `<p class="c sub">${s.sub}</p>` : '') +
      (s.html ? `<div class="panel"><div class="inner">${s.html}</div></div>` : '') +
      (actions ? `<div class="actions">${actions}</div>` : '');
    headsEl.appendChild(h); s.head = h;
    s.inner = h.querySelector('.inner');
    if (s.chapter) {
      const ch = document.createElement('a');
      ch.href = '#' + s.id; ch.dataset.name = s.chapter; ch.textContent = s.chapter;
      ch.addEventListener('click', (e) => { e.preventDefault(); scrollTo({ top: (s.start + Math.min(0.3, s.vh * 0.2)) * innerHeight, behavior: reduced ? 'auto' : 'smooth' }); });
      chaptersEl.appendChild(ch); s.chEl = ch;
    }
    if (s.mount) s.mount(h);
  }

  const g = grid(document.getElementById('bg'));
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
    if (veil.dir > 0 && vt >= 1 && veil.href) { const h = veil.href; veil.href = null; location.href = h; }
    for (const [key, e] of labels) if (!used.has(key)) { e.style.opacity = '0'; e.style.pointerEvents = 'none'; }
    g.flush();
    document.body.style.setProperty('--veil', String(veil.dir > 0 ? vt : 0));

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
    time = now / 1000;
    if (!SHOT) target = clamp(scrollY / innerHeight, 0, TOTAL - 0.001);
    S = reduced || SHOT ? target : Math.abs(target - S) < 0.0005 ? target : S + (target - S) * 0.14;
    render();
    requestAnimationFrame(loop);
  }
  function layout() {
    g.measure();
    scenes.forEach((s) => { s.spacer.style.height = s.vh * innerHeight + 'px'; });
    track.style.paddingBottom = innerHeight + 'px';
  }
  // the language switch: remember the choice and where you are, then reopen the page through the dissolve
  document.querySelector('.langbtn').addEventListener('click', () => {
    try { localStorage.setItem('film-lang', RTL ? 'en' : 'ar'); sessionStorage.setItem('film-at', String(S)); } catch { /* storage blocked */ }
    if (reduced) { location.reload(); return; }
    veil = { t0: performance.now(), dir: 1, href: location.href };
  });
  // every link to another film page leaves through the dissolve
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a || e.metaKey || e.ctrlKey || a.target === '_blank') return;
    const href = a.getAttribute('href');
    if (!href || href.startsWith('http') || href.startsWith('#')) return;
    e.preventDefault();
    if (reduced) { location.href = href; return; }
    veil = { t0: performance.now(), dir: 1, href };
  });
  addEventListener('pageshow', (e) => { if (e.persisted) veil = { t0: performance.now(), dir: -1, href: null }; });
  addEventListener('resize', layout);
  history.scrollRestoration = 'manual';
  layout();
  if (params.has('at')) { target = S = clamp(parseFloat(params.get('at')) || 0, 0, TOTAL - 0.001); if (!SHOT) scrollTo(0, target * innerHeight); }
  else {
    let back = null;
    try { back = sessionStorage.getItem('film-at'); sessionStorage.removeItem('film-at'); } catch { /* storage blocked */ }
    if (back !== null) { target = S = clamp(parseFloat(back) || 0, 0, TOTAL - 0.001); scrollTo(0, target * innerHeight); }
    else scrollTo(0, 0);
  }
  render();
  requestAnimationFrame(loop);
  return { api, scenes };
};

// ------------------------------------------------------------------ shared helpers for pages
window.Site = (() => {
  const D = window.SITE_DATA;
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const { RTL, t, lang } = window.Film;
  // the text of a bilingual value ({en, ar}) in the current language
  const lx = (v) => (v && typeof v === 'object' ? v[lang] || v.en : v ?? '');
  const course = (id) => D.courses.find((c) => c.id === id);
  const planned = (id) => D.planned.find((c) => c.id === id);
  const lessonsN = (n) => (RTL ? (n === 1 ? 'درس واحد' : n === 2 ? 'درسان' : n <= 10 ? `${n} دروس` : `${n} درساً`) : n === 1 ? '1 lesson' : `${n} lessons`);
  const LEVELS = { Beginner: ['مبتدئ', 'Beginner'], Intermediate: ['متوسط', 'Intermediate'], Advanced: ['متقدم', 'Advanced'], 'All Levels': ['كل المستويات', 'All levels'] };
  const level = (k) => { const v = LEVELS[k] || LEVELS[String(k).charAt(0).toUpperCase() + String(k).slice(1)]; return v ? t(v[0], v[1]) : ''; };
  const inline = (s) => esc(s).replace(/`([^`]+)`/g, '<code dir="ltr">$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<i>$2</i>');
  // the markdown subset the lessons use: headings, paragraphs, lists, tables, quotes, code fences
  function md(src) {
    const out = [];
    const lines = String(src || '').split('\n');
    for (let i = 0; i < lines.length;) {
      const line = lines[i];
      if (/^```/.test(line)) {
        const body = []; i++;
        while (i < lines.length && !/^```/.test(lines[i])) body.push(lines[i++]);
        i++;
        out.push(`<pre class="code" dir="ltr">${esc(body.join('\n'))}</pre>`);
      } else if (/^#{1,4}\s/.test(line)) {
        const lvl = Math.min(4, line.match(/^#+/)[0].length + 1);
        out.push(`<h${lvl}>${inline(line.replace(/^#+\s*/, ''))}</h${lvl}>`); i++;
      } else if (/^\|/.test(line)) {
        const rows = [];
        while (i < lines.length && /^\|/.test(lines[i])) rows.push(lines[i++]);
        const cells = (r) => r.replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
        const body = rows.filter((r) => !/^\|[\s:|-]+\|?$/.test(r));
        out.push(`<div class="tbl"><table>${body.map((r, k) => `<tr>${cells(r).map((c) => (k === 0 ? `<th>${inline(c)}</th>` : `<td>${inline(c)}</td>`)).join('')}</tr>`).join('')}</table></div>`);
      } else if (/^>\s?/.test(line)) {
        const q = [];
        while (i < lines.length && /^>\s?/.test(lines[i])) q.push(lines[i++].replace(/^>\s?/, ''));
        out.push(`<blockquote>${inline(q.join(' '))}</blockquote>`);
      } else if (/^\s*([-*]|\d+\.)\s/.test(line)) {
        const ordered = /^\s*\d+\./.test(line);
        const items = [];
        while (i < lines.length && /^\s*([-*]|\d+\.)\s/.test(lines[i])) items.push(lines[i++].replace(/^\s*([-*]|\d+\.)\s/, ''));
        out.push(`<${ordered ? 'ol' : 'ul'}>${items.map((t) => `<li>${inline(t)}</li>`).join('')}</${ordered ? 'ol' : 'ul'}>`);
      } else if (!line.trim()) { i++; }
      else {
        const para = [];
        while (i < lines.length && lines[i].trim() && !/^(```|#{1,4}\s|\||>|\s*([-*]|\d+\.)\s)/.test(lines[i])) para.push(lines[i++]);
        out.push(`<p>${inline(para.join(' '))}</p>`);
      }
    }
    return out.join('');
  }
  const pathsWith = (courseId) => D.paths.filter((p) => p.courses.some((c) => c.id === courseId));
  const nextOf = (courseId) => D.courses.filter((c) => c.after.includes(courseId));
  return { D, esc, lx, t, RTL, course, planned, lessonsN, level, md, inline, pathsWith, nextOf };
})();
