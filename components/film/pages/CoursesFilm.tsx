"use client";

import { useMemo, type ReactNode } from "react";
import { useLang } from "@/lib/lang-context";
import { useStudy } from "@/lib/study-store";
import FilmPage, { type FilmScene } from "@/components/film/FilmPage";
import { words, lessonStrip } from "@/components/film/art";
import { esc } from "@/lib/film/md";
import type { FilmCatalog } from "@/lib/film/data";

/** The course catalogue: every course on one board, each course in its own scene, then the searchable list. */
export default function CoursesFilm({ catalog, children }: { catalog: FilmCatalog; children: ReactNode }) {
  const { lang } = useLang();
  const study = useStudy();
  const doneKey = Object.keys(study.lessons).filter((k) => study.lessons[k]?.done).sort().join(",");
  const scenes = useMemo<FilmScene[]>(() => {
    const w = words(lang);
    const { t, lx, GO, RTL } = w;
    const done = new Set(doneKey ? doneKey.split(",") : []);
    const doneIn = (id: string, ids: string[]) => ids.filter((l) => done.has(`${id}/${l}`)).length;
    const total = catalog.courses.reduce((s, c) => s + c.lessons.length, 0);
    const scenes: FilmScene[] = [
      { id: "all", vh: 2.0, chapter: t("كل الكورسات", "All courses"), eyebrow: t("الكورسات", "Courses"), title: t(`${catalog.courses.length} كورس في IMBEGNAL`, `${catalog.courses.length} courses on IMBEGNAL`),
        sub: t(`${total} درس. اضغط على أي كورس، أو انزل تشوفها واحد واحد.`, `${total} lessons. Click any course, or scroll to meet them one by one.`),
        art: (a, p) => { a.stars(); a.cards(catalog.courses.map((c) => {
          const n = doneIn(c.id, c.lessons.map((l) => l.id));
          return { key: "c-" + c.id, href: `/learn/${c.id}/`, bits: c.lessons.length ? n / c.lessons.length : 0,
            html: `<b>${c.icon} ${esc(lx(c.title))}</b><small>${w.lessons(c.lessons.length)} · ${w.level(c.level)}${n ? ` · ${t(`خلصت ${n}`, `${n} done`)}` : ""}</small>` };
        }), p); } },
    ];
    catalog.courses.forEach((c, i) => {
      const n = doneIn(c.id, c.lessons.map((l) => l.id));
      scenes.push({
        id: "c-" + c.id, vh: 1.0, chapter: lx(c.title), eyebrow: `${String(i + 1).padStart(2, "0")} · ${w.level(c.level)} · ${esc(c.duration)}${n ? ` · ${t(`خلصت ${n} من ${c.lessons.length}`, `${n} of ${c.lessons.length} done`)}` : ""}`,
        title: `${c.icon} ${esc(lx(c.title))}`, sub: esc(lx(c.description)),
        actions: [{ label: `${n ? t("كمّل الكورس", "Continue the course") : t("ادخل الكورس", "Enter the course")} ${GO}`, href: `/learn/${c.id}/`, primary: true }],
        art: (a, p) => { a.stars(); lessonStrip(a, p, c.lessons.length, RTL); },
      });
    });
    return scenes;
  }, [catalog, lang, doneKey]);
  const t = (a: string, e: string) => (lang === "ar" ? a : e);
  return <FilmPage scenes={scenes} crumbs={[["IMBEGNAL", "/"], [t("الكورسات", "Courses")]]} after={children} />;
}
