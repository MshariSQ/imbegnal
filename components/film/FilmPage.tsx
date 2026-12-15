"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { useLang } from "@/lib/lang-context";
import { mountFilm, type EngineScene } from "@/lib/film/engine";

/** A scene; `node` is real site UI (an exercise, a quiz, Code Lab ...) placed inside the scene. */
export interface FilmScene extends Omit<EngineScene, "slot"> {
  node?: ReactNode;
}
export type Crumb = [label: string, href?: string];

// The page's breadcrumbs, shown by the film bar (components/film/FilmBar.tsx).
let crumbs: Crumb[] = [];
const listeners = new Set<() => void>();
export function setFilmCrumbs(c: Crumb[]) { crumbs = c; listeners.forEach((l) => l()); }
export function useFilmCrumbs(): Crumb[] {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => crumbs, () => crumbs);
}

/**
 * Plays a page as a film (lib/film/engine.js). Scenes must be memoised by the page (they rebuild the
 * film when they change). The film is rebuilt on a language switch, keeping its place.
 */
export default function FilmPage({ scenes, crumbs: pageCrumbs, after }: { scenes: FilmScene[]; crumbs: Crumb[]; /** Normal page content that scrolls up over the film's last frame. */ after?: ReactNode }) {
  const { lang } = useLang();
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);
  const placeRef = useRef(0);
  const hasAfter = !!after;
  const [ready, setReady] = useState(false);
  const [slots, setSlots] = useState<Record<string, HTMLElement>>({});

  useEffect(() => {
    if (!rootRef.current) return;
    const RTL = lang === "ar";
    const handle = mountFilm(rootRef.current, {
      scenes: scenes.map(({ node, ...s }) => ({ ...s, slot: !!node })),
      RTL,
      t: (ar, en) => (RTL ? ar : en),
      navigate: (href) => router.push(href),
      initialS: placeRef.current,
      ownsHeading: !hasAfter,
    });
    setSlots(handle.slots);
    setReady(true);
    return () => { placeRef.current = handle.getS(); handle.destroy(); setSlots({}); };
  }, [scenes, lang, router, hasAfter]);

  // `#hash` links: part of the content after the film, or a scene (by its `anchor`).
  useEffect(() => {
    const go = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      if (!id) return;
      const target = document.getElementById(id);
      if (target?.closest("#after")) { target.scrollIntoView(); return; }
      const scene = [...(rootRef.current?.querySelectorAll<HTMLElement>(".spacer") ?? [])].find((el) => el.id === id || el.dataset.anchor === id);
      if (scene) scrollTo({ top: scene.getBoundingClientRect().top + scrollY + innerHeight * 0.3 });
    };
    const first = setTimeout(go, 0);
    window.addEventListener("hashchange", go);
    return () => { clearTimeout(first); window.removeEventListener("hashchange", go); };
  }, []);

  useEffect(() => { setFilmCrumbs(pageCrumbs); }, [pageCrumbs]);

  const film = (
    <>
      <div ref={rootRef} className="filmroot" />
      {/* The page as text in the exported HTML (search engines, no JavaScript); the film replaces it. */}
      {!ready && (
        <div className="sr-only">
          {scenes.map((s, i) => {
            const H = i === 0 && !hasAfter ? "h1" : "h2";
            return (
              <section key={s.id}>
                {s.title && <H dangerouslySetInnerHTML={{ __html: s.title }} />}
                {s.sub && <p dangerouslySetInnerHTML={{ __html: s.sub }} />}
                {s.html && <div dangerouslySetInnerHTML={{ __html: s.html }} />}
                {s.actions?.map((x) => <a key={x.href + x.label} href={x.href}>{x.label}</a>)}
              </section>
            );
          })}
        </div>
      )}
      {scenes.map((s) => (s.node && slots[s.id] ? createPortal(s.node, slots[s.id], s.id) : null))}
    </>
  );
  // Content after the film brings its own <main> and h1.
  return after ? <>{film}<div id="after" className="film-after">{after}</div></> : <main>{film}</main>;
}
