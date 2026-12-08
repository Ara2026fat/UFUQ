import { arabize } from './core/arabize.js';
import { fracDom } from './core/fracdom.js';
import { createShell } from './components/shell.js';
import { initHelp } from './core/help.js';
import { route, parse, onRoute, setNotFound } from './core/router.js';
import { ROLES } from './core/nav.js';
import { repo } from './store/repo.js';
import { h } from './core/dom.js';
import { lessonView } from './views/student/lesson.js';
import { guidedView } from './views/student/learn.js';
import { solveView } from './views/student/solve.js';

import { homeView } from './views/student/home.js';
import { moreView } from './views/student/more.js';
import { topicsView } from './views/student/topics.js';
import { practiceView } from './views/student/practice.js';
import { mistakesView } from './views/student/mistakes.js';
import { ufLessonView, ideasView } from './views/student/uflesson.js';
import { examView } from './views/student/exam.js';
import { diagnosticView } from './views/student/diagnostic.js';
import { parentView } from './views/student/parent.js';
import { mapView } from './views/student/map.js';
import { progressView } from './views/student/progress.js';
import { teacherDashboard } from './views/teacher/dashboard.js';
import { contentView } from './views/teacher/content.js';
import { editorView } from './views/teacher/editor.js';
import { learnHubView } from './views/student/learn-hub.js';
import { ustazLessonsView } from './views/student/ustaz-lessons.js';
import { unitView } from './views/student/unit.js';
import { studioView } from './views/teacher/ustaz-studio.js';
import { liveView } from './views/teacher/live-session.js';
import { isStaff } from './core/staff.js';
import { isScoped } from './core/staff-scope.js';
import { isTrial, lockCard } from './core/trial.js';
import { go } from './core/router.js';
import { staffLoginView } from './views/common/staff-login.js';
import { trackView } from './views/student/track.js';
import { tracksView } from './views/admin/tracks.js';
import { watchView } from './views/watch.js';
import { libraryView } from './views/teacher/library.js';
import { videosView } from './views/teacher/videos.js';
import { uploadView } from './views/teacher/upload.js';
import { asksView } from './views/teacher/asks.js';
import { statsView } from './views/teacher/stats.js';
import { approveView } from './views/teacher/approve.js';
import { howtoUploadView, howtoVideosView } from './views/teacher/howto-videos.js';
import { reportsView } from './views/admin/reports.js';
import { introView } from './views/common/intro-video.js';
import { planView } from './views/common/plan.js';
import { coursesView, courseView } from './views/student/courses.js';
import { settingsView, privacyView, termsView, helpView, applyPrefs } from './views/common/settings.js';
import { adminOverview, adminUsers, adminData } from './views/admin/admin.js';
import { subscribersView } from './views/admin/subscribers.js';
import { usageView } from './views/admin/usage.js';
import { weeklyView } from './views/student/weekly.js';
import { timingView } from './views/teacher/timing.js';
import { startUsage } from './core/usage.js';
import { LAUNCH_AT } from './core/config.js';
import { needsRegistration, showRegistration, verifySession, session } from './core/auth.js';
import { showLanding } from './core/landing.js';
import { setPart, markPartChosen, isVerbalTopic } from './store/part.js';
import { streakDays } from './store/journey.js';
import { getExam, daysLeft } from './components/exam-date.js';
import { topicTitle } from './data/taxonomy.js';
import { savedSection } from './core/section.js';
import { ensureProfile } from './core/profile.js';
import { startView } from './views/student/start.js';
import { guideView } from './views/teacher/guide.js';
import { needsOnboard } from './store/onboard.js';
// يمنع ظهور كلمة null/undefined/false كنص عند تمرير قيم فارغة إلى append وreplaceChildren
for (const P of [Element.prototype, DocumentFragment.prototype]) for (const fn of ['append', 'prepend', 'replaceChildren']) { const o = P[fn]; P[fn] = function (...a) { return o.apply(this, a.filter((x) => x != null && x !== false)); }; }

// Route table = the navigation map (see docs/02-architecture.md)
const R = {
  student: ['/', '/topics', '/practice', '/mistakes', '/progress'],
  teacher: ['/t', '/t/content', '/t/new', '/t/edit/:id'],
  admin: ['/a', '/a/users', '/a/data', '/a/subscribers', '/a/usage', '/a/tracks', '/a/reports'],
};
route('/', homeView); route('/more', moreView); route('/topics', topicsView); route('/practice', practiceView);
route('/lesson/:topic', lessonView); route('/learn/:id', guidedView); route('/solve', solveView); route('/solve/:id', solveView); route('/mistakes', mistakesView); route('/progress', progressView); route('/map', mapView); route('/parent', parentView); route('/exam', examView); route('/diagnostic', diagnosticView); route('/uf/:skill', ufLessonView); route('/ideas', ideasView);
route('/learn-hub', learnHubView); route('/ustaz-lessons', ustazLessonsView); route('/unit/:id', unitView); route('/t/live', liveView); route('/t/studio', studioView); route('/t/studio/:id', studioView);
route('/t', teacherDashboard); route('/t/content', contentView); route('/t/new', editorView); route('/t/edit/:id', editorView);
route('/t/library', libraryView); route('/t/videos', videosView); route('/t/asks', asksView); route('/t/upload', uploadView); route('/t/stats', statsView); route('/t/approve', approveView); route('/t/howto-videos', howtoVideosView); route('/t/intro', introView); route('/intro', introView); route('/t/guide', guideView); route('/t/howto-upload', howtoUploadView); route('/a', adminOverview); route('/a/users', adminUsers); route('/a/data', adminData); route('/a/subscribers', subscribersView); route('/a/usage', usageView); route('/a/reports', reportsView); route('/t/timing', timingView); route('/weekly', weeklyView);
route('/start', startView); route('/courses', coursesView); route('/course/:id', courseView); route('/settings', settingsView); route('/plan', planView); route('/privacy', privacyView); route('/terms', termsView); route('/help', helpView);
route('/track', trackView); route('/a/tracks', tracksView); route('/watch/:code', watchView);
route('/staff', staffLoginView); route('/staff/:who', staffLoginView);
setNotFound(() => h('div', { class: 'empty' }, h('h2', null, 'الصفحة غير موجودة'), h('a', { class: 'btn primary', href: '#/' }, 'الرئيسية')));

const shell = createShell();
initHelp(shell.el.querySelector("header.top"));
document.getElementById('app').replaceChildren(shell.el);
applyPrefs();
shell.view.append(h('footer', { class: 'foot' }, h('div', { class: 'foot-links' }, h('a', { href: '#/help' }, 'المساعدة'), h('a', { href: '#/privacy' }, 'الخصوصية'), h('a', { href: '#/terms' }, 'الشروط'), h('a', { href: '#/settings' }, 'الإعدادات'))));

function render() {
  window.__qkNav = (window.__qkNav || 0) + 1;
  const ctx = parse();
  // keep each role inside its own area
  const role = repo.role();
  if (!isStaff() && (ctx.path === '/t' || ctx.path.startsWith('/t/') || ctx.path === '/a' || ctx.path.startsWith('/a/'))) { go('/staff'); return; }
  const under = (p) => ctx.path === p || ctx.path.startsWith(p + '/');
  if (isStaff() && isScoped() && under('/a')) { go('/t'); return; } // الإدارة والإحصاءات الشاملة للمشرف فقط
  if (needsOnboard() && !['/start', '/diagnostic', '/settings', '/privacy', '/terms', '/help'].includes(ctx.path) && !ctx.path.startsWith('/staff') && !ctx.path.startsWith('/watch') && ctx.path !== '/track' && !under('/t') && !under('/a')) { go('/start'); return; } // بداية إلزامية للطالب الجديد
  const area = under('/t') ? 'teacher' : under('/a') ? 'admin' : 'student';
  const common = ['/settings', '/privacy', '/terms', '/help', '/intro', '/start'].includes(ctx.path) || ctx.path.startsWith('/staff') || ctx.path.startsWith('/watch') || ctx.path === '/track';
  if (!common && area !== role && ctx.view) { repo.setRole(area); }
  document.body.classList.toggle('learn-mode', ctx.path.startsWith('/learn/')); // focus layout: whole step on one screen
  const pure = ctx.path.startsWith('/learn/') || ctx.path.startsWith('/solve') || (ctx.path === '/practice' && !isStaff()); // clean focus page: no tab bar, header, icons or install bar
  document.body.classList.toggle('pure-mode', pure);
  document.body.classList.toggle('staff-gate', (ctx.path.startsWith('/staff') && !isStaff()) || ctx.path.startsWith('/watch'));
  let ex = document.getElementById('pure-exit');
  if (pure && !ex) { ex = document.createElement('a'); ex.id = 'pure-exit'; ex.href = '#/'; ex.textContent = '› رجوع'; ex.addEventListener('click', (e) => { if (history.length > 1 && window.__qkNav > 1) { e.preventDefault(); history.back(); } }); document.body.append(ex); }
  if (ex) { ex.hidden = !pure; ex.href = ctx.path === '/practice' ? '#/' : '#/topics'; }
  { const P = ctx.path; document.body.dataset.page = P === '/' ? 'journey' : /^\/(learn-hub|unit|topics|ustaz-lessons|courses?|lesson|learn)/.test(P) ? 'learn' : /^\/(practice|mistakes|ideas|solve)/.test(P) ? 'train' : P.startsWith('/exam') ? 'exam' : /^\/(more|settings|help|privacy|terms|plan|progress|map)/.test(P) ? 'more' : 'other'; }
  shell.render(ctx.path);
  // سياج التجربة المجانية: الطالب التجريبي يبقى داخل مساره (الرئيسية، أتعلّم بوحداتها المفتوحة، التدريب، المحاكاة المصغّرة، أخطائي، تقدّمي، المزيد)
  const FENCED = ['/topics', '/map', '/courses', '/course', '/lesson', '/ideas', '/parent'];
  const fenced = isTrial() && FENCED.some((f) => under(f));
  const node = fenced ? lockCard('هذا القسم في الدورة الكاملة', 'في التجربة المجانية مسارك: أتعلّم (ثلاث وحدات)، وثلاث جلسات تدريب يومياً، والمحاكاة المصغّرة.', ['#/learn-hub', 'العودة إلى أتعلّم']) : ctx.view(ctx);
  const foot = shell.view.querySelector('.foot');
  shell.view.replaceChildren(node, foot);
  shell.view.focus({ preventScroll: true });
  scrollTo(0, 0);
  document.title = 'أفق قدرات كمي ولفظي';
}
const boot = () => { onRoute(render); render(); verifySession().then(() => { if (!isStaff()) ensureProfile(); }); };
const soon = () => {
  const d = document.createElement('div');
  d.style.cssText = 'position:fixed;inset:0;z-index:99999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;text-align:center;background:linear-gradient(#fff6d6,#e8f0ff);color:#14234A;font-family:Tajawal,system-ui,sans-serif';
  const left = Math.max(1, Math.ceil((new Date(LAUNCH_AT) - Date.now()) / 864e5));
  d.innerHTML = '<img src="icons/icon-192.png" alt="أفق" width="120" height="120" style="border-radius:28px"><h1 style="margin:0;font-size:26px">أفق قدرات كمي ولفظي</h1><p style="margin:0;font-size:19px;font-weight:700">يُفتح التطبيق الجمعة ٢٠ نوفمبر</p><p style="margin:0;font-size:15px;opacity:.8">نراك قريباً، ونحن نجهّز لك كل شيء</p>';
  document.body.replaceChildren(d);
};
if (Date.now() < new Date(LAUNCH_AT) && !isStaff() && !location.hash.startsWith('#/staff') && !location.hash.startsWith('#/watch')) soon();
else if (!needsRegistration() && !isStaff() && (location.hash === '' || location.hash === '#' || location.hash === '#/' || location.hash.startsWith('#/welcome'))) {
  boot();
  showLanding({ name: (session()?.name || '').split(' ')[0] || 'بك', section: savedSection(), me: meData(), onPick: (p) => { setPart(p); markPartChosen(); try { dispatchEvent(new HashChangeEvent('hashchange')); } catch { /* */ } } }).then(() => { if (location.hash.startsWith('#/welcome')) location.hash = '#/'; });
}
else if (needsRegistration()) showLanding().then(showRegistration).then(boot); else boot();

function meData() {
  try {
    const at = repo.attempts(); const sk = streakDays(); const st = repo.topicStats();
    const weak = Object.entries(st).filter(([, v]) => v.n >= 3).sort((a, b) => a[1].acc - b[1].acc)[0];
    const lastA = at[at.length - 1];
    const ex = daysLeft(getExam());
    return {
      streak: sk.n || 0, total: at.length, examDays: ex,
      weak: weak ? topicTitle(weak[0]) : '',
      last: lastA ? { title: topicTitle(lastA.topic), href: '#/practice?topic=' + lastA.topic, part: isVerbalTopic(lastA.topic) ? 'verbal' : 'quant' } : null,
    };
  } catch { return null; }
}
const openHome = () => {
  if (document.getElementById('ufuq-landing') || needsRegistration() || isStaff()) return;
  showLanding({ name: (session()?.name || '').split(' ')[0] || 'بك', section: savedSection(), me: meData(), onPick: (p) => { setPart(p); markPartChosen(); try { dispatchEvent(new HashChangeEvent('hashchange')); } catch { /* */ } } }).then(() => { if (location.hash.startsWith('#/welcome')) location.hash = '#/'; });
};
addEventListener('hashchange', () => { if (location.hash.startsWith('#/welcome')) openHome(); });
document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('.side .brand')) { e.preventDefault(); if (location.hash.startsWith('#/welcome')) openHome(); else location.hash = '#/welcome'; } });

import { initInstall } from './core/install.js';
initInstall();

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
arabize();
fracDom();
startUsage();
