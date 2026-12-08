/** زمن الأسئلة: متوسط ما يستغرقه الطلاب في كل موضوع وكل سؤال (قسم صاحب الحساب فقط، والمشرف يرى القسمين). ARAFAT ALRAJHI © 2026 */
import { h } from '../../core/dom.js';
import { api } from '../../core/auth.js';
import { staffToken } from '../../store/ustaz.js';
import { topicTitle } from '../../data/taxonomy.js';

const AR = (n) => String(n ?? 0).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const sec = (ms) => { if (ms == null) return '—'; const s = Math.round(ms / 1000); return s < 60 ? `${AR(s)} ث` : `${AR(Math.floor(s / 60))} د ${AR(s % 60)} ث`; };
const css = `.tm-row{display:flex;justify-content:space-between;gap:10px;align-items:center;padding:12px;border:1px solid var(--line);border-radius:14px;background:var(--card)}
.tm-row .n{text-align:left;white-space:nowrap}.tm-row .n b{font-size:1.1rem}
.tm-chips{display:flex;gap:8px;flex-wrap:wrap}.tm-chips .chip{min-height:44px;font:inherit;cursor:pointer}`;

export function timingView() {
  let days = 30;
  const body = h('div', { class: 'stack' }, h('small', { class: 'muted' }, 'جارٍ التحميل…'));
  const chips = h('div', { class: 'tm-chips', role: 'group', 'aria-label': 'المدة' });
  const row = (title, sub, ms, extra) => h('div', { class: 'tm-row' }, h('div', null, h('b', null, title), h('small', { class: 'muted', style: 'display:block' }, sub)), h('div', { class: 'n' }, h('b', null, sec(ms)), h('small', { class: 'muted', style: 'display:block' }, extra || '')));
  const draw = (d) => {
    chips.replaceChildren(...[[7, '٧ أيام'], [30, '٣٠ يوماً'], [90, '٩٠ يوماً']].map(([v, t]) => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(days === v), onClick: () => { days = v; load(); } }, t)));
    if (!d) return;
    body.replaceChildren(
      h('section', { class: 'stack' }, h('h2', null, 'المواضيع (الأبطأ أولاً)'),
        ...(d.topics.length ? d.topics.map((t) => row(topicTitle(t.topic), `${AR(t.n)} محاولة`, t.avg_ms, `صحيح ${sec(t.avg_ok_ms)} · خطأ ${sec(t.avg_bad_ms)}`)) : [h('div', { class: 'card empty small' }, 'لا بيانات بعد. تظهر بعد أن يجيب الطلاب في وضع التدريب.')])),
      d.slowest.length ? h('section', { class: 'stack' }, h('h2', null, 'أبطأ الأسئلة'), ...d.slowest.map((q) => row(q.q, `${topicTitle(q.topic)} · ${AR(q.n)} محاولات`, q.avg_ms, `صواب ${AR(q.ok_pct)}٪`))) : null,
      d.students ? h('section', { class: 'stack' }, h('h2', null, 'متوسط الزمن لكل طالب'), ...d.students.map((s) => row(s.name || '—', `${AR(s.n)} محاولة`, s.avg_ms))) : null);
  };
  async function load() {
    for (let i = 0; i < 2; i++) {
      const token = await staffToken(i > 0); if (!token) break;
      const r = await api(`/api/admin/timing?days=${days}`, { token });
      if (r.status === 200) { draw(r.data); return; }
      if (r.status !== 401 && r.status !== 403) break;
    }
    body.replaceChildren(h('div', { class: 'card empty small' }, 'تعذّر تحميل البيانات. تأكد أن الخادم محدَّث (v9).'));
    draw(null);
  }
  load();
  return h('div', { class: 'stack' }, h('style', null, css),
    h('div', { class: 'page-head' }, h('h1', null, 'زمن الأسئلة'), h('p', { class: 'muted' }, 'كم يستغرق الطالب في كل سؤال، يُقاس بصمت دون أن يراه الطالب. الوقت المحسوب لا يشمل غيابه عن الصفحة.')), chips, body);
}
