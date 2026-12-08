import { h } from '../core/dom.js';
import { journey, setExam as jSet } from '../store/journey.js';

const DAY = 864e5;
export const getExam = () => journey().exam || '';
const setExam = (v) => jSet(v || null);
const iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
export const daysLeft = (s) => { if (!s) return null; const t = new Date(s + 'T00:00:00'); const n = new Date(); n.setHours(0, 0, 0, 0); return Math.round((t - n) / DAY); };
const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const fmt = (s, cal) => new Date(s + 'T12:00:00').toLocaleDateString(cal === 'h' ? 'ar-SA-u-ca-islamic-umalqura' : 'ar-SA-u-ca-gregory', { day: 'numeric', month: 'long', year: 'numeric' });

/** بطاقة «موعد اختبارك»: اختيار سريع + عدّ تنازلي + خطة يومية مقترحة. تُحفظ على الجهاز فقط. */
export function examDateCard(redraw) {
  const cur = getExam();
  const d = daysLeft(cur);
  if (cur && d !== null && d >= 0) {
    const per = d <= 7 ? 25 : d <= 30 ? 15 : d <= 90 ? 10 : 6;
    return h('div', { class: 'card exd' },
      h('div', { class: 'exd-n' }, h('b', null, AR(d)), h('span', null, d === 0 ? 'اختبارك اليوم، بالتوفيق' : d === 1 ? 'يوم واحد' : 'يوماً حتى اختبارك')),
      h('p', { class: 'muted small', style: 'margin:0' }, fmt(cur, 'g') + ' — ' + fmt(cur, 'h')),
      h('p', { class: 'small', style: 'margin:0' }, 'خطتك المقترحة: ', h('b', null, AR(per) + ' أسئلة يومياً'), ' مع مراجعة أخطاء الأمس.'),
      h('button', { class: 'btn sm ghost', type: 'button', onClick: () => { setExam(''); redraw(); } }, 'تغيير الموعد'));
  }
  const date = h('input', { type: 'date', min: iso(new Date()), 'aria-label': 'تاريخ الاختبار' });
  const save = (v) => { if (v) { setExam(v); redraw(); } };
  const chip = (t, days) => h('button', { class: 'chip', type: 'button', onClick: () => save(iso(new Date(Date.now() + days * DAY))) }, t);
  return h('div', { class: 'card exd' },
    h('h3', { style: 'margin:0' }, 'متى اختبارك؟'),
    h('p', { class: 'muted small', style: 'margin:0' }, 'نحسب لك الأيام ونقترح خطة يومية مناسبة.'),
    h('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap' }, chip('بعد أسبوعين', 14), chip('بعد شهر', 30), chip('بعد ٣ شهور', 90)),
    h('div', { class: 'row', style: 'gap:8px' }, date, h('button', { class: 'btn sm', type: 'button', onClick: () => save(date.value) }, 'ابنِ خطتي')));
}
