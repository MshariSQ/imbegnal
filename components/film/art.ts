/** Pictures and words shared by the film pages. */
import type { FilmApi, FilmMetroItem } from "@/lib/film/engine";
import type { L10n } from "@/data/lessons/types";
import type { FilmChallenge, FilmPath } from "@/lib/film/data";
import { esc } from "@/lib/film/md";

export type T = (ar: string, en: string) => string;

/** Language helpers for a page: t('عربي', 'English'), bilingual values, counted words, levels. */
export function words(lang: "en" | "ar") {
  const RTL = lang === "ar";
  const t: T = (a, e) => (RTL ? a : e);
  const lx = (v: L10n | string | undefined) => (v && typeof v === "object" ? v[lang] || v.en : v ?? "");
  const nAr = (n: number, one: string, two: string, few: string, many: string) => (n === 1 ? one : n === 2 ? two : n <= 10 ? `${n} ${few}` : `${n} ${many}`);
  const LEVELS: Record<string, [string, string]> = { beginner: ["مبتدئ", "Beginner"], intermediate: ["متوسط", "Intermediate"], advanced: ["متقدم", "Advanced"], "all levels": ["كل المستويات", "All levels"] };
  return {
    RTL, t, lx,
    GO: RTL ? "←" : "→",
    level: (k: string) => { const v = LEVELS[String(k).toLowerCase()]; return v ? t(v[0], v[1]) : ""; },
    lessons: (n: number) => t(nAr(n, "درس واحد", "درسان", "دروس", "درساً"), n === 1 ? "1 lesson" : `${n} lessons`),
    challenges: (n: number) => t(nAr(n, "تحدٍّ واحد", "تحدّيان", "تحديات", "تحدياً"), n === 1 ? "1 challenge" : `${n} challenges`),
    courses: (n: number) => t(nAr(n, "كورس واحد", "كورسان", "كورسات", "كورساً"), n === 1 ? "1 course" : `${n} courses`),
    paths: (n: number) => t(nAr(n, "مسار واحد", "مساران", "مسارات", "مساراً"), n === 1 ? "1 career path" : `${n} career paths`),
    exercises: (n: number) => t(`${n} تمرين`, n === 1 ? "1 exercise" : `${n} exercises`),
    minutes: (n: number) => t(`${n} دقيقة`, `${n} min`),
  };
}

const span01 = (a: number, b: number, x: number) => Math.max(0, Math.min(1, (x - a) / (b - a)));

export function pathItems(paths: FilmPath[], lx: (v: L10n) => string, courses: (n: number) => string): FilmMetroItem[] {
  return paths.map((p) => ({ key: "p-" + p.id, href: `/roadmaps/${p.id}/`, stations: p.courses.length, html: `${p.icon} ${esc(lx(p.title))} <small>· ${courses(p.courses.length)}</small>` }));
}

/** Code Lab: a terminal that types, runs and passes its tests, with the languages lighting up beside it. */
export function labArt(a: FilmApi, p: number, languages: string[]) {
  const { g, L } = a;
  const wide = a.C >= 112;
  const w = Math.min(a.C - (wide ? 34 : 6), 76);
  const c0 = wide ? Math.floor((a.C - w - 26) / 2) + 26 : Math.floor((a.C - w) / 2), r0 = Math.floor(a.R * 0.34);
  a.terminal([["$ imbegnal run greet.py --tests", L.hot], ["def greet(name):", L.green], ['    return "Hello, " + name + "!"', L.amber], ["", L.green], ['print(greet("World"))', L.green], ["", L.green],
    ["> Hello, World!", L.hot], ['[PASS] greet("Sara") == "Hello, Sara!"', L.green], ['[PASS] greet("") == "Hello, !"', L.green], ["OK  2/2 tests passed      +15 XP", L.cyan]], p, { w, c0, r0, title: "imbegnal ~/code-lab", until: 0.8 });
  const lp = span01(0.3, 0.95, p), nShown = Math.ceil(languages.length * lp);
  languages.forEach((name, i) => {
    if (i >= nShown) return;
    const cur = i === nShown - 1 && lp < 1, s = (cur ? "> " : "  ") + name;
    if (wide) g.text(c0 - 26, r0 + i, s.slice(0, 24), cur ? L.hot : L.green);
    else g.text(c0 + (i % 2) * Math.floor(w / 2), r0 + 15 + Math.floor(i / 2), s.slice(0, Math.floor(w / 2) - 1), cur ? L.hot : L.green);
  });
}

/** Challenges cracked one by one; the mark sits where reading starts. */
export function challengeRows(a: FilmApi, p: number, list: FilmChallenge[], max: number, RTL: boolean, lx: (v: L10n) => string) {
  const { g, L } = a;
  const wide = a.C >= 112;
  const shown = list.slice(0, max);
  const x0 = wide ? 14 : 3, y0 = Math.floor(a.R * 0.34);
  const cp = span01(0.25, 0.95, p);
  const width = wide ? 46 : a.C - 10;
  const markX = RTL ? x0 + width + 6 : x0, starsX = RTL ? x0 : x0 + width + 6;
  shown.forEach((ch, i) => {
    const tt = i / shown.length;
    if (cp < tt) return;
    const done = cp >= tt + 0.6 / shown.length;
    for (let k = 0; k < width + 12; k++) g.put(x0 + k, y0 + i * 2, " ", L.dim);
    g.text(markX, y0 + i * 2, done ? "[x]" : "[ ]", done ? L.green : L.rose);
    g.text(starsX, y0 + i * 2, "*".repeat(ch.difficulty) + ".".repeat(Math.max(0, 3 - ch.difficulty)), L.amber);
    a.label("chr-" + ch.id, esc(lx(ch.title)), x0 + 5, y0 + i * 2 - 0.45, width, "rowl", done ? 1 : 0.4, `/challenges/${ch.id}/`);
  });
}

/** A course's lessons as stops on a line, in reading order. */
export function lessonStrip(a: FilmApi, p: number, n: number, RTL: boolean) {
  const { g, L } = a;
  const r = Math.floor(a.R * 0.66);
  const w = Math.min(a.C - 10, n * 10), c0 = Math.floor((a.C - w) / 2);
  const prog = span01(0.05, 0.6, p);
  for (let i = 0; i < w * prog; i++) g.put(RTL ? c0 + w - i : c0 + i, r, "=", L.cyan);
  for (let i = 0; i < n; i++) {
    if ((i + 0.5) / n > prog) return;
    const f = (i + 0.5) / n, x = RTL ? c0 + w - Math.round(f * w) : c0 + Math.round(f * w);
    g.put(x, r, "o", L.hot);
    g.text(x - 1, r + 1, String(i + 1).padStart(2, "0"), L.dim);
  }
}

/** A career path's courses as stations, from where you stand to the job. */
export function routeArt(a: FilmApi, p: number, stops: { key: string; html: string; href: string | null; planned: boolean }[], RTL: boolean) {
  const { g, L } = a;
  const n = stops.length, r = Math.floor(a.R * 0.62);
  const x0 = Math.floor(a.C * (RTL ? 0.88 : 0.12)), x1 = Math.floor(a.C * (RTL ? 0.12 : 0.88));
  const prog = span01(0.05, 0.85, p);
  const dir = RTL ? -1 : 1;
  for (let k = 0; k <= Math.abs(x1 - x0) * prog; k++) g.put(x0 + dir * k, r, "=", L.cyan);
  g.text(RTL ? x0 + 1 : x0 - 6, r, "[YOU]", L.hot);
  stops.forEach((s, i) => {
    const tt = (i + 1) / (n + 1);
    if (tt > prog) return;
    const x = Math.round(x0 + (x1 - x0) * tt);
    const up = i % 2 === 0;
    g.put(x, r, s.planned ? "+" : "@", s.planned ? L.amber : L.rose);
    for (let k = 1; k <= 3; k++) g.put(x, up ? r - k : r + k, "|", L.dim);
    a.label(s.key, s.html, x - 10, up ? r - 9.5 : r + 4, 20, "stop", span01(tt, tt + 0.1, prog), s.href);
  });
}

/** Code that types itself while its scene plays (for read scenes with pre.typed). */
export function typeCode(p: number, head: HTMLElement) {
  head.querySelectorAll<HTMLElement>("pre.typed").forEach((pre) => {
    const full = pre.dataset.code ?? "";
    const n = Math.floor(full.length * span01(0.05, 0.5, p));
    if (pre.dataset.n !== String(n)) { pre.dataset.n = String(n); pre.textContent = full.slice(0, n) + (n < full.length ? "▌" : ""); }
  });
}

/** Numbers that count up when their scene first shows (elements with data-n); always ends on the real number. */
export function countUp(head: HTMLElement) {
  const now = performance.now();
  const start = Number((head.dataset.countFrom ??= String(now)));
  const k = Math.min(1, (now - start) / 900);
  head.querySelectorAll<HTMLElement>("[data-n]").forEach((b) => {
    const text = String(Math.round(Number(b.dataset.n) * k));
    if (b.textContent !== text) b.textContent = text;
  });
}
export const stats = (rows: [number, string][]) => `<div class="stats">${rows.map(([n, l]) => `<div><b data-n="${n}">0</b><span>${esc(l)}</span></div>`).join("")}</div>`;
