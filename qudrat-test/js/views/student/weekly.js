/** تقريري الأسبوعي: للطالب نفسه، من محاولاته الفعلية في آخر ٧ أيام مقارنةً بالأسبوع الذي قبله. ARAFAT ALRAJHI © 2026 */
import { h, toast } from '../../core/dom.js';
import { repo } from '../../store/repo.js';
import { getPart, topicInPart, PARTS } from '../../store/part.js';
import { topicTitle } from '../../data/taxonomy.js';

const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const DAYS = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
const DAY = 864e5;
const dayKey = (t) => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; };
const pct = (ok, n) => (n ? Math.round((ok / n) * 100) : null);
const secs = (ms) => { const s = Math.round(ms / 1000); return s < 60 ? `${AR(s)} ث` : `${AR(Math.floor(s / 60))} د ${AR(s % 60)} ث`; };
const css = `.wk-t{display:grid;grid-template-columns:1fr 1fr;gap:10px}.wk-t .tile{padding:12px;align-items:center;text-align:center}.wk-t .tile b{font-size:1.5rem}
.wk-d{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;align-items:end;height:110px}.wk-d div{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:4px;height:100%;font-size:.75rem}
.wk-d .bar{display:block;width:100%;max-width:30px;border-radius:8px 8px 3px 3px;background:var(--line,#dde)}.wk-d .bar.on{background:#2B5FC7}`;

export function weeklyData(now = Date.now()) {
  const all = repo.attempts().filter((a) => topicInPart(a.topic));
  const t7 = now - 7 * DAY, t14 = now - 14 * DAY;
  const cur = all.filter((a) => a.at > t7), prev = all.filter((a) => a.at > t14 && a.at <= t7);
  const ok = cur.filter((a) => a.correct).length, okP = prev.filter((a) => a.correct).length;
  const timed = cur.filter((a) => a.ms >= 1000 && a.ms <= 300000);
  const days = [...Array(7)].map((_, i) => { const d = new Date(now - (6 - i) * DAY), k = dayKey(d); return { name: DAYS[d.getDay()], n: cur.filter((a) => dayKey(a.at) === k).length }; });
  const by = {};
  cur.forEach((a) => { const o = (by[a.topic] ||= { n: 0, ok: 0 }); o.n++; if (a.correct) o.ok++; });
  const topics = Object.entries(by).filter(([, o]) => o.n >= 3).map(([t, o]) => ({ t, n: o.n, acc: pct(o.ok, o.n) })).sort((a, b) => b.acc - a.acc);
  return { n: cur.length, nPrev: prev.length, ok, acc: pct(ok, cur.length), accPrev: pct(okP, prev.length), days, active: days.filter((d) => d.n).length,
    avgMs: timed.length ? timed.reduce((s, a) => s + a.ms, 0) / timed.length : null, best: topics[0] || null, weak: topics.length > 1 ? topics[topics.length - 1] : null,
    open: repo.mistakes().filter((m) => topicInPart(m.q.topic)).length };
}

export function weeklyView() {
  const D = weeklyData(), part = PARTS[getPart()];
  const tile = (v, l, sub) => h('div', { class: 'tile' }, h('b', null, v), h('span', null, l), sub ? h('small', { class: 'muted' }, sub) : null);
  const dn = D.n - D.nPrev, da = D.acc != null && D.accPrev != null ? D.acc - D.accPrev : null;
  const head = h('div', { class: 'page-head' }, h('h1', null, 'تقريري الأسبوعي'), h('p', null, `آخر ٧ أيام في القسم ${part}، من محاولاتك الفعلية.`));
  if (!D.n) return h('div', { class: 'stack' }, h('style', null, css), head,
    h('div', { class: 'card stack' }, h('p', null, 'لا محاولات لك هذا الأسبوع بعد. ابدأ بعشرة أسئلة فقط، وسيظهر تقريرك.'), h('a', { class: 'btn primary', href: '#/practice?mode=quick' }, 'ابدأ تدريباً')));
  const mx = Math.max(1, ...D.days.map((d) => d.n));
  const lines = [
    `أجبتَ عن ${AR(D.n)} سؤالاً` + (D.nPrev ? (dn >= 0 ? ` (${AR(dn)}+ عن الأسبوع الماضي)` : ` (${AR(-dn)} أقل من الأسبوع الماضي)`) : '') + ` بدقة ${AR(D.acc)}٪.`,
    da != null ? (da > 0 ? `دقتك ارتفعت ${AR(da)}٪ عن الأسبوع الماضي، أحسنت.` : da < 0 ? `دقتك أقل بـ ${AR(-da)}٪ من الأسبوع الماضي، وهذا يحدث؛ راجع أخطاءك وتعود.` : 'دقتك ثابتة عن الأسبوع الماضي.') : null,
    D.best ? `أقوى موضوع: ${topicTitle(D.best.t)} (${AR(D.best.acc)}٪).` : null,
    D.weak && D.weak.acc < 100 ? `الأولى بالتدريب: ${topicTitle(D.weak.t)} (${AR(D.weak.acc)}٪).` : null,
  ].filter(Boolean);
  const text = ['تقريري الأسبوعي — أفق قدرات كمي ولفظي', `الأسئلة: ${AR(D.n)} · الدقة: ${AR(D.acc)}٪ · أيام التدريب: ${AR(D.active)} من ٧`].join('\n');
  return h('div', { class: 'stack' }, h('style', null, css), head,
    h('section', { class: 'card stack' }, ...lines.map((l) => h('p', { style: 'margin:0' }, l))),
    h('div', { class: 'wk-t' },
      tile(AR(D.n), 'سؤال', D.nPrev ? `الأسبوع الماضي ${AR(D.nPrev)}` : ''),
      tile(`${AR(D.acc)}٪`, 'الدقة', D.accPrev != null ? `الأسبوع الماضي ${AR(D.accPrev)}٪` : ''),
      tile(`${AR(D.active)} من ٧`, 'أيام التدريب'),
      tile(D.avgMs ? secs(D.avgMs) : '—', 'متوسط زمن السؤال')),
    h('section', { class: 'card stack' }, h('h3', { style: 'margin:0' }, 'نشاطك يوماً بيوم'),
      h('div', { class: 'wk-d', role: 'img', 'aria-label': 'عدد الأسئلة في كل يوم' }, D.days.map((d) => h('div', null, h('small', null, d.n ? AR(d.n) : ''), h('span', { class: d.n ? 'bar on' : 'bar', style: `height:${d.n ? Math.max(8, (d.n / mx) * 70) : 4}px` }), h('small', { class: 'muted' }, d.name))))),
    D.open ? h('a', { class: 'btn block', href: '#/mistakes' }, `راجع أخطاءك المفتوحة (${AR(D.open)})`) : null,
    D.weak && D.weak.acc < 100 ? h('a', { class: 'btn primary block', href: `#/practice?topic=${encodeURIComponent(D.weak.t)}` }, `تدرّب على ${topicTitle(D.weak.t)}`) : h('a', { class: 'btn primary block', href: '#/practice?mode=quick' }, 'تدريب سريع'),
    h('div', { class: 'row' }, h('a', { class: 'btn', href: `https://wa.me/?text=${encodeURIComponent(text)}`, target: '_blank', rel: 'noopener' }, 'شارك بواتساب'),
      h('button', { class: 'btn', type: 'button', onClick: () => navigator.clipboard?.writeText(text).then(() => toast('نُسخ التقرير')) }, 'انسخ')));
}
