/**
 * «نقاط ضعفي»: أضعف المهارات بدقتها وزر تدرّب بضغطة، وعادات الخطأ بلغة بسيطة.
 * ARAFAT ALRAJHI © 2026
 */
import { h } from '../../core/dom.js';
import * as eng from '../../engine/engine.js';

const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);

export async function weakCard(part) {
  await Promise.all([eng.loadGraph(), eng.loadErrFam()]);
  const weak = eng.weakSkills(part, 4), habits = eng.topHabits(2);
  return h('section', { class: 'dcard weak stack' }, h('h3', null, 'نقاط ضعفي'),
    weak.length
      ? weak.map((x) => h('div', { class: 'stack', style: 'gap:4px' },
        h('div', { class: 'row between' },
          h('span', null, h('b', null, x.name), h('small', { class: 'muted' }, ` — دقتك ${AR(x.acc)}٪ في آخر ${AR(x.n)} إجابة`)),
          h('a', { class: 'btn sm primary', href: `#/practice?mode=daily&skill=${encodeURIComponent(x.id)}&part=${part}&k=${Date.now()}` }, 'تدرّب')),
        h('div', { class: `bar ${x.acc < 50 ? 'warn' : ''}` }, h('i', { style: `width:${Math.max(4, x.acc)}%` }))))
      : h('p', { class: 'muted small hz-empty', style: 'margin:0' }, 'لا نقاط ضعف واضحة بعد. أجب عن بضعة أسئلة في كل مهارة لتظهر هنا أضعفها.'),
    habits.length ? h('div', { class: 'stack', style: 'gap:6px;border-top:1px solid rgba(20,35,74,.1);padding-top:10px' },
      h('b', null, 'عادات تتكرر في أخطائك'),
      ...habits.map((f) => h('div', null, h('b', { class: 'small' }, f.t), h('p', { class: 'muted small', style: 'margin:2px 0 0' }, f.w)))) : null);
}
