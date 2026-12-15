"use client";

import { useMemo, type ReactNode } from "react";
import { useLang } from "@/lib/lang-context";
import FilmPage, { type FilmScene } from "@/components/film/FilmPage";
import { words, pathItems } from "@/components/film/art";
import { esc } from "@/lib/film/md";
import type { FilmPath } from "@/lib/film/data";

/** Career paths: the map of all of them, each path in its own scene, then the filterable list. */
export default function PathsFilm({ paths, children }: { paths: FilmPath[]; children: ReactNode }) {
  const { lang } = useLang();
  const t = (a: string, e: string) => (lang === "ar" ? a : e);
  const scenes = useMemo<FilmScene[]>(() => {
    const w = words(lang);
    const { t, lx, GO } = w;
    return [
      { id: "map", vh: 2.0, chapter: t("الخريطة", "The map"), eyebrow: t("المسارات المهنية", "Career paths"), title: t(`${paths.length} مسار، من الصفر إلى الوظيفة`, `${paths.length} career paths, from zero to the job`), sub: t("اضغط على أي مسار وادخله.", "Click any path to enter it."),
        art: (a, p) => { a.stars(); a.metro(pathItems(paths, lx, w.courses), p); } },
      ...paths.map((p): FilmScene => ({
        id: "p-" + p.id, vh: 0.9, chapter: lx(p.title), eyebrow: p.jobs.slice(0, 3).map((j) => esc(lx(j))).join(" · "), title: `${p.icon} ${esc(lx(p.title))}`, sub: esc(lx(p.description)),
        actions: [{ label: `${t("ادخل المسار", "Enter the path")} ${GO}`, href: `/roadmaps/${p.id}/`, primary: true }],
        art: (a, pp) => { a.stars(); a.metro([{ key: "one-" + p.id, html: "", stations: p.courses.length }], pp, { sy: 0.84 }); },
      })),
    ];
  }, [paths, lang]);
  return <FilmPage scenes={scenes} crumbs={[["IMBEGNAL", "/"], [t("المسارات", "Career paths")]]} after={children} />;
}
