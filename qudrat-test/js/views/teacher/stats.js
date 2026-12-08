/** إحصاءات الطلاب للأستاذ (من الخادم). ARAFAT ALRAJHI © 2026 */
import { h } from '../../core/dom.js';
import { api } from '../../core/auth.js';
import { staffToken } from '../../store/ustaz.js';
import { supervisor } from '../../core/brand.js';
import { staffScope } from '../../core/staff-scope.js';
import { waPhone } from '../admin/subscribers.js';

const AR = (n) => String(n ?? 0).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);

export function statsView() {
  const root = h('div', { class: 'stack' });
  const body = h('div', { class: 'stack' }, h('small', { class: 'muted' }, 'جارٍ التحميل…'));
  const sec = (t, rows, empty) => h('section', null, h('div', { class: 'section-title' }, h('h2', null, t)),
    rows.length ? h('div', { class: 'list' }, rows) : h('div', { class: 'card empty small' }, empty));
  (async () => {
    let r = null;
    for (let i = 0; i < 2 && !(r && r.status === 200); i++) {
      const token = await staffToken(i > 0); if (!token) break;
      r = await api('/api/admin/stats?days=30', { token });
    }
    if (!r || r.status !== 200) { body.replaceChildren(h('div', { class: 'card empty small' }, 'تعذّر تحميل الإحصاءات.')); return; }
    const d = r.data, t = d.totals || {};
    let ov = null;
    try { const token = await staffToken(); const o = token ? await api('/api/admin/sections', { token }) : null; if (o && o.status === 200) ov = o.data; } catch { /* */ }
    const secCard = (name, x) => x && h('div', { class: 'card stack' }, h('b', null, name),
      h('div', null, h('b', null, AR(x.students)), h('small', { class: 'muted' }, ' طالب تدرّب')),
      h('small', { class: 'muted' }, `نشط هذا الأسبوع ${AR(x.active7)} · آخر ٣٠ يوماً ${AR(x.active30)} · دقة ${AR(x.accuracy != null ? Math.round(x.accuracy * 100) : 0)}٪`));
    const ago = (ms) => { if (!ms) return '—'; const dd = Math.floor((Date.now() - ms) / 864e5); return dd <= 0 ? 'اليوم' : dd === 1 ? 'أمس' : `قبل ${AR(dd)} يوماً`; };
    const ovBlock = ov ? [
      ov.registered != null && h('div', { class: 'card stack' }, h('div', null, h('b', null, AR(ov.registered)), h('small', { class: 'muted' }, ' إجمالي المسجّلين في المنصة')),
        h('small', { class: 'muted' }, `تدرّب منهم ${AR(ov.practiced)} · لم يبدأوا ${AR(ov.never_practiced)} · تدرّبوا في القسمين ${AR(ov.both_sections)}`)),
      h('div', { class: 'qgrid' }, secCard('القسم الكمي — الأستاذ إبراهيم', ov.quant), secCard('القسم اللفظي — الأستاذ أحمد', ov.verbal)),
      sec(ov.registered != null ? 'طلاب المنصة النشطون' : 'طلاب قسمك', (ov.students || []).map((x) => h('div', { class: 'item' }, h('div', { class: 'grow' }, x.name || '—', x.phone ? h('small', { class: 'muted' }, ' · ' + x.phone) : null),
        h('small', { class: 'muted' }, `${AR(x.attempts)} محاولة · ${AR(x.acc != null ? Math.round(x.acc * 100) : 0)}٪ · ${ago(x.last_at)}`))), 'لا طلاب تدرّبوا بعد.')
    ].filter(Boolean) : [];
    body.replaceChildren(
      ...ovBlock,
      h('div', { class: 'qgrid' },
        h('div', { class: 'card' }, h('b', null, AR(t.students_active)), h('small', { class: 'muted' }, ' طالب نشط')),
        h('div', { class: 'card' }, h('b', null, AR(t.attempts)), h('small', { class: 'muted' }, ' محاولة')),
        h('div', { class: 'card' }, h('b', null, AR(t.accuracy != null ? Math.round(t.accuracy * 100) : 0) + '٪'), h('small', { class: 'muted' }, ' دقة'))),
      sec('أضعف المهارات', (d.topics || []).map((x) => h('div', { class: 'item' }, h('div', { class: 'grow' }, x.topic || x.skill), h('b', null, `${AR(x.wrong)} من ${AR(x.attempts)}`))), 'لا بيانات بعد.'),
      sec('الأكثر خطأً', (d.wrongQuestions || []).map((x) => h('a', { class: 'item', href: `#/t/edit/${x.q}` }, h('div', { class: 'grow' }, x.q), h('b', null, `${AR(x.wrong)} من ${AR(x.attempts)}`))), 'لا بيانات بعد.'),
      sec('طلاب تحتاج متابعتهم', (d.inactive || []).map((x) => {
        const wn = waPhone(x.phone), sc = staffScope(), sup = supervisor(sc === 'verbal' || sc === 'quant' ? sc : x.section === 'verbal' ? 'verbal' : 'quant');
        const msg = `السلام عليكم ${x.name || ''}، معك فريق أفق قدرات بإشراف ${sup}. اشتقنا لك وحبّينا نطمئن عليك! تدريب قصير اليوم يصنع فرقاً كبيراً، وأنت قادر بإذن الله. نحن معك في أي وقت.`;
        return h('div', { class: 'item' }, h('div', { class: 'grow' }, x.name || '—', h('small', { class: 'muted', style: 'display:block' }, x.last_at ? 'آخر نشاط ' + new Date(x.last_at).toLocaleDateString('ar') : 'لم يبدأ بعد')),
          wn ? h('a', { class: 'btn sm', style: 'min-height:44px;display:inline-flex;align-items:center', href: `https://wa.me/${wn}?text=${encodeURIComponent(msg)}`, target: '_blank', rel: 'noopener' }, 'تذكير واتساب') : null);
      }), 'الجميع نشط، أحسنتم.'));
  })();
  root.append(h('div', { class: 'page-head' }, h('h1', null, 'إحصاءات الطلاب'), h('p', { class: 'muted' }, 'آخر ٣٠ يوماً')), body);
  return root;
}
