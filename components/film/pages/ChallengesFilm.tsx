"use client";

import { useMemo, type ReactNode } from "react";
import { useLang } from "@/lib/lang-context";
import FilmPage, { type FilmScene } from "@/components/film/FilmPage";
import { words, challengeRows } from "@/components/film/art";
import { esc } from "@/lib/film/md";
import type { FilmCatalog } from "@/lib/film/data";

/** The challenges: a lock that opens, the challenges of each course, then the full filterable list. */
export default function ChallengesFilm({ catalog, children }: { catalog: Pick<FilmCatalog, "courses" | "challenges">; children: ReactNode }) {
  const { lang } = useLang();
  const t = (a: string, e: string) => (lang === "ar" ? a : e);
  const scenes = useMemo<FilmScene[]>(() => {
    const w = words(lang);
    const { t, lx, RTL } = w;
    const list: FilmScene[] = [
      { id: "lock", vh: 1.5, layout: "center", chapter: t("القفل", "The lock"), eyebrow: t("التحديات", "Challenges"), title: w.challenges(catalog.challenges.length), sub: t("كل تحدي قفل. افتحه باللي تعلمته.", "Every challenge is a lock. Open it with what you learned."),
        actions: [{ label: t("القائمة الكاملة ↓", "The full list ↓"), href: "#after", primary: true }, { label: t("لوحة الصدارة", "Leaderboard"), href: "/challenges/leaderboard/" }],
        art: (a, p) => { a.hexdump(p); a.lock(p, Math.floor(a.C * 0.5) - 7, Math.floor(a.R * 0.72)); } },
    ];
    for (const c of catalog.courses) {
      const own = catalog.challenges.filter((x) => x.track === c.id);
      if (!own.length) continue;
      list.push({ id: "t-" + c.id, vh: Math.max(1, own.length * 0.28), chapter: lx(c.title), eyebrow: `${c.icon} ${esc(lx(c.title))}`, title: w.challenges(own.length), sub: t("اضغط على أي تحدي وادخله.", "Click any challenge to enter it."),
        art: (a, p) => { a.hexdump(p * 0.5); challengeRows(a, p, own, 10, RTL, lx); } });
    }
    return list;
  }, [catalog, lang]);
  return <FilmPage scenes={scenes} crumbs={[["IMBEGNAL", "/"], [t("التحديات", "Challenges")]]} after={children} />;
}
