import { h } from '../../core/dom.js';
import { supervisor } from '../../core/brand.js';
import { nowCard } from './nowcard.js';
import { reviewStrip, motivationLine } from './strips.js';
import { countVideos } from './ustaz-lessons.js';
import { icon } from '../../core/icons.js';
import * as eng from '../../engine/engine.js';
import { repo } from '../../store/repo.js';
import * as jr from '../../store/journey.js';
import { GROUPS } from '../../data/taxonomy.js';
import { session } from '../../core/auth.js';
import { GUIDE } from '../../data/guide.js';
import { playFiles } from '../../core/speech.js';
import { isTrial, practiceLeft } from '../../core/trial.js';
import { getPart, setPart, PARTS, topicInPart, skillInPart, hasChosenPart, markPartChosen } from '../../store/part.js';
import { isStaff } from '../../core/staff.js';
import { trackBanner } from './track.js';
import { studentIntroKey } from '../common/intro-video.js';
import { examDateCard } from '../../components/exam-date.js';
import { h as _h } from '../../core/dom.js';

const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const fmt = (t) => { const [h_, m] = t.split(':').map(Number); return `${AR(h_ % 12 === 0 ? 12 : h_ % 12)}:${AR(String(m).padStart(2, '0'))} ${h_ >= 12 ? 'م' : 'ص'}`; };
function journeyCard() {
  const w = jr.where(), ph = jr.PHASES[w.phase], p = Math.min(100, Math.round((w.day / w.total) * 100)), due = eng.dueCount();
  return h('section', { class: 'card stack', 'aria-label': 'رحلتك' },
    h('div', { class: 'row between' }, h('h3', { style: 'margin:0' }, `اليوم ${AR(w.day)} من ${AR(w.total)}`), h('span', { class: 'badge ok' }, ph.t)),
    h('div', { role: 'progressbar', 'aria-valuenow': String(p), 'aria-valuemin': '0', 'aria-valuemax': '100', style: 'height:8px;border-radius:99px;background:rgba(20,35,74,.12);overflow:hidden' }, h('div', { style: `height:100%;width:${p}%;background:var(--gold)` })),
    h('p', { class: 'muted small', style: 'margin:0' }, `${w.hasExam ? `تبقى ${AR(w.remaining)} يوم على اختبارك. ` : ''}${ph.b}`),
    h('div', { class: 'row-wrap' },
      due ? h('a', { class: 'btn sm ghost', href: '#/mistakes' }, `أخطاء تنتظرك (${AR(due)})`) : null,
      w.hasExam ? null : h('a', { class: 'btn sm ghost', href: '#/plan' }, 'حدّد تاريخ اختبارك')));
}
function roundsCard() {
  const rs = eng.todayRounds(), nx = eng.nextRound(), done = eng.roundsDoneToday();
  const go = (r, i) => (r.kind === 'ideas' ? `#/ideas?r=${i}` : `#/practice?mode=daily&kind=${r.kind}&r=${i}&part=${getPart()}`);
  return h('section', { class: 'card stack' },
    h('div', { class: 'row between' }, h('h3', { style: 'margin:0' }, `جولات اليوم${eng.isWeekend() ? ' — إجازة' : ''}`), h('b', null, `${AR(done)} من ${AR(rs.length)}`)),
    ...rs.map((r, i) => { const st = eng.roundState(i), k = eng.ROUND_KINDS[r.kind];
      return h('a', { class: 'row between', href: go(r, i), style: `text-decoration:none;color:inherit;padding:6px 0;${st === 'done' ? 'opacity:.55' : ''}` },
        h('span', null, h('b', null, k.t), h('small', { class: 'muted' }, ` — ${fmt(r.at)} — ${AR(r.mins)} د`)),
        h('span', { class: 'small' }, st === 'done' ? '✓' : st === 'now' ? 'الآن' : st === 'late' ? 'فاتت' : '')); }),
    nx ? h('a', { class: 'btn primary block', href: go(nx.r, nx.i) }, nx.st === 'late' ? 'ابدأ الآن' : 'ابدأ الجولة التالية') : h('p', { class: 'muted small', style: 'margin:0' }, 'أتممتَ جولات اليوم. أحسنت.'),
    nx && nx.st === 'later' ? h('small', { class: 'muted' }, 'تستطيع تقديمها متى شئت — التقديم لا يُحسب تأخيراً.') : null,
    h('select', { 'aria-label': 'عدد الجولات', onChange: (e) => { if (e.target.value === 'plan') { location.hash = '#/plan'; return; } eng.setPreset(e.target.value); location.reload(); } }, [...Object.entries(eng.ROUND_PRESETS).map(([k, v]) => h('option', { value: k, selected: eng.preset() === k || null }, `نمط ${v.name}`)), h('option', { value: 'plan', selected: eng.preset() === 'custom' || null }, eng.preset() === 'custom' ? 'جدولي (مخصّص)' : 'عدّل جدولي…')]));
}

const GICON = { num: 'calc', app: 'chart', geo: 'shapes', cnt: 'puzzle', ufq: 'star', verbal: 'pen', exam: 'clock' };
const GCOL = { num: 1, app: 2, geo: 3, cnt: 4, ufq: 5, verbal: 6, exam: 7 };
const dateAr = () => new Intl.DateTimeFormat('ar-SA', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());

const greet = () => { const hr = new Date().getHours(); return hr < 12 ? 'صباح الخير' : hr < 18 ? 'مرحباً' : 'مساء الخير'; };
function welcome() {
  let n = ''; try { n = String((session() || {}).name || '').trim().split(/\s+/)[0]; } catch (e) { /* ignore */ }
  return n ? `${greet()} يا ${n}` : 'مرحباً بك في أُفق';
}

function vbanner() {
  const a = h('a', { class: 'lt-vban', href: '#/ustaz-lessons', hidden: true }, h('span', { class: 'lt-vic', 'aria-hidden': 'true', html: icon('film') }),
    h('span', null, h('b', null, 'دروس الأستاذ المصوّرة'), h('small', null, 'شرح ' + supervisor() + ' بالفيديو')), h('span', { class: 'lt-go', 'aria-hidden': 'true' }, '‹'));
  countVideos().then((n) => { if (n) { a.hidden = false; a.querySelector('small').textContent = `${AR(n)} دروس — اضغط للمشاهدة`; } });
  return a;
}

export function homeView() {
  const wrap = h('div', { class: 'home-wrap' });
  const draw = () => wrap.replaceChildren(trackBanner(), examDateCard(draw), introCard(), homeInner(draw));
  draw();
  return wrap;
}

let GIDX = null;
const guideIdx = () => (GIDX ? Promise.resolve(GIDX) : fetch('audio/guide/index.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({})).then((m) => (GIDX = m)));
let gctl = null;
function guideBtn(id) {
  const b = h('button', { class: 'btn sm ghost listen later', type: 'button', disabled: true, title: 'الصوت لم يُدشَّن بعد' }, 'استمع');
  guideIdx().then((m) => {
    if (!m[id]) return;
    b.disabled = false; b.classList.remove('later'); b.title = ''; b.textContent = 'استمع';
    b.onclick = () => {
      if (gctl) { gctl.stop(); gctl = null; b.textContent = 'استمع'; return; }
      b.textContent = 'إيقاف';
      const end = () => { gctl = null; b.textContent = 'استمع'; };
      gctl = playFiles([`audio/guide/${id}.mp3`], { onEnd: end, onFail: end });
    };
  });
  return b;
}
/** المرشد: يبني خطة الطالب، ويحفّزه على الاستمرار، ويعرض أسبوعه. */
function mentorCard(nx, done, total, redraw) {
  const w = jr.where(), sk = jr.streakDays(), strip = jr.weekStrip();
  const DAYS = ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'];
  const allDone = !nx && total > 0 && done >= total;
  const hr = new Date().getHours(), doy = Math.floor(Date.now() / 864e5);
  const pick = (ids) => ids[doy % ids.length];
  let id;
  if (w.hasExam && w.remaining <= 3 && !allDone) id = 'g_final_days';
  else if (w.hasExam && w.remaining <= 14 && !allDone) id = 'g_exam_near';
  else if (!sk.ever) id = !w.hasExam ? 'g_plan_exam' : 'g_first_session';
  else if (allDone) id = pick(['g_all_done', 'g_mastery', 'g_round_done']);
  else if (sk.n >= 7) id = 'g_streak_7';
  else if (sk.n >= 3) id = 'g_streak_3';
  else if (!sk.today && sk.n === 0) id = pick(['g_missed', 'g_comeback']);
  else if (hr < 11) id = 'g_morning';
  else if (hr >= 21) id = 'g_night';
  else id = pick(['g_today_start', 'g_small_steps', getPart() === 'verbal' ? 'g_verbal' : 'g_quant', 'g_mastery']);
  const msg = GUIDE[id];
  const steps = [
    ['حدّد موعد اختبارك', w.hasExam, '#/plan'],
    ['اختر جلساتك اليومية', jr.streakDays().ever || w.hasExam, '#/plan'],
    ['أتمّ أول جلسة تدريب', sk.ever, nx ? `#/practice?mode=daily&kind=${nx.r.kind}&r=${nx.i}&part=${getPart()}` : '#/practice?mode=quick'],
  ];
  const planned = w.hasExam && sk.ever;
  const SPECIAL = ['g_final_days', 'g_exam_near', 'g_missed', 'g_comeback', 'g_streak_3', 'g_streak_7', 'g_all_done'];
  const today = new Date().toDateString();
  let hidden = false; try { hidden = localStorage.getItem('qk_mentor_x') === today; } catch (e) { /* */ }
  let force = false; try { force = sessionStorage.getItem('qk_mentor_force') === '1'; } catch (e) { /* */ }
  let always = true; try { always = localStorage.getItem('qk_mentor_always') !== '0'; } catch (e) { /* */ }
  const need = force || isStaff() || (!hidden && (always || !planned || SPECIAL.includes(id)));
  const week = h('div', { class: 'wk-strip', role: 'img', 'aria-label': 'نشاطك في آخر سبعة أيام' }, strip.map((d) => h('span', { class: `wk-d${d.on ? ' on' : ''}${d.today ? ' today' : ''}` }, h('i', null), h('small', null, DAYS[d.dow]))));
  if (!need) {
    const chip = h('button', { class: 'ms-chip', type: 'button', 'aria-label': 'المرشد', onClick: () => { try { sessionStorage.setItem('qk_mentor_force', '1'); localStorage.removeItem('qk_mentor_x'); } catch (e) { /* */ } redraw && redraw(); } },
      h('img', { src: 'icons/mentor.png?v=2', alt: '', width: 30, height: 34, 'aria-hidden': 'true' }), h('span', null, 'المرشد'));
    return { slim: chip, week, streak: sk.n };
  }
  const MOOD = ['g_streak_3', 'g_streak_7', 'g_all_done', 'g_round_done', 'g_mastery'].includes(id) ? 'cheer' : ['g_missed', 'g_comeback', 'g_exam_near', 'g_final_days', 'g_mistake', 'g_rush'].includes(id) ? 'push' : 'cheerful';
  const more = h('div', { class: 'mentor-more', hidden: true },
    planned ? null : h('ol', { class: 'mentor-steps' }, steps.map(([t, ok, to]) => h('li', { class: ok ? 'ok' : '' }, ok ? h('span', null, t) : h('a', { href: to }, t)))),
    nx ? h('small', { class: 'muted' }, `جلستك القادمة: ${fmt(nx.r.at)}`) : null);
  const slim = h('section', { class: 'mentor-slim', 'aria-label': 'المرشد' },
    h('div', { class: 'ms-row' },
      h('img', { class: `ms-av ${MOOD}`, src: 'icons/mentor.png?v=2', alt: '', width: 54, height: 60, 'aria-hidden': 'true' }),
      h('button', { class: 'ms-txt', type: 'button', 'aria-expanded': 'false', onClick: (e) => { const o = more.hidden; more.hidden = !o; e.currentTarget.setAttribute('aria-expanded', String(o)); slim.classList.toggle('open', o); } }, h('b', null, 'مرشدك'), h('span', null, msg)),
      guideBtn(id),
      h('button', { class: 'ms-x', type: 'button', 'aria-label': 'إخفاء اليوم', onClick: () => { try { localStorage.setItem('qk_mentor_x', today); sessionStorage.removeItem('qk_mentor_force'); } catch (e) { /* */ } redraw && redraw(); } }, '×')),
    more);
  return { slim, week, streak: sk.n };
}

function partGate(redraw) {
  const pick = (k) => { setPart(k); markPartChosen(); redraw(); };
  const card = (k, title, sub, iconName) => h('button', { class: `pg-card pg-${k}`, type: 'button', onClick: () => pick(k) },
    h('span', { class: 'pg-ic', html: icon(iconName) }), h('b', null, title), h('small', null, sub));
  return h('div', { class: 'part-gate' },
    h('h1', null, 'ماذا تريد أن تتدرّب عليه؟'),
    h('p', { class: 'muted' }, 'اختر قسماً، وسيفتح التطبيق عليه في كل مرة. تستطيع تغييره متى شئت من الشريط العلوي.'),
    h('div', { class: 'pg-grid' },
      card('quant', 'كمي', 'مسائل وخطوات حل وفيديوهات الأستاذ', 'calc'),
      card('verbal', 'لفظي', 'قطع قراءة وتحليل نصوص وتدريب', 'pen')));
}

function homeInner(redraw) {
  if (!hasChosenPart()) return partGate(redraw);
  const M = mentorCard(eng.nextRound(), eng.roundsDoneToday(), eng.todayRounds().length, redraw);
  const mistakes = repo.mistakes();
  const rs = eng.todayRounds(), nx = eng.nextRound(), done = eng.roundsDoneToday();
  const go = (r, i) => (r.kind === 'ideas' ? `#/ideas?r=${i}` : `#/practice?mode=daily&kind=${r.kind}&r=${i}&part=${getPart()}`);
  const allDone = !nx;
  const st = repo.topicStats(); let n = 0, ok = 0;
  Object.entries(st).forEach(([k, t]) => { if (topicInPart(k)) { n += t.n; ok += t.ok; } });
  const acc = n ? Math.round((ok / n) * 100) : 0;
  const streak = (eng.engineState().streak) || 0;
  let mnote = 'المعيار إتقان المهارة لا عدد الدقائق';
  try { const ov = eng.overview().filter((x) => skillInPart(x)); if (ov.length) mnote = `${AR(ov.filter((x) => x.status === 'mastered').length)} من ${AR(ov.length)} مهارة متقنة`; } catch (e) { /* ignore */ }
  const pct = rs.length ? Math.round((done / rs.length) * 100) : 0;

  const ico = (name) => { const s = h('span', { class: 'ic' }); s.innerHTML = icon(name); return s; };
  const stat = (name, val, label, cls) => h('div', { class: `stat ${cls}` }, ico(name), h('b', null, val), h('small', null, label));
  const tile = (to, name, label, sub, c, badge) => h('a', { class: `qt c${c}`, href: to }, ico(name), h('b', null, label), sub ? h('small', null, sub) : null, badge ? h('i', { class: 'bdg' }, badge) : null);

  const part = getPart();
  const pswitch = h('div', { class: 'part-switch', role: 'tablist', 'aria-label': 'القسم' }, Object.entries(PARTS).map(([k, v]) =>
    h('button', { role: 'tab', class: k === part ? 'on' : '', 'aria-selected': String(k === part), onClick: () => { if (k !== part) { setPart(k); redraw(); } } }, h('span', { class: 'ps-ic', html: icon(k === 'verbal' ? 'pen' : 'calc') }), v)));
  const heroN = h('section', { class: 'hero' },
      h('div', { class: 'hero-top' }, h('div', null, h('small', null, dateAr()), h('h2', null, welcome())),
        h('div', { class: 'ring', style: `--p:${pct}`, role: 'img', 'aria-label': `أتممتَ ${AR(done)} من ${AR(rs.length)} جولات` }, h('b', null, `${AR(done)} من ${AR(rs.length)}`))),
      h('p', { class: 'focus-kicker' }, allDone ? 'أحسنت — أتممتَ جولات اليوم' : 'جولة اليوم'),
      h('a', { class: 'btn accent focus-btn', href: nx ? go(nx.r, nx.i) : '#/practice?mode=quick' }, allDone ? 'تدريب سريع' : 'ابدأ الجولة'),
      h('div', { class: 'hero-stats' }, n
        ? [['flame', AR(streak), 'يوم متتالٍ'], ['check', AR(n), 'محاولة'], ['target', AR(acc) + '٪', 'دقة']].map(([ic, v, l]) => h('span', null, h('b', null, v), ' ', l))
        : h('span', { class: 'hero-note' }, mnote)));
  const trialN = isTrial() ? h('div', { class: 'trial-banner', role: 'note' }, h('span', null, h('b', null, 'النسخة التجريبية'), h('small', { style: 'display:block;color:#5b6478' }, `متبقٍ لك اليوم ${AR(practiceLeft())} من ٣ جلسات تدريب`)), h('a', { class: 'small', href: '#/courses' }, 'الدورة الكاملة ‹')) : null;
  const gridN = h('div', { class: 'qgrid' },
      tile('#/progress', 'trend', 'تقدّمي', null, 3),
      tile('#/map', 'nodes', 'خريطة مهاراتي', null, 4),
      tile('#/mistakes', 'xcircle', 'أخطائي', null, 2),
      tile('#/solve', 'stairs', 'مسألة محلولة', null, 5));
  return h('div', { class: 'stack focus-home rich' },
    (() => {
      // صفحة رئيسية واحدة بلا تبويبات: نفس المكوّنات ونفس الدوال، بترتيب عرض جديد.
      const wk = h('section', { class: 'card stack wk-card' }, h('div', { class: 'row between' }, h('h3', { style: 'margin:0' }, 'نشاطك هذا الأسبوع'), M.streak ? h('span', { class: 'badge ok' }, `${AR(M.streak)} أيام متتالية`) : null), M.week, motivationLine(part));
      const put = (el, o, slot) => { if (el) { el.style.order = String(o); el.dataset.slot = slot; } return el; };
      const main = h('div', { class: 'hf-main' }, put(nowCard(), 1, 'main'), put(reviewStrip(part), 1, 'main'), put(journeyCard(), 4, 'main'), put(vbanner(), 6, 'main'));
      const side = h('div', { class: 'hf-side' }, put(M.slim, 2, 'side'), put(wk, 3, 'side'), put(gridN, 5, 'side'), put(trialN, 7, 'side'));
      return h('div', { class: 'home-flow' }, put(heroN, 0, 'hero'), main, side);
    })());
}

function introCard() {
  const k = studentIntroKey(); const key = 'ufuq_intro_hide_' + k;
  try { if (localStorage.getItem(key)) return _h('div'); } catch { /* */ }
  const box = _h('div', { class: 'card', style: 'display:flex;align-items:center;gap:10px' },
    _h('a', { href: '#/intro', style: 'flex:1;text-decoration:none;color:inherit' }, _h('b', null, '▶ فيديو تعريفي قصير'), _h('div', { class: 'muted small' }, 'تعرّف على أفق في ثلاث دقائق')),
    _h('button', { class: 'btn ghost', type: 'button', 'aria-label': 'إخفاء', onClick: () => { try { localStorage.setItem(key, '1'); } catch { /* */ } box.remove(); } }, '✕'));
  return box;
}
