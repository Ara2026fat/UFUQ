import { h } from '../../core/dom.js';
import { supervisedBy } from '../../core/brand.js';
import { icon } from '../../core/icons.js';
import { isStaff } from '../../core/staff.js';

const T = [
  ['#/courses', 'book', 'الدورات', 'اختر ما يناسبك', 2],
  ['#/weekly', 'chart', 'تقريري الأسبوعي', 'أرقامي هذا الأسبوع', 3],
  ['#/parent', 'users', 'تقرير وليّ الأمر', 'للمشاركة', 5],
  ['#/settings', 'sliders', 'الإعدادات', 'المظهر والجولات', 7],
  ['#/intro', 'video', 'فيديو تعريفي', 'شاهد جولة قصيرة في قسمك', 6],
  ['#/help', 'book', 'المساعدة', 'كيف أستخدم أفق', 1],
];
export function moreView() {
  const ico = (n) => { const e = h('span', { class: 'ic' }); e.innerHTML = icon(n); return e; };
  return h('div', { class: 'fit more-fit' },
    h('div', { class: 'page-head' }, h('h1', null, 'المزيد'), h('p', null, 'الدورات والتقارير والإعدادات والمساعدة.')),
    h('div', { class: 'qgrid' }, T.map(([to, ic, l, s, c]) => h('a', { class: `qt c${c}`, href: to }, ico(ic), h('b', null, l), h('small', null, s)))),
    h('section', { class: 'ad-card' },
      h('button', { class: 'btn primary block', type: 'button', onClick: async () => {
        const data = { title: 'أفق للقدرات — كمي ولفظي', text: 'منصة أفق لتعلّم القدرات كمي ولفظي ' + supervisedBy() + '', url: location.origin + location.pathname };
        try { if (navigator.share) { await navigator.share(data); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
        try { await navigator.clipboard.writeText(data.url); alert('تم نسخ رابط التطبيق'); } catch (e) { /* */ }
      } }, 'شارك أفق مع أصدقائك')),
    h('div', { class: 'foot-links' }, h('a', { href: '#/privacy' }, 'الخصوصية'), h('a', { href: '#/terms' }, 'الشروط')));
}
