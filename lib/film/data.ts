/**
 * The catalogue as the film pages draw it: courses with their lessons, career paths, challenges,
 * certifications and Code Lab languages. Built at build time from the site's own data (lib/catalog,
 * data/*), so the films always show what the site has; pages pass it to their client film as props.
 */
import "server-only";
import { courses } from "@/lib/catalog";
import { getCourseOutline } from "@/lib/catalog-server";
import { careerPaths, plannedCourses } from "@/data/career-paths";
import { curricula } from "@/data/curricula";
import { challenges } from "@/data/challenges";
import { certifications } from "@/data/certifications";
import { LANGUAGES } from "@/shared/languages";
import { curriculumAr } from "@/lib/i18n-curriculum";
import type { L10n } from "@/data/lessons/types";

export interface FilmLessonInfo { id: string; title: L10n; minutes: number; module: string; exercises: number; quizzes: number }
export interface FilmCourse {
  id: string; icon: string; level: string; duration: string;
  title: L10n; description: L10n; after: string[];
  lessons: FilmLessonInfo[];
  modules: { key: string; title: L10n; summary: L10n }[];
}
export interface FilmPath { id: string; icon: string; title: L10n; description: L10n; skills: L10n[]; jobs: L10n[]; ifYouLike: L10n[]; courses: { id: string; level: string; why: L10n }[] }
export interface FilmPlanned { id: string; icon: string; title: L10n }
export interface FilmChallenge { id: string; track: string; title: L10n; difficulty: number; lessons: string[] }
export interface FilmCert { id: string; name: string; provider: string; field: string }
export interface FilmCatalog {
  courses: FilmCourse[];
  planned: FilmPlanned[];
  paths: FilmPath[];
  challenges: FilmChallenge[];
  certifications: FilmCert[];
  languages: string[];
}

type TrackKey = keyof typeof curriculumAr.curriculum.tracks;

export async function filmCourse(id: string): Promise<FilmCourse | null> {
  const c = courses.find((x) => x.id === id);
  if (!c) return null;
  const r = c.roadmap;
  const ar = curriculumAr.curriculum.tracks[id as TrackKey];
  const outline = await getCourseOutline(id);
  const cur = curricula[id];
  return {
    id, icon: r.icon, level: r.level, duration: r.duration,
    title: { en: r.title, ar: ar?.title ?? r.title },
    description: { en: r.description, ar: ar?.description ?? r.description },
    after: cur?.recommendedAfter ?? [],
    lessons: outline.map((l) => ({ id: l.lessonId, title: l.title, minutes: l.minutes, module: l.module, exercises: l.exercises + l.practice.labs.length, quizzes: l.quizzes })),
    modules: cur ? Object.entries(cur.modules).map(([key, m]) => ({ key, title: m.title, summary: m.summary })) : [],
  };
}

export async function filmCatalog(): Promise<FilmCatalog> {
  const list = (await Promise.all(courses.map((c) => filmCourse(c.id)))).filter((c): c is FilmCourse => c !== null);
  return {
    courses: list,
    planned: plannedCourses.map((p) => ({ id: p.id, icon: p.icon, title: p.title })),
    paths: careerPaths.map((p) => ({
      id: p.id, icon: p.icon, title: p.title, description: p.description, skills: p.skills, jobs: p.jobs, ifYouLike: p.ifYouLike,
      courses: p.courses.map((s) => ({ id: s.course, level: s.level, why: s.why })),
    })),
    challenges: challenges.map((c) => ({ id: c.id, track: c.track, title: c.title, difficulty: c.difficulty, lessons: c.lessons ?? [] })),
    certifications: certifications.map((c) => ({ id: c.id, name: c.name, provider: c.provider, field: c.field })),
    languages: LANGUAGES.map((l) => l.label),
  };
}
