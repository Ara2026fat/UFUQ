/** الدورات الخاصة (للمشرف): إنشاء مسار لطالب، ومراقب برابط ورقم سري، ومتابعة الالتزام. ARAFAT ALRAJHI © 2026 */
import { h, toast } from '../../core/dom.js';
import { api } from '../../core/auth.js';
import { staffToken } from '../../store/ustaz.js';

const AR = (n) => String(n ?? 0).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const field = (label, el) => h('label', { class: 'stack', style: 'gap:4px' }, h('small', { class: 'muted' }, label), el);
const inp = (o) => h('input', { style: 'min-height:48px;border:1.5px solid var(--line);background:var(--card);border-radius:12px;padding:6px 12px;font:inherit;width:100%;box-sizing:border-box', ...o });
const watchLink = (code) => `${location.origin}${location.pathname}#/watch/${code}`;
const call = async (path, opt) => { for (let i = 0; i < 2; i++) { const token = await staffToken(i > 0); if (!token) break; const r = await api(path, { ...opt, token }); if (r.status !== 401 && r.status !== 403) return r; } return { status: 0, data: {} }; };

export function tracksView() {
  const list = h('div', { class: 'stack' }), form = h('section', { class: 'card stack' });
  let students = [];
  const loadStudents = async () => { const r = await call('/api/admin/students?limit=500'); students = r.data.students || []; };
  const drawForm = () => {
    const sel = h('select', { style: 'min-height:48px;border-radius:12px;font:inherit;width:100%' }, h('option', { value: '' }, 'اختر الطالب'), ...students.map((s) => h('option', { value: s.id }, `${s.name || '—'} — ${s.phone}`)));
    const days = h('select', { style: 'min-height:48px;border-radius:12px;font:inherit;width:100%' }, ...[45, 50, 55, 60].map((n) => h('option', { value: n }, `${AR(n)} يوماً`))), daily = inp({ type: 'number', value: 30, min: 5, max: 200 }), vp = inp({ type: 'number', value: 50, min: 0, max: 100 });
    const today = new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10);
    const start = inp({ type: 'date', value: today }), exam = inp({ type: 'date' });
    const save = h('button', { class: 'btn primary block', type: 'button', onClick: async () => {
      if (!sel.value) { toast('اختر الطالب'); return; }
      const r = await call('/api/admin/tracks', { method: 'POST', body: { student_id: +sel.value, days: +days.value, daily: +daily.value, verbal_pct: +vp.value, start_day: start.value, exam_day: exam.value || undefined } });
      if (r.data.ok) { toast('أُنشئ المسار'); load(); } else toast(r.data.error || 'تعذّر الإنشاء');
    } }, 'إنشاء المسار');
    form.replaceChildren(h('h2', { style: 'margin:0' }, 'مسار جديد'), field('الطالب', sel), field('مدة الدورة (تغطي ١٦ مهارة من المنهج كاملاً)', days), field('عدد الأسئلة يومياً', daily), field('نسبة اللفظي من الأسئلة (٪)', vp), field('يبدأ في', start), field('تاريخ الاختبار (اختياري)', exam), save);
  };
  const card = (t) => {
    const out = h('div', { class: 'stack', style: 'gap:6px' });
    const show = (code, pin) => out.replaceChildren(h('div', { class: 'card stack', style: 'background:var(--bg,#fff)' },
      h('b', null, 'رابط المراقب'), h('div', { style: 'direction:ltr;text-align:left;word-break:break-all;font-weight:700' }, watchLink(code)),
      pin ? h('div', null, 'الرقم السري (يظهر الآن فقط): ', h('b', { style: 'font-size:1.3rem;letter-spacing:.2em' }, pin)) : h('small', { class: 'muted' }, 'الرقم السري محفوظ. لتغييره اضغط «رقم جديد».'),
      h('div', { class: 'row-wrap' }, h('button', { class: 'btn sm', type: 'button', onClick: () => navigator.clipboard?.writeText(`رابط المتابعة: ${watchLink(code)}${pin ? `\nالرقم السري: ${pin}` : ''}`).then(() => toast('نُسخ')) }, 'انسخ'))));
    if (t.code) show(t.code, null);
    const mk = h('button', { class: 'btn sm', type: 'button', onClick: async () => { const r = await call('/api/admin/tracks/watcher', { method: 'POST', body: { id: t.id, label: 'الأخ الأكبر' } }); if (r.data.ok) { show(r.data.code, r.data.pin); mk.textContent = 'رقم جديد'; } else toast(r.data.error || 'تعذّر'); } }, t.code ? 'رقم جديد' : 'إنشاء رابط المراقب');
    const st = h('button', { class: 'btn sm ghost', type: 'button', onClick: async () => { const next = t.status === 'active' ? 'paused' : 'active'; const r = await call('/api/admin/tracks', { method: 'POST', body: { id: t.id, status: next } }); if (r.data.ok) load(); } }, t.status === 'active' ? 'إيقاف مؤقت' : 'استئناف');
    return h('section', { class: 'card stack' },
      h('div', { class: 'row between' }, h('b', null, t.student_name || '—'), h('span', { class: 'badge' }, t.status === 'active' ? (t.finished ? 'انتهى' : `اليوم ${AR(t.day_index)} من ${AR(t.days)}`) : 'متوقف')),
      h('small', { class: 'muted' }, `التزام: ${AR(t.hit)} من ${AR(t.span)} يوم — ${AR(t.total)} محاولة — الدقة ${AR(t.ok_pct)}٪ — ${t.daily} سؤالاً يومياً`),
      t.watcher_seen ? h('small', { class: 'muted' }, 'آخر دخول للمراقب: ' + new Date(t.watcher_seen).toLocaleDateString('ar')) : null,
      h('div', { class: 'row-wrap' }, mk, st), out);
  };
  async function load() {
    const r = await call('/api/admin/tracks');
    if (r.status !== 200) { list.replaceChildren(h('div', { class: 'card empty small' }, 'تعذّر التحميل. تأكد أن الخادم محدَّث (v10) وأنك داخل كمشرف.')); return; }
    list.replaceChildren(...(r.data.tracks.length ? r.data.tracks.map(card) : [h('div', { class: 'card empty small' }, 'لا توجد دورات بعد.')]));
  }
  loadStudents().then(() => { drawForm(); load(); });
  return h('div', { class: 'stack' }, h('div', { class: 'page-head' }, h('h1', null, 'الدورات الخاصة'), h('p', null, 'مسار تدريب لطالب، ومراقب برابط ورقم سري يرى كل شيء.')), list, form);
}
