/**
 * «اسأل الأستاذ» تحت كل فيديو: الطالب يسأل، والإجابات المعتمدة تظهر للجميع.
 * ARAFAT ALRAJHI © 2026
 */
import { h, toast } from './dom.js';
import { api, session } from './auth.js';
import { isStaff } from './staff.js';

export function askBox(vid, title) {
  if (isStaff()) return h('span');
  const box = h('div', { class: 'ask' });
  const list = h('div', { class: 'ask-list' });
  const open = h('button', { type: 'button', class: 'btn sm ask-open' }, 'اسأل الأستاذ');
  const form = h('div', { class: 'ask-form', hidden: true });
  const ta = h('textarea', { rows: 3, maxlength: 400, placeholder: 'اكتب سؤالك عن هذا الشرح (٣ أحرف على الأقل)', 'aria-label': 'سؤالك' });
  const send = h('button', { type: 'button', class: 'btn sm primary' }, 'إرسال');
  send.onclick = async () => {
    const s = session(); const text = ta.value.trim();
    if (!s?.token) { toast('سجّل دخولك أولاً'); return; }
    if (text.length < 3) { toast('اكتب سؤالك أولاً'); return; }
    send.disabled = true;
    const r = await api('/api/ask', { method: 'POST', token: s.token, body: { vid, title: title || '', text } });
    send.disabled = false;
    if (r.status === 200) { ta.value = ''; form.hidden = true; toast('وصل سؤالك للأستاذ، وسيظهر الجواب هنا'); }
    else toast(r.status === 429 ? 'وصلت حدّ الأسئلة اليوم، عُد غداً' : 'تعذّر الإرسال، حاول لاحقاً');
  };
  form.append(ta, send);
  open.onclick = () => { form.hidden = !form.hidden; if (!form.hidden) ta.focus(); };
  box.append(open, form, list);
  api('/api/ask?vid=' + encodeURIComponent(vid)).then((r) => {
    const items = r.status === 200 ? (r.data.items || []) : [];
    if (!items.length) return;
    list.append(h('b', { class: 'ask-h' }, 'أسئلة الطلاب وأجوبة الأستاذ'),
      ...items.map((i) => h('div', { class: 'ask-it' }, h('div', { class: 'ask-q' }, 'س: ' + i.text), h('div', { class: 'ask-a' }, 'ج: ' + i.answer))));
  });
  return box;
}
