"use client";

import { useMemo } from "react";
import { useLang } from "@/lib/lang-context";
import { useAuthUser } from "@/lib/auth";
import FilmPage, { type FilmScene } from "@/components/film/FilmPage";
import { words, labArt, pathItems, stats, countUp } from "@/components/film/art";
import { esc } from "@/lib/film/md";
import type { FilmCatalog } from "@/lib/film/data";

/** The home page: one film that runs through every part of the site. */
export default function HomeFilm({ catalog }: { catalog: FilmCatalog }) {
  const { lang } = useLang();
  const user = useAuthUser();
  const signedIn = !!user;
  const scenes = useMemo<FilmScene[]>(() => {
    const w = words(lang);
    const { t, lx, GO } = w;
    const D = catalog;
    const totalLessons = D.courses.reduce((s, c) => s + c.lessons.length, 0);
    const courseCards = D.courses.map((c) => ({ key: "c-" + c.id, href: `/learn/${c.id}/`, bits: c.lessons.length / 10, html: `<b>${c.icon} ${esc(lx(c.title))}</b><small>${w.lessons(c.lessons.length)} · ${w.level(c.level)}</small>` }));
    return [
      { id: "intro", vh: 1.4, chapter: t("البداية", "Start"), layout: "center", big: true, title: "IMBEGNAL", sub: t("تعلّم التقنية بالتطبيق. مجاناً، وبالعربي والإنجليزي.", "Learn tech by doing. Free, in Arabic and English."),
        html: stats([[D.courses.length, t("كورس", "courses")], [totalLessons, t("درس", "lessons")], [D.challenges.length, t("تحدي", "challenges")], [D.paths.length, t("مسار", "paths")]]),
        actions: signedIn ? [{ label: `${t("كمّل من وين وقفت", "Continue where you left off")} ${GO}`, href: "/dashboard/", primary: true }] : undefined,
        art: (a, p) => a.rain(0.5 * (1 - p * 0.6)), update: (p, h) => countUp(p, h) },
      { id: "courses", vh: 2.2, chapter: t("الكورسات", "Courses"), eyebrow: `01 · ${t("الكورسات", "Courses")}`, title: t(`${D.courses.length} كورس، من الأساسيات للاحتراف`, `${D.courses.length} courses, from the basics to pro`), sub: t("اضغط على أي كورس وادخل فلمه.", "Click any course to enter its film."),
        actions: [{ label: `${t("كل الكورسات", "All courses")} ${GO}`, href: "/courses/" }], art: (a, p) => { a.stars(); a.cards(courseCards, p); } },
      { id: "lab", vh: 2.0, chapter: t("مختبر الكود", "Code Lab"), eyebrow: `02 · ${t("مختبر الكود", "Code Lab")}`, title: t("اكتب الكود وشغّله في المتصفح", "Write code and run it in the browser"), sub: t("واختبارات تصحح شغلك على طول.", "With tests that check your work right away."),
        actions: [{ label: `${t("ادخل المختبر", "Open the lab")} ${GO}`, href: "/code-lab/" }], art: (a, p) => { a.stars(); labArt(a, p, D.languages); } },
      { id: "challenges", vh: 2.0, chapter: t("التحديات", "Challenges"), eyebrow: `03 · ${t("التحديات", "Challenges")}`, title: t("اكسر القفل", "Break the lock"), sub: t(`${D.challenges.length} تحدي CTF في الأمن والأنظمة والخوارزميات والويب.`, `${D.challenges.length} CTF challenges in security, systems, algorithms and the web.`),
        actions: [{ label: `${t("شوف التحديات", "See the challenges")} ${GO}`, href: "/challenges/" }], art: (a, p) => { a.hexdump(p); a.lock(p, Math.floor(a.C * 0.5) - 7, Math.floor(a.R * 0.45)); } },
      { id: "paths", vh: 2.0, chapter: t("المسارات", "Career paths"), eyebrow: `04 · ${t("المسارات المهنية", "Career paths")}`, title: t("من الصفر إلى الوظيفة", "From zero to the job"), sub: t("اضغط على أي مسار وادخل فلمه.", "Click any path to enter its film."),
        actions: [{ label: `${t("كل المسارات", "All career paths")} ${GO}`, href: "/roadmaps/" }], art: (a, p) => { a.stars(); a.metro(pathItems(D.paths, lx, w.courses), p); } },
      { id: "certs", vh: 1.8, chapter: t("الشهادات", "Certifications"), eyebrow: `05 · ${t("الشهادات", "Certifications")}`, title: t("الشهادات المعتمدة", "Industry certifications"), sub: t(`دليل لـ${D.certifications.length} شهادة: السعر والصعوبة والرابط الرسمي.`, `A guide to ${D.certifications.length} certifications: price, difficulty and the official link.`),
        actions: [{ label: `${t("دليل الشهادات", "Certification guide")} ${GO}`, href: "/certifications/" }], art: (a, p) => { a.stars(); a.seals(D.certifications.map((c) => ({ key: "cert-" + c.id, name: c.name, sub: c.provider, href: "/certifications/" })), p); } },
      { id: "end", vh: 1.2, chapter: t("ابدأ", "Begin"), layout: "center", title: t("أول درس على بُعد ضغطة", "Your first lesson is one click away"), sub: t("ابدأ مجاناً، بدون اشتراك وبدون إعلانات.", "Start free. No subscription, no ads."),
        actions: [{ label: `${t("ابدأ التعلم", "Start learning")} ${GO}`, href: signedIn ? "/dashboard/" : "/courses/", primary: true }, { label: t("مختبر الكود", "Code Lab"), href: "/code-lab/" }, { label: t("التحديات", "Challenges"), href: "/challenges/" }, { label: t("المسارات", "Career paths"), href: "/roadmaps/" }, { label: t("الموارد", "Resources"), href: "/resources/" }, { label: t("من نحن", "About"), href: "/about/" }],
        art: (a) => { a.stars(); a.rain(0.18, 0.5); } },
    ];
  }, [catalog, lang, signedIn]);
  return <FilmPage scenes={scenes} crumbs={[["IMBEGNAL", "/"]]} />;
}
