/** Types for lib/film/engine.js (plain JS). */
export interface FilmGrid {
  cols: number;
  rows: number;
  put(c: number, r: number, ch: string, layer: number): void;
  text(c: number, r: number, s: string, layer: number, upto?: number): void;
  box(c0: number, r0: number, w: number, h: number, progress: number, layer: number): void;
}

export interface FilmCardItem { key: string; html: string; href?: string | null; bits?: number; color?: number }
export interface FilmMetroItem { key: string; html: string; href?: string | null; stations?: number }
export interface FilmSealItem { key: string; name: string; sub?: string; href?: string | null }
export type FilmLine = [text: string, layer: number];

/** What a scene's `art` draws with: the grid, colour layers and ready-made pictures. */
export interface FilmApi {
  g: FilmGrid;
  L: { dim: number; green: number; cyan: number; rose: number; hot: number; amber: number };
  readonly C: number;
  readonly R: number;
  readonly time: number;
  label(key: string, html: string, c: number, r: number, wCells: number, cls: string, opacity: number, href?: string | null): void;
  rain(density: number, speed?: number): void;
  stars(): void;
  rail(p: number): void;
  cards(items: FilmCardItem[], p: number, o?: { cols?: (C: number) => number; top?: number; h?: number }): void;
  metro(items: FilmMetroItem[], p: number, o?: { sy?: number; start?: string; top?: number; bottom?: number }): void;
  terminal(lines: FilmLine[], p: number, o?: { w?: number; h?: number; c0?: number; r0?: number; title?: string; until?: number }): { c0: number; r0: number; w: number; h: number } | undefined;
  lock(p: number, col: number, row: number): void;
  hexdump(p: number): void;
  seals(items: FilmSealItem[], p: number): void;
  chain(before: FilmCardItem[], center: FilmCardItem, after: FilmCardItem[], p: number): void;
}

export interface EngineScene {
  id: string;
  /** Another `#hash` this scene answers to (a lesson's section id). */
  anchor?: string;
  vh?: number;
  chapter?: string;
  layout?: "top" | "center" | "read" | "quiz" | "stage";
  big?: boolean;
  eyebrow?: string;
  title?: string;
  sub?: string;
  actions?: { label: string; href: string; primary?: boolean }[];
  html?: string;
  slot?: boolean;
  art?: (api: FilmApi, p: number) => void;
  update?: (p: number, head: HTMLElement) => void;
  mount?: (head: HTMLElement) => void;
}

export interface FilmHandle {
  slots: Record<string, HTMLElement>;
  getS(): number;
  destroy(): void;
}

export function mountFilm(
  root: HTMLElement,
  opts: { scenes: EngineScene[]; RTL: boolean; t: (ar: string, en: string) => string; navigate: (href: string) => void; initialS?: number; /** The first scene's title is the page's h1 (no page content after the film has one). */ ownsHeading?: boolean }
): FilmHandle;
