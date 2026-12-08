/** دورتي الخاصة: مهام اليوم من المسار، وتقدّم كل مهمة من محاولاتك الفعلية. ARAFAT ALRAJHI © 2026 */
import { h } from '../../core/dom.js';
import { api, session } from '../../core/auth.js';
import { planForDay, practiceHref, skName, progressMeter } from '../../store/track.js';

const AR = (n) => String(n ?? 0).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
export const fetchTrack = async () => { const s = session(); if (!s) return null; const r = await api('/api/me/track', { token: s.token }); return r.status === 200 && r.data.track ? r.data : null; };
const bar = (p) => h('div', { role: 'progressbar', 'aria-valuenow': String(p), style: 'height:8px;border-radius:99px;background:rgba(20,35,74,.12);overflow:hidden' }, h('div', { style: `height:100%;width:${p}%;background:#2B5FC7;border-radius:99px` }));

/** شريط صغير للرئيسية: يختفي إن لم يكن للطالب مسار. */
export function trackBanner() {
  const box = h('div');
  fetchTrack().then((d) => {
    if (!d || !d.track.started || d.track.finished) return;
    const t = d.track;
    box.replaceChildren(h('a', { class: 'card', href: '#/track', style: 'display:flex;flex-direction:column;gap:8px;text-decoration:none;color:inherit' },
      h('div', { class: 'row between' }, h('b', null, t.name), h('span', { class: 'badge ok' }, `اليوم ${AR(t.day_index)} من ${AR(t.days)}`)),
      bar(Math.round((t.day_index / t.days) * 100)), h('small', { class: 'muted' }, 'اضغط لعرض مهام اليوم')));
  });
  return box;
}

export function trackView() {
  const root = h('div', { class: 'stack' }, h('p', { class: 'muted' }, 'جارٍ التحميل…'));
  fetchTrack().then((d) => {
    if (!d) { root.replaceChildren(h('div', { class: 'card empty' }, h('h2', null, 'لا توجد دورة خاصة'), h('p', { class: 'muted' }, 'تظهر هنا مهام اليوم حين تفعّل الإدارة لك مساراً خاصاً.'), h('a', { class: 'btn primary', href: '#/' }, 'الرئيسية'))); return; }
    const t = d.track;
    if (!t.started) { root.replaceChildren(h('div', { class: 'card empty' }, h('h2', null, t.name), h('p', null, `تبدأ دورتك يوم ${t.start_day}`))); return; }
    const day = Math.min(t.day_index, t.days), plan = planForDay(t, day, d.skills), pm = progressMeter(d.skills);
    const ROLE = { new: 'جديد', review: 'مراجعة', weak: 'تقوية' };
    const rows = plan.tasks.map((k) => {
      if (k.kind === 'lesson') return h('a', { class: 'card', href: practiceHref(k), style: 'display:flex;flex-direction:column;gap:4px;text-decoration:none;color:inherit' }, h('b', null, `ابدأ بفكرة: ${skName(k.skill)}`), h('small', { class: 'muted' }, 'بطاقة الفكرة قبل التدريب'));
      const done = d.done[k.skill] || 0, p = Math.min(100, Math.round((done / k.n) * 100));
      return h('a', { class: 'card', href: practiceHref(k), style: `display:flex;flex-direction:column;gap:8px;text-decoration:none;color:inherit;${p >= 100 ? 'opacity:.6' : ''}` },
        h('div', { class: 'row between' }, h('b', null, skName(k.skill)), h('span', { class: 'small' }, p >= 100 ? '✓ تمّ' : `${AR(Math.min(done, k.n))} من ${AR(k.n)}`)),
        bar(p), h('small', { class: 'muted' }, `${k.kind === 'verbal' ? 'لفظي' : 'كمي'} — ${ROLE[k.role] || ''}`));
    });
    const left = t.exam_day ? Math.max(0, Math.round((Date.parse(t.exam_day) - Date.now()) / 864e5)) : null;
    root.replaceChildren(
      h('div', { class: 'page-head' }, h('h1', null, t.name), h('p', null, `اليوم ${AR(day)} من ${AR(t.days)} — مرحلة ${plan.phase}${left != null ? ` — تبقى ${AR(left)} يوماً على الاختبار` : ''}`)),
      bar(Math.round((day / t.days) * 100)),
      h('small', { class: 'muted' }, `تغطية المنهج: ${AR(pm.covered)} من ${AR(pm.total)} مهارة — الإتقان ${AR(pm.mastery)}٪`),
      h('h2', null, 'مهام اليوم'), ...rows,
      plan.mock ? h('a', { class: 'card', href: '#/exam', style: 'text-decoration:none;color:inherit' }, h('b', null, 'محاكاة اختبار'), h('small', { class: 'muted', style: 'display:block' }, 'جرّب أجواء الاختبار اليوم')) : null,
      h('a', { class: 'btn ghost block', href: '#/mistakes' }, 'راجع أخطاءك'),
      h('small', { class: 'muted' }, `أيام الالتزام: ${AR(d.hit)} من ${AR(d.span)} — تتابع حالي: ${AR(d.streak)} يوماً`));
  });
  return root;
}
