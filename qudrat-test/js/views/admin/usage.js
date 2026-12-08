/** الوقت في التطبيق: لكل طالب ولكل معلم (للمشرف فقط). ARAFAT ALRAJHI © 2026 */
import { h } from '../../core/dom.js';
import { api } from '../../core/auth.js';
import { staffToken } from '../../store/ustaz.js';

const AR = (n) => String(n ?? 0).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const dur = (s) => { s = Math.round(s || 0); if (s < 60) return s ? `${AR(s)} ث` : '—'; const m = Math.round(s / 60); if (m < 60) return `${AR(m)} د`; const hh = Math.floor(m / 60), mm = m % 60; return mm ? `${AR(hh)} س ${AR(mm)} د` : `${AR(hh)} س`; };
const ago = (ms) => { if (!ms) return '—'; const m = Math.floor((Date.now() - ms) / 6e4); if (m < 2) return 'الآن'; if (m < 60) return `قبل ${AR(m)} د`; const hh = Math.floor(m / 60); if (hh < 24) return `قبل ${AR(hh)} س`; return `قبل ${AR(Math.floor(hh / 24))} يوماً`; };
const STAFF = { admin: 'الإدارة (القسمان)', ustaz: 'الأستاذ إبراهيم — الكمي', verbal: 'الأستاذ أحمد — اللفظي' };
const SEC = { quant: 'كمي', verbal: 'لفظي', both: 'الاثنان' };
const css = `.us-row{display:flex;justify-content:space-between;gap:10px;align-items:center;padding:12px;border:1px solid var(--line);border-radius:14px;background:var(--card)}
.us-row b{display:block}.us-row .n{text-align:left;white-space:nowrap}.us-row .n b{font-size:1.1rem}
.us-chips{display:flex;gap:8px;flex-wrap:wrap}.us-chips .chip{min-height:44px;font:inherit;cursor:pointer}`;

export function usageView() {
  let days = 30, data = null;
  const body = h('div', { class: 'stack' }, h('small', { class: 'muted' }, 'جارٍ التحميل…'));
  const chips = h('div', { class: 'us-chips', role: 'group', 'aria-label': 'المدة' });
  const row = (title, sub, secs, extra) => h('div', { class: 'us-row' },
    h('div', null, h('b', null, title), h('small', { class: 'muted' }, sub)),
    h('div', { class: 'n' }, h('b', null, dur(secs)), h('small', { class: 'muted' }, extra)));
  const draw = () => {
    chips.replaceChildren(...[[1, 'اليوم'], [7, '٧ أيام'], [30, '٣٠ يوماً']].map(([d, t]) => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(days === d), onClick: () => { days = d; load(); } }, t)));
    if (!data) return;
    const pick = days === 1 ? (r) => r.today_secs : (r) => r.secs;
    const st = data.students.filter((r) => pick(r) > 0).sort((a, b) => pick(b) - pick(a));
    const tot = st.reduce((a, r) => a + pick(r), 0);
    body.replaceChildren(
      h('section', { class: 'stack' }, h('h2', null, 'المعلّمون'),
        ...data.staff.map((r) => row(STAFF[r.login_id] || STAFF[r.role] || r.name, `آخر نشاط: ${ago(r.last_at)}`, pick(r), `${AR(r.active_days)} يوم نشاط`))),
      h('section', { class: 'stack' }, h('h2', null, `الطلاب (${AR(st.length)})`), h('small', { class: 'muted' }, `المجموع: ${dur(tot)} · المتوسط للطالب: ${dur(st.length ? tot / st.length : 0)}`),
        ...(st.length ? st.map((r) => row(r.name || '—', `${r.section ? SEC[r.section] + ' · ' : ''}آخر نشاط: ${ago(r.last_at)}`, pick(r), `${AR(r.active_days)} يوم نشاط`)) : [h('div', { class: 'card empty small' }, 'لا نشاط في هذه المدة.')])));
  };
  async function load() {
    for (let i = 0; i < 2; i++) {
      const token = await staffToken(i > 0); if (!token) break;
      const r = await api(`/api/admin/usage?days=${days === 1 ? 2 : days}`, { token });
      if (r.status === 200) { data = r.data; draw(); return; }
      if (r.status !== 401 && r.status !== 403) break;
    }
    body.replaceChildren(h('div', { class: 'card empty small' }, 'تعذّر تحميل البيانات. تأكد أن الخادم محدَّث (v8) وأنك داخل كمشرف.'));
    draw();
  }
  load();
  return h('div', { class: 'stack' }, h('style', null, css),
    h('div', { class: 'page-head' }, h('h1', null, 'الوقت في التطبيق'), h('p', { class: 'muted' }, 'الوقت الفعلي (والصفحة مفتوحة ويوجد تفاعل) لكل طالب ولكل معلم.')), chips, body);
}
