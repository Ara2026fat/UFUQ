/** صندوق أسئلة الطلاب للأستاذ: يجيب أو يُخفي. ARAFAT ALRAJHI © 2026 */
import { h, toast } from '../../core/dom.js';
import { api } from '../../core/auth.js';
import { staffToken } from '../../store/ustaz.js';
import { scopeAllowsTopic } from '../../core/staff-scope.js';

export function asksView() {
  const root = h('div', { class: 'stack' });
  const body = h('div', { class: 'stack' });
  let all = false;
  const tabs = h('div', { class: 'row' },
    h('button', { type: 'button', class: 'btn sm', onClick: () => { all = false; load(); } }, 'بانتظار الجواب'),
    h('button', { type: 'button', class: 'btn sm', onClick: () => { all = true; load(); } }, 'الكل'));
  async function call(path, method, bodyObj) {
    for (let i = 0; i < 2; i++) {
      const token = await staffToken(i > 0);
      if (!token) return null;
      const r = await api(path, { method, token, body: bodyObj });
      if (r.status === 401 || r.status === 403) { try { sessionStorage.removeItem('qk_stok'); localStorage.removeItem('qk_adm'); } catch { /* */ } continue; }
      return r;
    }
    return null;
  }
  const card = (i) => {
    const ta = h('textarea', { rows: 3, maxlength: 1000, placeholder: 'اكتب جوابك', 'aria-label': 'الجواب' }, i.answer || '');
    const ok = h('button', { type: 'button', class: 'btn sm primary' }, i.answer ? 'تحديث الجواب' : 'نشر الجواب');
    ok.onclick = async () => {
      if (ta.value.trim().length < 2) { toast('اكتب الجواب'); return; }
      const r = await call('/api/admin/ask/answer', 'POST', { id: i.id, answer: ta.value.trim() });
      if (r && r.status === 200) { toast('نُشر الجواب'); load(); } else toast('تعذّر الحفظ');
    };
    const hide = h('button', { type: 'button', class: 'btn sm' }, i.hidden ? 'إظهار' : 'إخفاء');
    hide.onclick = async () => { const r = await call('/api/admin/ask/hide', 'POST', { id: i.id, hidden: !i.hidden }); if (r && r.status === 200) load(); };
    return h('div', { class: 'card stack' },
      h('small', { class: 'muted' }, `${i.name || 'طالب'} — ${i.vtitle || i.vid}`),
      h('b', null, i.text), ta, h('div', { class: 'row' }, ok, hide));
  };
  async function load() {
    body.replaceChildren(h('small', { class: 'muted' }, 'جارٍ التحميل…'));
    const r = await call('/api/admin/ask?status=' + (all ? 'all' : 'open'), 'GET');
    if (!r || r.status !== 200) { body.replaceChildren(h('div', { class: 'card empty small' }, 'تعذّر التحميل. تأكد من الرقم السري ثم أعد المحاولة.')); return; }
    const items = (r.data.items || []).filter((i) => scopeAllowsTopic(i.vid || ''));
    body.replaceChildren(...(items.length ? items.map(card) : [h('div', { class: 'card empty small' }, 'لا أسئلة الآن.')]));
  }
  root.append(h('div', { class: 'page-head' }, h('h1', null, 'أسئلة الطلاب'), h('p', { class: 'muted' }, 'أجب مرة واحدة فيستفيد كل الطلاب')), tabs, body);
  load();
  return root;
}
