"use client";

import Link from "next/link";
import ReactMarkdown from "react-markdown";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { L10n, Lesson } from "@/data/lessons/types";
import { MODULE_ORDER, type LessonPractice, type ModuleKey } from "@/lib/catalog";
import { useLang } from "@/lib/lang-context";
import { getToken } from "@/lib/auth";
import { markNodeDone } from "@/lib/api";
import { useStudy, visitLesson, completeLesson, awardXp, recordQuiz, XP } from "@/lib/study-store";
import { getLessonProgress, markSectionPassed, markLessonDone, parseLessonProgress, readLessonProgressRaw, subscribeLessonProgress } from "@/lib/lesson-progress";
import { lessonContext, lessonSummary } from "@/lib/lesson-utils";
import { codeLabHref } from "@/shared/links";
import { toast } from "@/components/ui/Toast";
import { track } from "@/lib/track";
import CodeDemo from "@/components/lesson/CodeDemo";
import ExerciseBlock from "@/components/lesson/ExerciseBlock";
import { sectionId } from "@/components/lesson/LessonView";
import QuizBlock from "@/components/lesson/QuizBlock";
import LabExerciseBlock from "@/components/lesson/LabExerciseBlock";
import { OpenInCodeLab } from "@/components/learn/PracticeLink";
import PracticePanel from "@/components/learn/PracticePanel";
import Drawer from "@/components/learn/Drawer";
import NotesPanel from "@/components/learn/NotesPanel";
import AiTutor from "@/components/learn/AiTutor";
import FilmPage, { type FilmScene } from "@/components/film/FilmPage";
import { words } from "@/components/film/art";
import { esc, inline, md } from "@/lib/film/md";

export interface FilmOutlineItem { lessonId: string; title: L10n; minutes: number; module: ModuleKey }

/** The learner's progress through this lesson's graded parts (exercises and quizzes), live. */
function useLessonProgress(trackId: string, lessonId: string) {
  const raw = useSyncExternalStore(subscribeLessonProgress, () => readLessonProgressRaw(trackId, lessonId), () => "");
  return useMemo(() => parseLessonProgress(raw), [raw]);
}

/** An exercise or quiz inside the film; it reads its own "passed" state so the film never rebuilds. */
function Gate({ trackId, lessonId, kind, index, render }: {
  trackId: string; lessonId: string; kind: "ex" | "quiz"; index: number;
  render: (passed: boolean) => React.ReactNode;
}) {
  const p = useLessonProgress(trackId, lessonId);
  return <>{render(p[kind].includes(index))}</>;
}

/** "Mark lesson complete", for lessons without exercises and for learners who only read. */
function FinishLesson({ lessonKey, onFinish }: { lessonKey: string; onFinish: () => void }) {
  const { tx } = useLang();
  const done = !!useStudy().lessons[lessonKey]?.done;
  return done ? (
    <p className="flex items-center gap-2 font-semibold text-emerald-400">✓ {tx.player.done}</p>
  ) : (
    <button type="button" onClick={onFinish} className="inline-flex h-11 items-center rounded-xl bg-brand px-5 font-semibold text-brand-fg hover:bg-brand-strong">✓ {tx.player.markDone}</button>
  );
}

/** One lesson, played section by section: reading, live examples, exercises, labs and quizzes. */
export default function LessonFilm({ trackId, trackIcon, trackTitle, lesson, outline, practice }: {
  trackId: string; trackIcon: string; trackTitle: L10n; lesson: Lesson; outline: FilmOutlineItem[]; practice: LessonPractice;
}) {
  const { lang, tx } = useLang();
  const key = `${trackId}/${lesson.nodeId}`;
  const [tools, setTools] = useState<null | "outline" | "summary" | "notes" | "ai">(null);
  const [question, setQuestion] = useState<string | null>(null);
  const [selection, setSelection] = useState<{ text: string; x: number; y: number } | null>(null);
  const study = useStudy();

  useEffect(() => { visitLesson(key); track("lesson_start", key); }, [key]);

  const txRef = useRef(tx);
  useEffect(() => { txRef.current = tx; }, [tx]);
  // Completing the lesson: XP, a toast, the server's record.
  const finish = useCallback(() => {
    const xp = completeLesson(key);
    if (xp) { toast(`${txRef.current.player.done} · ${txRef.current.player.xpGained.replace("{n}", String(xp))}`); track("lesson_done", key); }
    const token = getToken();
    if (token) markNodeDone(trackId, lesson.nodeId, token).catch(() => {});
  }, [key, trackId, lesson.nodeId]);

  // Passing every exercise and quiz completes the lesson.
  const gates = useMemo(() => {
    const ex: number[] = [], quiz: number[] = [];
    lesson.sections.forEach((s, i) => { if (s.type === "exercise" && s.tests.length > 0) ex.push(i); if (s.type === "quiz") quiz.push(i); });
    return { ex, quiz };
  }, [lesson]);
  const completeFired = useRef(false);
  const handlePass = useCallback((kind: "ex" | "quiz", index: number) => {
    const firstTime = !getLessonProgress(trackId, lesson.nodeId)[kind].includes(index);
    const p = markSectionPassed(trackId, lesson.nodeId, kind, index);
    if (firstTime) {
      const xp = kind === "ex" ? XP.exercise : XP.quiz;
      awardXp(key, xp);
      toast(txRef.current.player.xpGained.replace("{n}", String(xp)));
    }
    const all = gates.ex.every((i) => p.ex.includes(i)) && gates.quiz.every((i) => p.quiz.includes(i));
    if (all && !completeFired.current) {
      completeFired.current = true;
      if (getLessonProgress(trackId, lesson.nodeId).done) return;
      markLessonDone(trackId, lesson.nodeId);
      finish();
    }
  }, [trackId, lesson.nodeId, key, gates, finish]);

  const scenes = useMemo<FilmScene[]>(() => {
    const w = words(lang);
    const { t, lx, GO } = w;
    const idx = outline.findIndex((l) => l.lessonId === lesson.nodeId);
    const prev = idx > 0 ? outline[idx - 1] : null;
    const next = idx >= 0 && idx < outline.length - 1 ? outline[idx + 1] : null;
    const href = (id: string) => `/learn/${trackId}/${id}/`;
    const reading = (a: Parameters<NonNullable<FilmScene["art"]>>[0], p: number) => { a.rain(0.05, 0.4); a.rail(p); };
    const stage = (a: Parameters<NonNullable<FilmScene["art"]>>[0]) => { a.rain(0.04, 0.35); };
    const gateCount = gates.ex.length + gates.quiz.length;
    let exN = 0, labN = 0;

    const list: FilmScene[] = [
      { id: "title", vh: 1.1, layout: "center", chapter: t("الدرس", "Lesson"),
        eyebrow: `${trackIcon} ${esc(lx(trackTitle))} · ${t(`الدرس ${idx + 1} من ${outline.length}`, `Lesson ${idx + 1} of ${outline.length}`)} · ${w.minutes(lesson.estMinutes)}`,
        title: esc(lx(lesson.title)), sub: gateCount ? gateCount === 1 ? t("فيه اختبار أو تمرين واحد. خلّصه وتكمل الدرس.", "One exercise or quiz. Pass it to complete the lesson.") : t(`فيه ${gateCount} تمارين واختبارات. خلّصها وتكمل الدرس.`, `${gateCount} exercises and quizzes. Pass them to complete the lesson.`) : "",
        actions: [{ label: t("الكورس", "The course"), href: `/learn/${trackId}/` }], art: (a, p) => a.rain(0.3 * (1 - p * 0.6)) },
    ];
    lesson.sections.forEach((s, i) => {
      if (s.type === "text") {
        // each "## " part of the text gets its own screen
        lx(s.body).split(/\n(?=## )/).forEach((part, k) => {
          const m = part.match(/^## (.+)\n?/);
          const title = m ? m[1] : "";
          const body = m ? part.slice(m[0].length) : part;
          if (!body.trim() && !title) return;
          list.push({ id: `t${i}-${k}`, anchor: k === 0 ? sectionId(i) : undefined, vh: Math.max(1.1, Math.min(4, body.length / 700)), layout: "read", chapter: title.replace(/[*`]/g, "").slice(0, 26) || t("قراءة", "Reading"), title: inline(title), html: md(body), art: reading });
        });
      } else if (s.type === "code-demo") {
        list.push({ id: `d${i}`, anchor: sectionId(i), vh: 1.6, layout: "stage", chapter: t("مثال", "Example"), eyebrow: t("مثال حي", "Live example"), title: t("شوف الكود وشغّله", "Read the code and run it"), art: stage,
          node: <div><CodeDemo section={s} />{s.runnable !== false && <div className="mt-3 flex justify-end"><OpenInCodeLab href={codeLabHref({ kind: "demo", track: trackId, lesson: lesson.nodeId, section: i })} /></div>}</div> });
      } else if (s.type === "exercise") {
        const n = ++exN;
        list.push({ id: `x${i}`, anchor: sectionId(i), vh: 2.2, layout: "stage", chapter: t(`تمرين ${n}`, `Exercise ${n}`), eyebrow: `${t("تمرين", "Exercise")} ${n} · ${esc(s.lang)}`, title: t("دورك", "Your turn"), art: stage,
          node: <div><Gate trackId={trackId} lessonId={lesson.nodeId} kind="ex" index={i} render={(passed) => <ExerciseBlock section={s} index={n} passed={passed} onPass={() => handlePass("ex", i)} />} />
            <div className="mt-3 flex justify-end"><OpenInCodeLab href={codeLabHref({ kind: "demo", track: trackId, lesson: lesson.nodeId, section: i })} /></div></div> });
      } else if (s.type === "lab") {
        const n = ++labN;
        list.push({ id: `l${i}`, anchor: sectionId(i), vh: 2.2, layout: "stage", chapter: t(`مختبر ${n}`, `Lab ${n}`), eyebrow: `${t("مختبر الكود", "Code Lab")} · ${esc(s.lang)}`, title: t("تمرين مختبر", "Lab exercise"), art: stage,
          node: <LabExerciseBlock section={s} trackId={trackId} lessonId={lesson.nodeId} index={n} /> });
      } else if (s.type === "quiz") {
        list.push({ id: `q${i}`, anchor: sectionId(i), vh: 2.0, layout: "stage", chapter: t("اختبار", "Quiz"), eyebrow: t("اختبر نفسك", "Test yourself"), title: t("اختبار", "Quiz"), art: (a) => { a.stars(); a.rain(0.06, 0.5); },
          node: <Gate trackId={trackId} lessonId={lesson.nodeId} kind="quiz" index={i} render={(passed) => <QuizBlock section={s} passed={passed} onPass={() => handlePass("quiz", i)} onScore={(acc) => recordQuiz(key, acc)} />} /> });
      }
    });
    list.push({ id: "practice", vh: 1.4, layout: "stage", chapter: t("تدرّب أكثر", "More practice"), eyebrow: t("بعد الدرس", "After the lesson"), title: t("تدرّب أكثر", "Practise more"), art: stage, node: <div><PracticePanel practice={practice} /><FinishLesson lessonKey={key} onFinish={finish} /></div> });
    list.push({ id: "done", vh: 1.0, layout: "center", chapter: t("التالي", "Next"), title: next ? t("الدرس الجاي", "Next lesson") : t("خلصت الكورس كله 🎉", "That was the last lesson 🎉"), sub: next ? esc(lx(next.title)) : "",
      actions: [
        ...(next ? [{ label: `${t("الدرس الجاي", "Next lesson")} ${GO}`, href: href(next.lessonId), primary: true }] : [{ label: t("ارجع للكورس", "Back to the course"), href: `/learn/${trackId}/`, primary: true }]),
        ...(prev ? [{ label: t("الدرس السابق", "Previous lesson"), href: href(prev.lessonId) }] : []),
        { label: t("الكورس", "The course"), href: `/learn/${trackId}/` },
      ],
      art: (a, p) => { a.stars(); for (let k = 0; k < 40 * p; k++) a.g.put(Math.floor(a.C / 2 + Math.cos(k * 2.4) * k * 1.6), Math.floor(a.R * 0.5 + Math.sin(k * 2.4) * k * 0.4), "*01"[k % 3], k % 2 ? a.L.green : a.L.hot); } });
    return list;
  }, [lang, lesson, outline, trackId, trackIcon, trackTitle, practice, key, gates, handlePass, finish]);

  // "Ask AI" bubble for selected lesson text
  function onMouseUp(e: React.MouseEvent) {
    const sel = window.getSelection();
    const text = sel?.toString().trim() ?? "";
    if (!sel?.rangeCount || text.length < 3 || text.length > 600 || !(e.target as HTMLElement).closest(".panel")) { setSelection(null); return; }
    const rect = sel.getRangeAt(0).getBoundingClientRect();
    setSelection({ text, x: rect.left + rect.width / 2, y: rect.top });
  }
  function askAboutSelection() {
    if (!selection) return;
    setQuestion(lang === "ar" ? `اشرح لي هذا الجزء من الدرس:\n\n"${selection.text}"` : `Explain this part of the lesson:\n\n"${selection.text}"`);
    setTools("ai");
    setSelection(null);
    window.getSelection()?.removeAllRanges();
  }
  const summary = useMemo(() => lessonSummary(lesson), [lesson]);
  const modules = MODULE_ORDER.map((m) => ({ key: m, items: outline.filter((l) => l.module === m) })).filter((m) => m.items.length);

  const t = (a: string, e: string) => (lang === "ar" ? a : e);
  const lx = (v: L10n) => v[lang] || v.en;
  const toolTitle = { outline: tx.player.outline, summary: tx.player.tabSummary, notes: tx.player.tabNotes, ai: tx.player.tabAi };
  const toolButtons = [["outline", "☰"], ["summary", "📄"], ["notes", "📝"], ["ai", "🤖"]] as const;
  return (
    <>
      <div onMouseUp={onMouseUp}>
        <FilmPage scenes={scenes} crumbs={[["IMBEGNAL", "/"], [t("الكورسات", "Courses"), "/courses/"], [lx(trackTitle), `/learn/${trackId}/`], [lx(lesson.title)]]} />
      </div>
      <div className="film-tools">
        {toolButtons.map(([id, icon]) => (
          <button key={id} type="button" aria-label={toolTitle[id]} onClick={() => setTools(id)}><span aria-hidden="true">{icon}</span> <span className="film-tools-word">{toolTitle[id]}</span></button>
        ))}
      </div>
      {selection && (
        <button type="button" className="film-ask" onMouseDown={(e) => e.preventDefault()} onClick={askAboutSelection} style={{ left: selection.x, top: Math.max(72, selection.y - 44) }}>✨ {tx.player.askAi}</button>
      )}
      <Drawer open={tools !== null} onClose={() => setTools(null)} side="end" title={tools ? toolTitle[tools] : ""}>
        <div className="h-full p-4">
          {tools === "outline" && (
            <nav aria-label={tx.player.outline}>
              {modules.map((m) => (
                <div key={m.key} className="mb-4">
                  <div className="px-2 pb-1.5 text-xs font-bold text-fg-subtle">{tx.modules[m.key]}</div>
                  {m.items.map((l) => {
                    const active = l.lessonId === lesson.nodeId;
                    return (
                      <Link key={l.lessonId} href={`/learn/${trackId}/${l.lessonId}/`} aria-current={active ? "page" : undefined}
                        className={`flex gap-2.5 rounded-lg px-2 py-2 text-sm ${active ? "bg-brand/10 font-semibold text-fg" : "text-fg-muted hover:bg-fg/5 hover:text-fg"}`}>
                        <span aria-hidden="true" className="text-emerald-400">{study.lessons[`${trackId}/${l.lessonId}`]?.done ? "✓" : "○"}</span> {lx(l.title)}
                      </Link>
                    );
                  })}
                </div>
              ))}
            </nav>
          )}
          {tools === "summary" && summary && (
            <div className="text-sm leading-relaxed text-fg-soft [&_code]:font-mono [&_code]:text-emerald-300 [&_li]:mb-1.5 [&_ol]:list-decimal [&_ol]:ps-5 [&_p]:mb-3 [&_pre]:hidden [&_strong]:text-fg [&_ul]:list-disc [&_ul]:ps-5">
              <h3 className="mb-3 font-bold text-fg">{summary.kind === "summary" ? tx.player.summaryTitle : tx.player.objectivesTitle}</h3>
              <ReactMarkdown>{lx(summary.body)}</ReactMarkdown>
            </div>
          )}
          {tools === "notes" && <NotesPanel noteKey={key} lessonTitle={lx(lesson.title)} />}
          {tools === "ai" && <AiTutor track={trackId} lesson={lesson.nodeId} lessonTitle={lesson.title.en} context={lessonContext(lesson, lang)} pendingQuestion={question} onPendingConsumed={() => setQuestion(null)} />}
        </div>
      </Drawer>
    </>
  );
}
