'use strict';
// The pages of the site, each one a film (see film.js). Every link goes to another film page.
// All words come through t('عربي', 'English') or lx({en, ar}) so the language switch covers them.
(async () => {
  const { D, esc, lx, t, RTL, course, planned, lessonsN, level, md, pathsWith, nextOf } = window.Site;
  const q = new URLSearchParams(location.search);
  const page = document.body.dataset.page;
  const HOME = ['IMBEGNAL', 'index.html'];
  const GO = RTL ? '←' : '→';
  const totalLessons = D.courses.reduce((s, c) => s + c.lessons.filter((l) => l.has).length, 0);
  const courseUrl = (id) => `course.html?id=${id}`;
  const lessonUrl = (c, l) => `lesson.html?c=${c}&l=${l}`;
  const diffDots = (d) => '●'.repeat(Math.min(d, 3)) + '○'.repeat(Math.max(0, 3 - d));
  const challengesOf = (id) => D.challenges.filter((c) => c.track === id);
  // counted words, with Arabic's singular / dual / plural forms
  const nAr = (n, one, two, few, many) => (n === 1 ? one : n === 2 ? two : n <= 10 ? `${n} ${few}` : `${n} ${many}`);
  const W = {
    challenges: (n) => t(nAr(n, 'تحدٍّ واحد', 'تحدّيان', 'تحديات', 'تحدياً'), n === 1 ? '1 challenge' : `${n} challenges`),
    courses: (n) => t(nAr(n, 'كورس واحد', 'كورسان', 'كورسات', 'كورساً'), n === 1 ? '1 course' : `${n} courses`),
    paths: (n) => t(nAr(n, 'مسار واحد', 'مساران', 'مسارات', 'مساراً'), n === 1 ? '1 career path' : `${n} career paths`),
    certs: (n) => t(nAr(n, 'شهادة واحدة', 'شهادتان', 'شهادات', 'شهادة'), n === 1 ? '1 certification' : `${n} certifications`),
    exercises: (n) => t(`${n} تمرين`, n === 1 ? '1 exercise' : `${n} exercises`),
    minutes: (n) => t(`${n} دقيقة`, `${n} min`),
  };
  const notFound = () => ({ crumbs: [HOME], scenes: [{ id: 'nf', layout: 'center', title: t('ما لقينا هذي الصفحة', 'This page was not found'), actions: [{ label: t('الرئيسية', 'Home'), href: 'index.html', primary: true }], art: (a) => a.rain(0.2) }] });
  const courseCard = (c) => ({ key: 'c-' + c.id, href: courseUrl(c.id), bits: c.lessons.length / 10, html: `<b>${c.icon} ${esc(lx(c.title))}</b><small>${lessonsN(c.lessons.filter((l) => l.has).length)} · ${level(c.level)}</small>` });
  const stats = (rows) => `<div class="stats">${rows.map(([n, l]) => `<div><b data-n="${n}">0</b><span>${l}</span></div>`).join('')}</div>`;

  const build = {
    // ---------------------------------------------------------------- home: one journey through every section
    home() {
      return {
        crumbs: [HOME],
        scenes: [
          { id: 'intro', vh: 1.4, chapter: t('البداية', 'Start'), layout: 'center', big: true, title: 'IMBEGNAL', sub: t('تعلّم التقنية بالتطبيق. مجاناً، وبالعربي والإنجليزي.', 'Learn tech by doing. Free, in Arabic and English.'),
            html: stats([[D.courses.length, t('كورس', 'courses')], [totalLessons, t('درس', 'lessons')], [D.challenges.length, t('تحدي', 'challenges')], [D.paths.length, t('مسار', 'paths')]]),
            art: (a, p) => a.rain(0.5 * (1 - p * 0.6)),
            update: (p, h) => h.querySelectorAll('[data-n]').forEach((b) => { b.textContent = String(Math.round(Number(b.dataset.n) * Math.min(1, 0.4 + p * 2))); }) },
          { id: 'courses', vh: 2.2, chapter: t('الكورسات', 'Courses'), eyebrow: `01 · ${t('الكورسات', 'Courses')}`, title: t(`${D.courses.length} كورس، من الأساسيات للاحتراف`, `${D.courses.length} courses, from the basics to pro`), sub: t('اضغط على أي كورس وادخل فلمه.', 'Click any course to enter its film.'),
            actions: [{ label: `${t('كل الكورسات', 'All courses')} ${GO}`, href: 'courses.html' }], art: (a, p) => { a.stars(); a.cards(D.courses.map(courseCard), p); } },
          { id: 'lab', vh: 2.0, chapter: t('مختبر الكود', 'Code Lab'), eyebrow: `02 · ${t('مختبر الكود', 'Code Lab')}`, title: t('اكتب الكود وشغّله في المتصفح', 'Write code and run it in the browser'), sub: t(`${D.languages.length} لغة برمجة، واختبارات تصحح شغلك على طول.`, `${D.languages.length} programming languages, and tests that check your work right away.`),
            actions: [{ label: `${t('ادخل المختبر', 'Open the lab')} ${GO}`, href: 'lab.html' }], art: (a, p) => { a.stars(); labArt(a, p); } },
          { id: 'challenges', vh: 2.0, chapter: t('التحديات', 'Challenges'), eyebrow: `03 · ${t('التحديات', 'Challenges')}`, title: t('اكسر القفل', 'Break the lock'), sub: t(`${D.challenges.length} تحدي CTF في الأمن والأنظمة والخوارزميات والويب.`, `${D.challenges.length} CTF challenges in security, systems, algorithms and the web.`),
            actions: [{ label: `${t('شوف التحديات', 'See the challenges')} ${GO}`, href: 'challenges.html' }], art: (a, p) => { a.hexdump(p); a.lock(p, Math.floor(a.C * 0.5) - 7, Math.floor(a.R * 0.45)); } },
          { id: 'paths', vh: 2.0, chapter: t('المسارات', 'Career paths'), eyebrow: `04 · ${t('المسارات المهنية', 'Career paths')}`, title: t('من الصفر إلى الوظيفة', 'From zero to the job'), sub: t('اضغط على أي مسار وادخل فلمه.', 'Click any path to enter its film.'),
            actions: [{ label: `${t('كل المسارات', 'All career paths')} ${GO}`, href: 'paths.html' }], art: (a, p) => { a.stars(); a.metro(pathItems(), p); } },
          { id: 'certs', vh: 1.8, chapter: t('الشهادات', 'Certifications'), eyebrow: `05 · ${t('الشهادات', 'Certifications')}`, title: t('الشهادات المعتمدة', 'Industry certifications'), sub: t(`دليل لـ${D.certifications.length} شهادة. اضغط على أي ختم.`, `A guide to ${D.certifications.length} certifications. Click any seal.`),
            actions: [{ label: `${t('دليل الشهادات', 'Certification guide')} ${GO}`, href: 'certs.html' }], art: (a, p) => { a.stars(); a.seals(certItems(), p); } },
          { id: 'end', vh: 1.2, chapter: t('ابدأ', 'Begin'), layout: 'center', title: t('أول درس على بُعد ضغطة', 'Your first lesson is one click away'), sub: t('ابدأ مجاناً، بدون اشتراك وبدون إعلانات.', 'Start free. No subscription, no ads.'),
            actions: [{ label: `${t('ابدأ التعلم', 'Start learning')} ${GO}`, href: 'courses.html', primary: true }, { label: t('مختبر الكود', 'Code Lab'), href: 'lab.html' }, { label: t('التحديات', 'Challenges'), href: 'challenges.html' }, { label: t('المسارات', 'Career paths'), href: 'paths.html' }],
            art: (a) => { a.stars(); a.rain(0.18, 0.5); } },
        ],
      };
    },

    // ---------------------------------------------------------------- all courses
    courses() {
      const scenes = [
        { id: 'all', vh: 2.0, chapter: t('كل الكورسات', 'All courses'), eyebrow: t('الكورسات', 'Courses'), title: t(`${D.courses.length} كورس في IMBEGNAL`, `${D.courses.length} courses on IMBEGNAL`), sub: t(`${totalLessons} درس. اضغط على أي كورس، أو انزل تشوفها واحد واحد.`, `${totalLessons} lessons. Click any course, or scroll to meet them one by one.`), art: (a, p) => { a.stars(); a.cards(D.courses.map(courseCard), p); } },
      ];
      D.courses.forEach((c, i) => {
        const ls = c.lessons.filter((l) => l.has);
        scenes.push({
          id: 'c-' + c.id, vh: 1.0, chapter: lx(c.title), eyebrow: `${String(i + 1).padStart(2, '0')} · ${level(c.level)} · ${esc(c.duration)}`,
          title: `${c.icon} ${esc(lx(c.title))}`, sub: esc(lx(c.description)),
          actions: [{ label: `${t('ادخل الكورس', 'Enter the course')} ${GO}`, href: courseUrl(c.id), primary: true }],
          art: (a, p) => { a.stars(); lessonStrip(a, p, c, ls); },
        });
      });
      return { crumbs: [HOME, [t('الكورسات', 'Courses')]], scenes };
    },

    // ---------------------------------------------------------------- one course
    course() {
      const c = course(q.get('id'));
      if (!c) return notFound();
      const ls = c.lessons.filter((l) => l.has);
      const minutes = ls.reduce((s, l) => s + l.minutes, 0);
      const hours = Math.round(minutes / 60);
      const ex = ls.reduce((s, l) => s + l.counts.exercise + l.counts.lab, 0);
      const quizzes = ls.reduce((s, l) => s + l.counts.quiz, 0);
      const chs = challengesOf(c.id);
      const ps = pathsWith(c.id);
      const before = c.after.map(course).filter(Boolean);
      const after = nextOf(c.id);
      const node = (x) => ({ key: 'ch-' + x.id, href: courseUrl(x.id), html: `${x.icon} ${esc(lx(x.title))}` });
      const scenes = [
        { id: 'title', vh: 1.3, chapter: t('الكورس', 'Course'), layout: 'center', eyebrow: `${level(c.level)} · ${esc(c.duration)}`, title: `${c.icon} ${esc(lx(c.title))}`, sub: esc(lx(c.description)),
          html: stats([[ls.length, t('درس', 'lessons')], [hours, t('ساعة', 'hours')], [ex, t('تمرين', 'exercises')], [quizzes, t('اختبار', 'quizzes')], [chs.length, t('تحدي', 'challenges')]]),
          art: (a, p) => a.rain(0.35 * (1 - p * 0.5)), update: (p, h) => h.querySelectorAll('[data-n]').forEach((b) => { b.textContent = String(Math.round(Number(b.dataset.n) * Math.min(1, 0.5 + p * 2))); }) },
        { id: 'chain', vh: 1.6, chapter: t('قبله وبعده', 'Before & after'), eyebrow: t('وين يجي هذا الكورس؟', 'Where does this course fit?'), title: before.length ? t('خذ قبله', 'Take first') : t('نقطة بداية', 'A starting point'),
          sub: before.length ? t('يمين: اللي تاخذه قبله. يسار: اللي يفتح لك بعده.', 'Left: what to take first. Right: what it opens up.') : t('ما يحتاج شي قبله. يسار: اللي يفتح لك بعده.', 'Nothing needed before it. Right: what it opens up.'),
          art: (a, p) => { a.stars(); a.chain(before.map(node), { key: 'ch-this', html: `<b>${c.icon} ${esc(lx(c.title))}</b>` }, after.map(node), p); } },
        { id: 'modules', vh: 1.6, chapter: t('الأجزاء', 'Parts'), eyebrow: t('الكورس على ثلاث مراحل', 'The course in three stages'), title: t('الأساسي، ثم المهم، ثم الاختياري', 'Core, then important, then optional'),
          html: `<div class="modules">${c.modules.map((m, i) => `<div class="mod" style="--i:${i}"><span class="k">${[t('أساسي', 'Core'), t('مهم', 'Important'), t('اختياري', 'Optional')][i] || ''}</span><b>${esc(lx(m.title))}</b><p>${esc(lx(m.summary))}</p><small>${lessonsN(c.lessons.filter((l) => l.has && l.status === m.key).length)}</small></div>`).join('')}</div>`,
          art: (a) => { a.stars(); a.rain(0.06, 0.4); }, update: (p, h) => h.querySelectorAll('.mod').forEach((m, i) => { m.style.setProperty('--p', String(Math.max(0, Math.min(1, (p - 0.08 - i * 0.12) * 4)))); }) },
        { id: 'lessons', vh: 2.2, chapter: t('الدروس', 'Lessons'), eyebrow: `${lessonsN(ls.length)} · ${t(`حوالي ${hours} ساعة`, `about ${hours} hours`)}`, title: t('الدروس بالترتيب', 'The lessons, in order'), sub: t('اضغط على أي درس وادخل فلمه.', 'Click any lesson to enter its film.'),
          art: (a, p) => { a.stars(); a.cards(ls.map((l, i) => ({ key: 'l-' + l.id, href: lessonUrl(c.id, l.id), bits: Math.min(1, l.minutes / 90), color: l.status === 'optional' ? a.L.dim : undefined, html: `<b>${String(i + 1).padStart(2, '0')} · ${esc(lx(l.title))}</b><small>${W.minutes(l.minutes)} · ${W.exercises(l.counts.exercise + l.counts.lab)}${l.counts.quiz ? ' · ' + t('اختبار', 'quiz') : ''}</small>` })), p, { cols: (C) => (C >= 140 ? 3 : C >= 100 ? 2 : 1), h: 5 }); } },
      ];
      if (chs.length) scenes.push({ id: 'chs', vh: 1.6, chapter: t('التحديات', 'Challenges'), eyebrow: t('بعد ما تخلص الدروس', 'Once the lessons are done'), title: t(`${W.challenges(chs.length)} على هذا الكورس`, `${W.challenges(chs.length)} on this course`), sub: t('كل تحدي يقفل لين تتعلم الدروس اللي يحتاجها.', 'Each challenge stays locked until you learn the lessons it needs.'),
        art: (a, p) => { a.hexdump(p); a.lock(p, Math.floor(a.C * (RTL ? 0.78 : 0.22)) - 7, Math.floor(a.R * 0.42)); challengeRows(a, p, chs, 6); } });
      if (ps.length) scenes.push({ id: 'paths', vh: 1.5, chapter: t('المسارات', 'Career paths'), eyebrow: t('هذا الكورس جزء من', 'This course is part of'), title: W.paths(ps.length), art: (a, p) => { a.stars(); a.metro(pathItems(ps), p, { start: '[' + c.id.slice(0, 10) + ']' }); } });
      scenes.push({ id: 'go', vh: 1.0, chapter: t('ابدأ', 'Begin'), layout: 'center', title: t('ابدأ أول درس', 'Start the first lesson'), sub: esc(lx(ls[0]?.title)),
        actions: [{ label: `${t('ابدأ الدرس الأول', 'Start lesson 1')} ${GO}`, href: lessonUrl(c.id, ls[0]?.id), primary: true }, { label: t('كل الكورسات', 'All courses'), href: 'courses.html' }], art: (a) => { a.stars(); a.rain(0.15, 0.5); } });
      return { crumbs: [HOME, [t('الكورسات', 'Courses'), 'courses.html'], [esc(lx(c.title))]], scenes };
    },

    // ---------------------------------------------------------------- one lesson, played section by section
    async lesson() {
      const c = course(q.get('c'));
      const info = c?.lessons.find((l) => l.id === q.get('l'));
      if (!c || !info) return notFound();
      const L = await fetch(`content/${c.id}/${info.id}.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null);
      if (!L) return notFound();
      const ls = c.lessons.filter((l) => l.has);
      const idx = ls.findIndex((l) => l.id === info.id);
      const nextL = ls[idx + 1];
      const scenes = [
        { id: 'title', vh: 1.1, layout: 'center', chapter: t('الدرس', 'Lesson'), eyebrow: `${c.icon} ${esc(lx(c.title))} · ${t(`الدرس ${idx + 1} من ${ls.length}`, `Lesson ${idx + 1} of ${ls.length}`)} · ${W.minutes(L.minutes)}`, title: esc(lx(L.title)), art: (a, p) => a.rain(0.3 * (1 - p * 0.6)) },
      ];
      let n = 0;
      for (const s of L.sections) {
        n++;
        if (s.type === 'text') {
          // one scene per "## " part of the text, so each idea gets its own screen
          const parts = lx(s.body).split(/\n(?=## )/);
          parts.forEach((part, k) => {
            const m = part.match(/^## (.+)\n?/);
            const title = m ? m[1] : '';
            const body = m ? part.slice(m[0].length) : part;
            if (!body.trim() && !title) return;
            scenes.push({ id: `t${n}-${k}`, vh: Math.max(1.1, Math.min(4, body.length / 700)), layout: 'read', chapter: title.replace(/[*`]/g, '').slice(0, 26) || t('قراءة', 'Reading'), title: window.Site.inline(title), html: md(body),
              art: (a, p) => { a.rain(0.05, 0.4); a.rail(p); } });
          });
        } else if (s.type === 'demo') {
          const lines = s.code.split('\n');
          scenes.push({ id: `d${n}`, vh: Math.max(1.4, Math.min(3, lines.length / 12)), layout: 'read', chapter: t('مثال', 'Example'), eyebrow: t('مثال حي', 'Live example'), title: t('شوف الكود', 'Look at the code'),
            html: `<pre class="code typed" dir="ltr" data-code="${esc(s.code)}"></pre>${md(lx(s.explanation))}`, art: (a, p) => { a.rain(0.05, 0.4); a.rail(p); }, update: typeCode });
        } else if (s.type === 'exercise' || s.type === 'lab') {
          const tests = s.tests.map((x) => esc(lx(x.name || x)));
          scenes.push({ id: `x${n}`, vh: 2.0, layout: 'read', chapter: s.type === 'lab' ? t('مختبر', 'Lab') : t('تمرين', 'Exercise'), eyebrow: `${s.type === 'lab' ? t('مختبر الكود', 'Code Lab') : t('تمرين', 'Exercise')} · ${esc(s.lang)}`, title: t('دورك', 'Your turn'),
            html: `${md(lx(s.prompt))}<pre class="code typed" dir="ltr" data-code="${esc(s.starterCode)}"></pre><ul class="tests">${tests.map((x) => `<li><span class="mk" dir="ltr">[ ]</span> ${x}</li>`).join('')}</ul><button class="enter reveal" type="button">${t('اكشف الحل', 'Show the solution')}</button><pre class="code solution" dir="ltr" hidden>${esc(s.solution)}</pre>`,
            art: (a, p) => { a.rain(0.05, 0.4); a.rail(p); }, update: typeCode,
            mount: (h) => h.querySelector('.reveal').addEventListener('click', (e) => { h.querySelector('.solution').hidden = false; h.querySelectorAll('.tests .mk').forEach((m) => { m.textContent = '[x]'; m.parentElement.classList.add('ok'); }); e.target.remove(); }) });
        } else if (s.type === 'quiz') {
          s.questions.forEach((qq, k) => {
            scenes.push({ id: `q${n}-${k}`, vh: 1.2, layout: 'quiz', chapter: t(`سؤال ${k + 1}`, `Question ${k + 1}`), eyebrow: t(`اختبار · سؤال ${k + 1} من ${s.questions.length}`, `Quiz · question ${k + 1} of ${s.questions.length}`), title: esc(lx(qq.q)),
              html: `<div class="choices">${qq.choices.map((ch, j) => `<button type="button" data-j="${j}">${esc(lx(ch))}</button>`).join('')}</div><p class="explain" hidden>${esc(lx(qq.explain))}</p>`,
              art: (a) => { a.stars(); a.rain(0.08, 0.5); },
              mount: (h) => h.querySelectorAll('.choices button').forEach((b) => b.addEventListener('click', () => {
                h.querySelectorAll('.choices button').forEach((x) => { x.disabled = true; x.classList.toggle('right', Number(x.dataset.j) === qq.answer); });
                if (Number(b.dataset.j) !== qq.answer) b.classList.add('wrong');
                h.querySelector('.explain').hidden = false;
              })) });
          });
        }
      }
      scenes.push({ id: 'done', vh: 1.0, layout: 'center', chapter: t('خلصت', 'Done'), title: t('خلصت الدرس 🎉', 'Lesson complete 🎉'), sub: nextL ? `${t('الجاي', 'Next')}: ${esc(lx(nextL.title))}` : t('هذا آخر درس في الكورس.', 'That was the last lesson of the course.'),
        actions: [nextL ? { label: `${t('الدرس الجاي', 'Next lesson')} ${GO}`, href: lessonUrl(c.id, nextL.id), primary: true } : { label: t('التحديات', 'Challenges'), href: 'challenges.html', primary: true }, { label: t('ارجع للكورس', 'Back to the course'), href: courseUrl(c.id) }],
        art: (a, p) => { a.stars(); for (let k = 0; k < 40 * p; k++) a.g.put(Math.floor(a.C / 2 + Math.cos(k * 2.4) * k * 1.6), Math.floor(a.R * 0.5 + Math.sin(k * 2.4) * k * 0.4), '*01'[k % 3], k % 2 ? a.L.green : a.L.hot); } });
      return { crumbs: [HOME, [t('الكورسات', 'Courses'), 'courses.html'], [esc(lx(c.title)), courseUrl(c.id)], [esc(lx(L.title)).slice(0, 40)]], scenes };
    },

    // ---------------------------------------------------------------- code lab
    lab() {
      const labs = [];
      for (const c of D.courses) for (const l of c.lessons) if (l.has && l.counts.lab) labs.push({ c, l });
      return {
        crumbs: [HOME, [t('مختبر الكود', 'Code Lab')]],
        scenes: [
          { id: 'boot', vh: 1.6, chapter: t('التشغيل', 'Boot'), eyebrow: t('مختبر الكود', 'Code Lab'), title: t('المختبر يقلع', 'The lab boots up'), sub: t(`${D.languages.length} لغة جاهزة على السيرفر، وثلاث منها تشتغل داخل متصفحك.`, `${D.languages.length} languages on the server, and three of them run right in your browser.`), art: (a, p) => { a.stars(); bootArt(a, p); } },
          { id: 'run', vh: 2.0, chapter: t('اكتب وشغّل', 'Write & run'), eyebrow: t('كيف يشتغل', 'How it works'), title: t('اكتب، شغّل، والاختبارات تصحح', 'Write, run, and the tests grade it'), sub: t('كل تمرين عليه اختبارات تشوفها، وتعرف وين غلطك على طول.', 'Every exercise has tests you can see, so you know right away where it went wrong.'), art: (a, p) => { a.stars(); labArt(a, p); } },
          { id: 'labs', vh: 2.0, chapter: t('تمارين المختبر', 'Lab exercises'), eyebrow: t(`${labs.length} درس فيها تمارين مختبر`, `${labs.length} lessons with lab exercises`), title: t('جرّبه داخل درس', 'Try it inside a lesson'), sub: t('اضغط على أي درس وادخل فلمه، وتمرين المختبر في آخره.', 'Click any lesson to enter its film; the lab exercise is near the end.'),
            art: (a, p) => { a.stars(); a.cards(labs.slice(0, 15).map(({ c, l }) => ({ key: 'lab-' + c.id + l.id, href: lessonUrl(c.id, l.id), html: `<b>${c.icon} ${esc(lx(l.title))}</b><small>${esc(lx(c.title))} · ${W.exercises(l.counts.lab)}</small>` })), p, { cols: (C) => (C >= 140 ? 3 : C >= 100 ? 2 : 1), h: 4 }); } },
          { id: 'end', vh: 1.0, layout: 'center', chapter: t('ابدأ', 'Begin'), title: t('جاهز تكتب أول كود؟', 'Ready to write your first code?'), actions: [{ label: `${t('الكورسات', 'Courses')} ${GO}`, href: 'courses.html', primary: true }, { label: t('التحديات', 'Challenges'), href: 'challenges.html' }], art: (a) => { a.stars(); a.rain(0.15, 0.5); } },
        ],
      };
    },

    // ---------------------------------------------------------------- all challenges
    challenges() {
      const tracks = [...new Set(D.challenges.map((c) => c.track))];
      const scenes = [
        { id: 'lock', vh: 1.6, chapter: t('القفل', 'The lock'), layout: 'center', eyebrow: t('التحديات', 'Challenges'), title: W.challenges(D.challenges.length), sub: t('كل تحدي قفل. افتحه بالي تعلمته.', 'Every challenge is a lock. Open it with what you learned.'), art: (a, p) => { a.hexdump(p); a.lock(p, Math.floor(a.C * 0.5) - 7, Math.floor(a.R * 0.62)); } },
      ];
      tracks.forEach((tr) => {
        const c = course(tr);
        const list = challengesOf(tr);
        scenes.push({ id: 't-' + tr, vh: Math.max(1.2, list.length * 0.3), chapter: lx(c?.title) || tr, eyebrow: `${c?.icon || ''} ${esc(lx(c?.title) || tr)}`, title: W.challenges(list.length), sub: t('اضغط على أي تحدي وادخل فلمه.', 'Click any challenge to enter its film.'),
          art: (a, p) => { a.hexdump(p); challengeRows(a, p, list, 10, true); } });
      });
      scenes.push({ id: 'end', vh: 1.0, layout: 'center', chapter: t('ابدأ', 'Begin'), title: t('ما قدرت تفتح القفل؟', "Can't open the lock?"), sub: t('كل تحدي يقول لك أي دروس يحتاج.', 'Every challenge tells you which lessons it needs.'), actions: [{ label: `${t('الكورسات', 'Courses')} ${GO}`, href: 'courses.html', primary: true }], art: (a) => { a.stars(); a.rain(0.15, 0.5); } });
      return { crumbs: [HOME, [t('التحديات', 'Challenges')]], scenes };
    },

    // ---------------------------------------------------------------- one challenge
    challenge() {
      const ch = D.challenges.find((x) => x.id === q.get('id'));
      if (!ch) return notFound();
      const c = course(ch.track);
      const needs = ch.lessons.map((k) => { const [tr, id] = k.split('/'); const co = course(tr); const l = co?.lessons.find((x) => x.id === id); return co && l ? { co, l } : null; }).filter(Boolean);
      return {
        crumbs: [HOME, [t('التحديات', 'Challenges'), 'challenges.html'], [esc(lx(ch.title))]],
        scenes: [
          { id: 'lock', vh: 1.5, chapter: t('القفل', 'The lock'), layout: 'center', eyebrow: `${c?.icon || ''} ${esc(lx(c?.title))} · ${esc(ch.topic || '')}`, title: esc(lx(ch.title)),
            sub: t(`الصعوبة ${diffDots(ch.difficulty)} · ${ch.points} نقطة · حوالي ${ch.minutes} دقيقة`, `Difficulty ${diffDots(ch.difficulty)} · ${ch.points} points · about ${ch.minutes} min`),
            art: (a, p) => { a.hexdump(p); a.lock(p, Math.floor(a.C * 0.5) - 7, Math.floor(a.R * 0.66)); } },
          { id: 'brief', vh: Math.max(1.4, Math.min(3, lx(ch.description).length / 700)), layout: 'read', chapter: t('المهمة', 'Mission'), eyebrow: t('المهمة', 'Mission'), title: esc(lx(ch.title)), html: `<blockquote>${esc(lx(ch.summary))}</blockquote>${md(lx(ch.description))}`, art: (a, p) => { a.rain(0.04, 0.4); a.rail(p); } },
          { id: 'needs', vh: 1.4, chapter: t('تحتاج', 'You need'), eyebrow: t('قبل تبدأ', 'Before you start'), title: needs.length ? t('الدروس اللي تحتاجها', 'The lessons you need') : t('ما يحتاج دروس معيّنة', 'No particular lessons needed'), sub: needs.length ? t('اضغط على أي درس وادخل فلمه.', 'Click any lesson to enter its film.') : '',
            art: (a, p) => { a.stars(); a.cards(needs.map(({ co, l }) => ({ key: 'n-' + co.id + l.id, href: lessonUrl(co.id, l.id), html: `<b>${co.icon} ${esc(lx(l.title))}</b><small>${esc(lx(co.title))}</small>` })), p, { cols: (C) => (C >= 100 ? 2 : 1), h: 4 }); } },
          { id: 'flag', vh: 1.2, layout: 'center', chapter: t('العلم', 'Flag'), eyebrow: ch.flagFormat ? `${t('صيغة الجواب', 'Answer format')}: ${esc(ch.flagFormat)}` : t('الجواب', 'Answer'), title: t('حط العلم وافتح القفل', 'Enter the flag to open the lock'),
            html: `<form class="flag" onsubmit="return false"><input dir="ltr" placeholder="${esc(ch.flagFormat || 'FLAG{...}')}" aria-label="${t('العلم', 'Flag')}"><button class="enter primary" type="submit">${t('تحقق', 'Check')}</button></form><p class="note">${t('في الموقع الحقيقي السيرفر يتحقق من جوابك. هذا نموذج للشكل بس.', 'On the real site the server checks your answer. This is only a preview of the look.')}</p>`,
            art: (a, p) => { a.hexdump(p); }, actions: [{ label: t('تحديات ثانية', 'More challenges'), href: 'challenges.html' }] },
        ],
      };
    },

    // ---------------------------------------------------------------- all career paths
    paths() {
      const scenes = [
        { id: 'map', vh: 2.0, chapter: t('الخريطة', 'The map'), eyebrow: t('المسارات المهنية', 'Career paths'), title: t(`${D.paths.length} مسار، من الصفر إلى الوظيفة`, `${D.paths.length} career paths, from zero to the job`), sub: t('اضغط على أي مسار وادخل فلمه.', 'Click any path to enter its film.'), art: (a, p) => { a.stars(); a.metro(pathItems(), p); } },
      ];
      D.paths.forEach((p) => scenes.push({
        id: 'p-' + p.id, vh: 1.0, chapter: lx(p.title), eyebrow: p.jobs.slice(0, 3).map(lx).join(' · '), title: `${p.icon} ${esc(lx(p.title))}`, sub: esc(lx(p.description)).slice(0, 230) + '…',
        actions: [{ label: `${t('ادخل المسار', 'Enter the path')} ${GO}`, href: `path.html?id=${p.id}`, primary: true }],
        art: (a, pp) => { a.stars(); a.metro([{ key: 'one-' + p.id, html: '', stations: p.courses.length }], pp, { sy: 0.8, start: '[YOU]' }); },
      }));
      return { crumbs: [HOME, [t('المسارات', 'Career paths')]], scenes };
    },

    // ---------------------------------------------------------------- one career path
    path() {
      const p = D.paths.find((x) => x.id === q.get('id'));
      if (!p) return notFound();
      const steps = p.courses.map((s) => ({ s, c: course(s.id) || planned(s.id) }));
      return {
        crumbs: [HOME, [t('المسارات', 'Career paths'), 'paths.html'], [esc(lx(p.title))]],
        scenes: [
          { id: 'title', vh: 1.3, layout: 'center', chapter: t('المسار', 'Path'), eyebrow: p.jobs.map(lx).join(' · '), title: `${p.icon} ${esc(lx(p.title))}`, sub: esc(lx(p.description)), art: (a, pp) => a.rain(0.3 * (1 - pp * 0.6)) },
          { id: 'like', vh: 1.3, layout: 'quiz', chapter: t('لك؟', 'For you?'), eyebrow: t('هذا المسار لك إذا تحب', 'This path is for you if you like'), title: t('تعرف نفسك هنا؟', 'Sound like you?'), html: `<div class="likes">${p.ifYouLike.map((x, i) => `<div style="--i:${i}">✓ ${esc(lx(x))}</div>`).join('')}</div>`, art: (a) => { a.stars(); a.rain(0.06, 0.5); },
            update: (pp, h) => h.querySelectorAll('.likes div').forEach((d, i) => { d.style.opacity = String(Math.max(0, Math.min(1, (pp - 0.1 - i * 0.15) * 5))); }) },
          { id: 'skills', vh: 1.4, chapter: t('المهارات', 'Skills'), eyebrow: t('تطلع منه بـ', 'You come out with'), title: t(`${p.skills.length} مهارات`, `${p.skills.length} skills`), art: (a, pp) => { a.stars(); a.cards(p.skills.map((s, i) => ({ key: 'sk' + i, html: `<b>${esc(lx(s))}</b>` })), pp, { cols: (C) => (C >= 140 ? 4 : C >= 100 ? 3 : 2), h: 4 }); } },
          { id: 'route', vh: 1.4 + steps.length * 0.5, chapter: t('الطريق', 'The route'), eyebrow: t('الكورسات بالترتيب', 'The courses, in order'), title: t('طريقك من الصفر', 'Your route from zero'), sub: t('اضغط على أي محطة وادخل فلم الكورس.', "Click any stop to enter the course's film."),
            art: (a, pp) => { a.stars(); routeArt(a, pp, steps); } },
          { id: 'jobs', vh: 1.0, layout: 'center', chapter: t('الوظيفة', 'The job'), eyebrow: t('آخر الطريق', 'End of the route'), title: p.jobs.map(lx).join(' · '),
            actions: [steps[0]?.c && !steps[0].c.planned ? { label: `${t('ابدأ بـ', 'Start with')} ${esc(lx(steps[0].c.title))} ${GO}`, href: courseUrl(steps[0].c.id), primary: true } : { label: t('الكورسات', 'Courses'), href: 'courses.html', primary: true }, { label: t('كل المسارات', 'All career paths'), href: 'paths.html' }],
            art: (a) => { a.stars(); a.rain(0.15, 0.5); } },
        ],
      };
    },

    // ---------------------------------------------------------------- certifications
    certs() {
      const fields = [...new Set(D.certifications.map((c) => c.field))];
      const scenes = [{ id: 'all', vh: 1.8, chapter: t('كل الشهادات', 'All certifications'), eyebrow: t('الشهادات', 'Certifications'), title: t(`${D.certifications.length} شهادة معتمدة`, `${D.certifications.length} industry certifications`), sub: t('اضغط على أي ختم وادخل فلمه.', 'Click any seal to enter its film.'), art: (a, p) => { a.stars(); a.seals(certItems(), p); } }];
      fields.forEach((f) => {
        const list = D.certifications.filter((c) => c.field === f);
        scenes.push({ id: 'f-' + f.replace(/\W+/g, '-'), vh: 1.0, chapter: f, eyebrow: f, title: W.certs(list.length), art: (a, p) => { a.stars(); a.seals(certItems(list), p); } });
      });
      return { crumbs: [HOME, [t('الشهادات', 'Certifications')]], scenes };
    },
    cert() {
      const c = D.certifications.find((x) => x.id === q.get('id'));
      if (!c) return notFound();
      return {
        crumbs: [HOME, [t('الشهادات', 'Certifications'), 'certs.html'], [esc(c.name)]],
        scenes: [
          { id: 'stamp', vh: 1.3, layout: 'center', chapter: t('الشهادة', 'Certification'), eyebrow: `${c.logo} ${esc(c.provider)} · ${esc(c.field)}`, title: `<span dir="ltr">${esc(c.name)}</span>`, sub: esc(c.description), art: (a, p) => { a.stars(); a.seals([{ key: 's', name: c.name, sub: c.provider }], p * 3); } },
          { id: 'facts', vh: 1.2, layout: 'center', chapter: t('التفاصيل', 'Details'), title: t('قبل تسجّل', 'Before you register'),
            html: `<div class="stats facts"><div><b dir="ltr">${esc(c.price)}</b><span>${t('السعر', 'Price')}</span></div><div><b>${level(c.difficulty) || esc(c.difficulty)}</b><span>${t('الصعوبة', 'Difficulty')}</span></div><div><b>${esc(c.duration)}</b><span>${t('مدة التحضير', 'Preparation time')}</span></div></div><p class="tags">${c.tags.map((x) => `<span>${esc(x)}</span>`).join('')}</p>`,
            actions: [{ label: `${t('الموقع الرسمي', 'Official site')} ↗`, href: c.url, primary: true }, { label: t('كل الشهادات', 'All certifications'), href: 'certs.html' }], art: (a) => { a.stars(); a.rain(0.1, 0.5); } },
        ],
      };
    },
  };

  // ---------------------------------------------------------------- art used by several pages
  function pathItems(list = D.paths) {
    return list.map((p) => ({ key: 'p-' + p.id, href: `path.html?id=${p.id}`, stations: p.courses.length, html: `${p.icon} ${esc(lx(p.title))} <small>· ${W.courses(p.courses.length)}</small>` }));
  }
  function certItems(list = D.certifications) {
    return list.map((c) => ({ key: 'cert-' + c.id, name: c.name, sub: c.provider, href: `cert.html?id=${c.id}` }));
  }
  function labArt(a, p) {
    const { g, L } = a;
    const wide = a.C >= 112;
    const w = Math.min(a.C - (wide ? 34 : 6), 76);
    const c0 = wide ? Math.floor((a.C - w - 26) / 2) + 26 : Math.floor((a.C - w) / 2), r0 = Math.floor(a.R * 0.34);
    a.terminal([['$ imbegnal run greet.py --tests', L.hot], ['def greet(name):', L.green], ['    return "Hello, " + name + "!"', L.amber], ['', L.green], ['print(greet("World"))', L.green], ['', L.green],
      ['> Hello, World!', L.hot], ['[PASS] greet("Sara") == "Hello, Sara!"', L.green], ['[PASS] greet("") == "Hello, !"', L.green], ['OK  2/2 tests passed      +15 XP', L.cyan]], p, { w, c0, r0, title: 'imbegnal ~/code-lab', until: 0.8 });
    const lp = span01(0.3, 0.95, p), nShown = Math.ceil(D.languages.length * lp);
    D.languages.forEach((name, i) => {
      if (i >= nShown) return;
      const cur = i === nShown - 1 && lp < 1, s = (cur ? '> ' : '  ') + name;
      if (wide) g.text(c0 - 26, r0 + i, s.slice(0, 24), cur ? L.hot : L.green);
      else g.text(c0 + (i % 2) * Math.floor(w / 2), r0 + 15 + Math.floor(i / 2), s.slice(0, Math.floor(w / 2) - 1), cur ? L.hot : L.green);
    });
  }
  function bootArt(a, p) {
    const { L } = a;
    const lines = [['IMBEGNAL code lab  v1', L.hot], ['', L.dim], ['[ ok ] sandbox ............ ready', L.green], ['[ ok ] runner ............. online', L.green], ['[ ok ] tests .............. loaded', L.green]];
    D.languages.forEach((l, i) => lines.push([`[ ok ] ${l.padEnd(22, '.')} ${i < 3 ? 'browser + server' : 'server'}`, i < 3 ? L.cyan : L.green]));
    lines.push(['', L.dim], ['ready. type your code.', L.hot]);
    a.terminal(lines, p, { w: 64, h: Math.min(a.R - Math.floor(a.R * 0.3) - 2, lines.length + 4), r0: Math.floor(a.R * 0.3), title: 'boot', until: 0.9 });
  }
  // a list of challenges cracked one by one: the mark sits where the reading starts
  function challengeRows(a, p, list, max, links) {
    const { g, L } = a;
    const wide = a.C >= 112;
    const shown = list.slice(0, max);
    const x0 = wide ? 14 : 3, y0 = Math.floor(a.R * 0.34);
    const cp = span01(0.25, 0.95, p);
    const width = wide ? 46 : a.C - 10;
    const markX = RTL ? x0 + width + 6 : x0, starsX = RTL ? x0 : x0 + width + 6, textX = RTL ? x0 + 5 : x0 + 5;
    shown.forEach((ch, i) => {
      const tt = i / shown.length;
      if (cp < tt) return;
      const done = cp >= tt + 0.6 / shown.length;
      for (let k = 0; k < width + 12; k++) g.put(x0 + k, y0 + i * 2, ' ', L.dim);
      g.text(markX, y0 + i * 2, `${done ? '[x]' : '[ ]'}`, done ? L.green : L.rose);
      g.text(starsX, y0 + i * 2, '*'.repeat(ch.difficulty) + '.'.repeat(Math.max(0, 3 - ch.difficulty)), L.amber);
      a.label('chr-' + ch.id, `${esc(lx(ch.title))}`, textX, y0 + i * 2 - 0.45, width, 'rowl', done ? 1 : 0.4, links !== false ? `challenge.html?id=${ch.id}` : null);
    });
  }
  // the lessons of a course as stops on a line, in reading order
  function lessonStrip(a, p, c, ls) {
    const { g, L } = a;
    const r = Math.floor(a.R * 0.66), n = ls.length;
    const w = Math.min(a.C - 10, n * 10), c0 = Math.floor((a.C - w) / 2);
    const prog = span01(0.05, 0.6, p);
    const at = (f) => (RTL ? c0 + w - Math.round(f * w) : c0 + Math.round(f * w));
    for (let i = 0; i < w * prog; i++) g.put(RTL ? c0 + w - i : c0 + i, r, '=', L.cyan);
    ls.forEach((l, i) => {
      if ((i + 0.5) / n > prog) return;
      const x = at((i + 0.5) / n);
      g.put(x, r, 'o', L.hot);
      g.text(x - 1, r + 1, String(i + 1).padStart(2, '0'), L.dim);
    });
  }
  // a career path's courses as stations, from where you stand to the job
  function routeArt(a, p, steps) {
    const { g, L } = a;
    const n = steps.length, r = Math.floor(a.R * 0.62);
    const x0 = Math.floor(a.C * (RTL ? 0.88 : 0.12)), x1 = Math.floor(a.C * (RTL ? 0.12 : 0.88));
    const prog = span01(0.05, 0.85, p);
    const dir = RTL ? -1 : 1;
    for (let k = 0; k <= Math.abs(x1 - x0) * prog; k++) g.put(x0 + dir * k, r, '=', L.cyan);
    g.text(RTL ? x0 + 1 : x0 - 6, r, '[YOU]', L.hot);
    steps.forEach(({ s, c }, i) => {
      const tt = (i + 1) / (n + 1);
      if (tt > prog) return;
      const x = Math.round(x0 + (x1 - x0) * tt);
      const up = i % 2 === 0;
      g.put(x, r, c?.planned ? '+' : '@', c?.planned ? L.amber : L.rose);
      for (let k = 1; k <= 3; k++) g.put(x, up ? r - k : r + k, '|', L.dim);
      const href = c && !c.planned ? courseUrl(c.id) : null;
      a.label('st-' + s.id, `<b>${c?.icon || ''} ${esc(lx(c?.title) || s.id)}</b><small>${level(s.level)}${c?.planned ? ' · ' + t('قريباً 🌱', 'coming soon 🌱') : ''}</small><em>${esc(lx(s.why))}</em>`, x - 10, up ? r - 9.5 : r + 4, 20, 'stop', span01(tt, tt + 0.1, prog), href);
    });
  }
  const span01 = (a, b, x) => Math.max(0, Math.min(1, (x - a) / (b - a)));
  // code that types itself while its scene plays
  function typeCode(p, h) {
    h.querySelectorAll('pre.typed').forEach((pre) => {
      const full = pre.dataset.code;
      const n = Math.floor(full.length * span01(0.05, 0.5, p));
      if (pre.dataset.n !== String(n)) { pre.dataset.n = String(n); pre.textContent = full.slice(0, n) + (n < full.length ? '▌' : ''); }
    });
  }

  const def = await (build[page] || build.home)();
  document.title = `${def.crumbs.length > 1 ? def.crumbs[def.crumbs.length - 1][0].replace(/<[^>]+>/g, '') + ' · ' : ''}IMBEGNAL`;
  window.FilmPage(def);
})();
