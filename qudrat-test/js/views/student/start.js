/**
 * بداية الطالب الجديد: الأقسام ← تقدير المستوى ← موعد الاختبار ← الخطة ← اختبار تحديد المستوى (إلزامي لكل قسم).
 * المسار: #/start. ARAFAT ALRAJHI © 2026
 */
import { h } from '../../core/dom.js';
import { icon } from '../../core/icons.js';
import { api, session } from '../../core/auth.js';
import { applySection } from '../../core/section.js';
import { setPart, markPartChosen } from '../../store/part.js';
import * as jr from '../../store/journey.js';
import { ob, obSet, pendingSecs } from '../../store/onboard.js';
import { go } from '../../core/router.js';

const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const NM = { quant: 'الكمي', verbal: 'اللفظي' };
const LV = [['base', 'أبدأ من الأساس', 'أحتاج شرحاً مبسطاً وأمثلة خطوة بخطوة', 'sunrise'], ['mid', 'أحتاج تقوية', 'أعرف المفاهيم لكن أخطئ وأتأخر', 'stairs'], ['top', 'متمكّن', 'أريد السرعة والأسئلة الصعبة', 'bolt']];
const DAY = 864e5;
const iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const daysTo = (s) => Math.round((new Date(s + 'T00:00:00') - new Date(new Date().toDateString())) / DAY);
const fmt = (s, c) => new Date(s + 'T12:00:00').toLocaleDateString(c === 'h' ? 'ar-SA-u-ca-islamic-umalqura' : 'ar-SA-u-ca-gregory', { day: 'numeric', month: 'long', year: 'numeric' });
const per = (lv, d) => ({ base: 8, mid: 12, top: 16 }[lv] || 10) + (d <= 14 ? 10 : d <= 45 ? 4 : 0);

export function startView() {
  const root = h('div', { class: 'stack st-wrap' });
  let cal = 'g';
  const S = () => ob();
  const to = (step) => { obSet({ step }); draw(); };
  const head = (title, sub, step) => h('div', { class: 'stack', style: 'gap:6px' },
    h('div', { class: 'st-bar', 'aria-hidden': 'true' }, h('i', { style: `width:${Math.round((step / 4) * 100)}%` })),
    h('h1', { class: 'st-h' }, title), sub ? h('p', { class: 'muted', style: 'margin:0' }, sub) : null);
  const cardBtn = (title, sub, pressed, onClick, ic) => h('button', { class: 'st-card', type: 'button', 'aria-pressed': String(pressed), onClick },
    h('span', { class: 'st-ic', html: ic ? icon(ic) : '' }), h('span', null, h('b', null, title), h('small', null, sub)));
  const next = (label, onClick, disabled, gold) => h('button', { class: 'btn primary block' + (gold ? ' st-gold' : ''), type: 'button', disabled: disabled || null, onClick }, label);
  const back = (step) => h('button', { class: 'btn ghost block', type: 'button', onClick: () => to(step) }, 'رجوع');

  function sectionsStep() {
    const s = S(), on = (k) => (s.secs || []).includes(k);
    const tog = (k) => { const set = new Set(s.secs || []); set.has(k) ? set.delete(k) : set.add(k); obSet({ secs: ['quant', 'verbal'].filter((x) => set.has(x)) }); draw(); };
    root.replaceChildren(head('ماذا تريد أن تتدرّب عليه؟', 'اختر قسماً أو القسمين، ولكل قسم تشخيصه ومستواه.', 0),
      cardBtn('القدرات الكمي', 'مسائل وخطوات حل', on('quant'), () => tog('quant'), 'calc'),
      cardBtn('القدرات اللفظي', 'قطع قراءة وتحليل', on('verbal'), () => tog('verbal'), 'book'),
      next('التالي', () => { const secs = S().secs; applySection(secs.length === 2 ? 'both' : secs[0]); setPart(secs[0]); markPartChosen(); try { const t = session(); if (t && t.token) api('/api/me/section', { method: 'POST', token: t.token, body: { section: secs.length === 2 ? 'both' : secs[0] } }); } catch { /* */ } to(1); }, !(s.secs || []).length));
  }
  function levelStep() {
    const s = S(), i = Math.max(0, Number(s.li || 0)), sec = s.secs[i];
    const pick = (k) => { obSet({ lv: { ...s.lv, [sec]: k } }); draw(); };
    root.replaceChildren(head(`كيف تقيّم مستواك في ${NM[sec]}؟`, 'هذا تقديرك، وسيؤكده اختبار تحديد المستوى بعد قليل.', 1),
      ...LV.map(([k, t, d, ic]) => cardBtn(t, d, s.lv[sec] === k, () => pick(k), ic)),
      next('التالي', () => { if (i + 1 < s.secs.length) { obSet({ li: i + 1 }); draw(); } else { obSet({ li: 0 }); to(2); } }, !s.lv[sec]),
      back(i > 0 ? 1 : 0));
    if (i > 0) root.lastChild.onclick = () => { obSet({ li: i - 1 }); draw(); };
  }
  function dateStep() {
    const s = S(), d = s.exam ? daysTo(s.exam) : null, ok = s.exam && d >= 0;
    const setD = (v) => { obSet({ exam: v }); draw(); };
    const chip = (t, n) => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(s.exam === iso(new Date(Date.now() + n * DAY))), onClick: () => setD(iso(new Date(Date.now() + n * DAY))) }, t);
    const input = h('input', { type: 'date', min: iso(new Date()), value: s.exam || '', 'aria-label': 'تاريخ الاختبار', class: 'st-date' });
    input.onchange = () => setD(input.value);
    const tog = h('div', { class: 'st-tog' }, [['g', 'ميلادي'], ['h', 'هجري']].map(([k, t]) => h('button', { type: 'button', 'aria-pressed': String(cal === k), onClick: () => { cal = k; draw(); } }, t)));
    root.replaceChildren(head('متى اختبارك؟', 'نحسب الأيام المتبقية ونبني خطتك عليها.', 2), tog,
      h('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap' }, chip('بعد أسبوعين', 14), chip('بعد شهر', 30), chip('بعد ٣ شهور', 90)), input,
      ok ? h('div', { class: 'st-count' }, h('b', null, AR(d)), h('span', null, 'يوماً حتى اختبارك', h('small', null, fmt(s.exam, cal)))) : null,
      h('p', { class: 'st-note' }, 'لا تعرف الموعد؟ اختر «بعد ٣ شهور» الآن وغيّره لاحقاً من صفحة الخطة.'),
      next('ابنِ خطتي', () => { try { jr.setExam(S().exam); } catch { /* */ } to(3); }, !ok, true), back(1));
  }
  function planStep() {
    const s = S(), d = daysTo(s.exam), w = Math.max(1, Math.ceil(d / 7));
    root.replaceChildren(head('خطتك المبدئية', null, 3),
      h('div', { class: 'st-count' }, h('b', null, AR(d)), h('span', null, `يوماً، أي ${AR(w)} أسابيع`, h('small', null, fmt(s.exam, 'g') + ' — ' + fmt(s.exam, 'h')))),
      ...s.secs.map((k) => h('section', { class: 'card stack' }, h('h3', { style: 'margin:0' }, `${NM[k]} — ${LV.find((x) => x[0] === s.lv[k])[1]}`),
        h('p', { style: 'margin:0' }, h('b', null, AR(per(s.lv[k], d)) + ' سؤالاً يومياً'), ` على مدى ${AR(Math.min(w, 12))} أسابيع تدريب.`))),
      h('p', { class: 'st-note' }, 'ننصحك باختبار تحديد المستوى أول ما تدخل، فهو يضبط خطتك على مستواك الحقيقي. وسيبقى ظاهراً في صفحتك الرئيسية حتى تُجريه.'),
      next(`ابدأ اختبار تحديد المستوى (${NM[pendingSecs()[0] || s.secs[0]]})`, () => { obSet({ done: true }); startDiag(); }, false, true),
      h('button', { class: 'btn ghost block', type: 'button', onClick: () => { obSet({ done: true }); go('/'); } }, 'ادخل المنصة الآن'), back(2));
  }
  const startDiag = () => { const p = pendingSecs()[0]; if (!p) { go('/'); return; } setPart(p); markPartChosen(); go('/diagnostic'); };
  function draw() {
    const s = S();
    if (s.done) { go('/'); return; }
        ([sectionsStep, levelStep, dateStep, planStep][Math.min(s.step || 0, 3)])();
  }
  if (!(ob().secs || []).length && ob().step > 0) obSet({ step: 0 });
  draw();
  return root;
}
