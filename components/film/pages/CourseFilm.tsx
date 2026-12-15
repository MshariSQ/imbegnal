"use client";

import { useMemo, type ReactNode } from "react";
import { useLang } from "@/lib/lang-context";
import { useStudy } from "@/lib/study-store";
import type { Curriculum } from "@/data/curricula";
import type { CoursePathLink } from "@/lib/career-paths";
import type { FilmCourse } from "@/lib/film/data";
import FilmPage, { type FilmScene } from "@/components/film/FilmPage";
import { words, countUp, stats } from "@/components/film/art";
import { esc } from "@/lib/film/md";

type Other = { id: string; icon: string; title: FilmCourse["title"]; after: string[] };

/** One course: what it is, where it fits, its parts and its lessons, then the full course page. */
export default function CourseFilm({ course: c, curriculum, paths, others, children }: {
  course: FilmCourse; curriculum: Curriculum; paths: CoursePathLink[]; others: Other[]; children: ReactNode;
}) {
  const { lang } = useLang();
  const study = useStudy();
  const doneKey = c.lessons.filter((l) => study.lessons[`${c.id}/${l.id}`]?.done).map((l) => l.id).join(",");
  const startedKey = c.lessons.some((l) => study.lessons[`${c.id}/${l.id}`]?.visited);

  const scenes = useMemo<FilmScene[]>(() => {
    const w = words(lang);
    const { t, lx, GO } = w;
    const done = new Set(doneKey ? doneKey.split(",") : []);
    const resume = c.lessons.find((l) => !done.has(l.id)) ?? c.lessons[0];
    const minutes = c.lessons.reduce((s, l) => s + l.minutes, 0);
    const hours = Math.max(1, Math.round(minutes / 60));
    const exercises = c.lessons.reduce((s, l) => s + l.exercises, 0);
    const quizzes = c.lessons.reduce((s, l) => s + l.quizzes, 0);
    const pct = c.lessons.length ? Math.round((done.size / c.lessons.length) * 100) : 0;
    const byId = new Map(others.map((o) => [o.id, o]));
    const prereq = [...new Set([...curriculum.prerequisites.flatMap((p) => ("track" in p ? [p.track] : [])), ...c.after])].map((id) => byId.get(id)).filter((o): o is Other => !!o);
    const next = others.filter((o) => o.after.includes(c.id));
    const node = (o: Other) => ({ key: "ch-" + o.id, href: `/learn/${o.id}/`, html: `${o.icon} ${esc(lx(o.title))}` });
    const textPrereqs = curriculum.prerequisites.flatMap((p) => ("text" in p ? [lx(p.text)] : []));
    const lessonHref = (id: string) => `/learn/${c.id}/${id}/`;

    const list: FilmScene[] = [
      { id: "title", vh: 1.3, chapter: t("الكورس", "Course"), layout: "center", eyebrow: `${w.level(c.level)} · ${esc(c.duration)}`, title: `${c.icon} ${esc(lx(c.title))}`, sub: esc(lx(c.description)),
        html: stats([[c.lessons.length, t("درس", "lessons")], [hours, t("ساعة", "hours")], [exercises, t("تمرين", "exercises")], [quizzes, t("اختبار", "quizzes")], [pct, t("٪ خلصت", "% done")]]),
        actions: resume ? [{ label: `${startedKey ? t("كمّل", "Continue") : t("ابدأ الكورس", "Start the course")} ${GO}`, href: lessonHref(resume.id), primary: true }, { label: t("خريطة الكورس", "Course map"), href: `/roadmaps/${c.id}/` }] : undefined,
        art: (a, p) => a.rain(0.35 * (1 - p * 0.5)), update: (p, h) => countUp(p, h, 0.5) },
      { id: "learn", vh: 1.3, chapter: t("وش بتتعلم", "What you learn"), layout: "quiz", eyebrow: t("في نهاية الكورس", "By the end of the course"), title: t("وش بتتعلم", "What you will learn"),
        html: `<div class="likes">${curriculum.objectives.map((o) => `<div>✓ ${esc(lx(o))}</div>`).join("")}</div>${textPrereqs.length ? `<p class="note">${t("قبل تبدأ", "Before you start")}: ${textPrereqs.map(esc).join(" · ")}</p>` : ""}`,
        art: (a) => { a.stars(); a.rain(0.06, 0.5); },
        update: (p, h) => h.querySelectorAll<HTMLElement>(".likes div").forEach((d, i) => { d.style.opacity = String(Math.max(0, Math.min(1, (p - 0.08 - i * 0.08) * 5))); }) },
      { id: "chain", vh: 1.6, chapter: t("قبله وبعده", "Before & after"), eyebrow: t("وين يجي هذا الكورس؟", "Where does this course fit?"), title: prereq.length ? t("خذ قبله", "Take first") : t("نقطة بداية", "A starting point"),
        sub: prereq.length ? t("يمين: اللي تاخذه قبله. يسار: اللي يفتح لك بعده.", "Left: what to take first. Right: what it opens up.") : t("ما يحتاج شي قبله. يسار: اللي يفتح لك بعده.", "Nothing needed before it. Right: what it opens up."),
        art: (a, p) => { a.stars(); a.chain(prereq.map(node), { key: "ch-this", html: `<b>${c.icon} ${esc(lx(c.title))}</b>` }, next.map(node), p); } },
      { id: "modules", vh: 1.6, chapter: t("الأجزاء", "Parts"), eyebrow: t("الكورس على ثلاث مراحل", "The course in three stages"), title: t("الأساسي، ثم المهم، ثم الاختياري", "Core, then important, then optional"),
        html: `<div class="modules">${c.modules.map((m, i) => `<div class="mod"><span class="k">${[t("أساسي", "Core"), t("مهم", "Important"), t("اختياري", "Optional")][i] ?? ""}</span><b>${esc(lx(m.title))}</b><p>${esc(lx(m.summary))}</p><small>${w.lessons(c.lessons.filter((l) => l.module === m.key).length)}</small></div>`).join("")}</div>`,
        art: (a) => { a.stars(); a.rain(0.06, 0.4); }, update: (p, h) => h.querySelectorAll<HTMLElement>(".mod").forEach((m, i) => { m.style.setProperty("--p", String(Math.max(0, Math.min(1, (p - 0.08 - i * 0.12) * 4)))); }) },
      { id: "lessons", vh: 2.2, chapter: t("الدروس", "Lessons"), eyebrow: `${w.lessons(c.lessons.length)} · ${t(`حوالي ${hours} ساعة`, `about ${hours} hours`)}${done.size ? ` · ${t(`خلصت ${done.size}`, `${done.size} done`)}` : ""}`, title: t("الدروس بالترتيب", "The lessons, in order"), sub: t("اضغط على أي درس وادخل فلمه.", "Click any lesson to enter its film."),
        art: (a, p) => { a.stars(); a.cards(c.lessons.map((l, i) => ({ key: "l-" + l.id, href: lessonHref(l.id), bits: done.has(l.id) ? 1 : 0, color: l.module === "optional" ? a.L.dim : done.has(l.id) ? a.L.cyan : undefined,
          html: `<b>${done.has(l.id) ? "✓ " : ""}${String(i + 1).padStart(2, "0")} · ${esc(lx(l.title))}</b><small>${w.minutes(l.minutes)} · ${w.exercises(l.exercises)}${l.quizzes ? " · " + t("اختبار", "quiz") : ""}</small>` })), p, { cols: (C) => (C >= 140 ? 3 : C >= 100 ? 2 : 1), h: 5 }); } },
    ];
    if (paths.length) list.push({ id: "paths", vh: 1.5, chapter: t("المسارات", "Career paths"), eyebrow: t("هذا الكورس جزء من", "This course is part of"), title: w.paths(paths.length),
      art: (a, p) => { a.stars(); a.metro(paths.map((pa) => ({ key: "p-" + pa.id, href: `/roadmaps/${pa.id}/`, stations: pa.total, html: `${pa.icon} ${esc(lx(pa.title))} <small>· ${t(`الكورس ${pa.position} من ${pa.total}`, `course ${pa.position} of ${pa.total}`)}</small>` })), p, { start: "[" + c.id.slice(0, 10) + "]" }); } });
    if (resume) list.push({ id: "go", vh: 1.0, chapter: t("ابدأ", "Begin"), layout: "center", title: startedKey ? t("كمّل من وين وقفت", "Pick up where you left off") : t("ابدأ أول درس", "Start the first lesson"), sub: esc(lx(resume.title)),
      actions: [{ label: `${startedKey ? t("كمّل", "Continue") : t("ابدأ", "Start")} ${GO}`, href: lessonHref(resume.id), primary: true }, { label: t("تفاصيل الكورس والشهادة ↓", "Course details and certificate ↓"), href: "#after" }, { label: t("كل الكورسات", "All courses"), href: "/courses/" }], art: (a) => { a.stars(); a.rain(0.15, 0.5); } });
    return list;
  }, [c, curriculum, paths, others, lang, doneKey, startedKey]);

  const lx = (v: FilmCourse["title"]) => v[lang] || v.en;
  return <FilmPage scenes={scenes} crumbs={[["IMBEGNAL", "/"], [lang === "ar" ? "الكورسات" : "Courses", "/courses/"], [lx(c.title)]]} after={children} />;
}
