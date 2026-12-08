/**
 * شرائط صغيرة للرئيسية: مراجعة الأخطاء المستحقة اليوم، وسطر تحفيز (استمرارية + دقة هذا الأسبوع).
 * ARAFAT ALRAJHI © 2026
 */
import { h } from '../../core/dom.js';
import { repo } from '../../store/repo.js';
import { topicInPart } from '../../store/part.js';
import * as eng from '../../engine/engine.js';

const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);

/** «لديك N أخطاء للمراجعة اليوم» ← جلسة مراجعة مبنية من المستحق فقط. */
export function reviewStrip(part) {
  const n = eng.dueCount(part);
  if (!n) return null;
  const word = n === 1 ? 'لديك سؤال واحد للمراجعة اليوم' : n === 2 ? 'لديك سؤالان للمراجعة اليوم' : n <= 10 ? `لديك ${AR(n)} أسئلة للمراجعة اليوم` : `لديك ${AR(n)} سؤالاً للمراجعة اليوم`;
  return h('a', { class: 'card row between review-strip', href: `#/practice?mode=daily&kind=due&part=${part}&k=${Date.now()}`, style: 'text-decoration:none;color:inherit;align-items:center' },
    h('span', null, h('b', null, word), h('small', { class: 'muted', style: 'display:block' }, 'مراجعة قصيرة تثبّت ما أخطأتَ فيه')),
    h('span', { class: 'btn sm primary' }, 'راجع الآن'));
}

/** دقتك هذا الأسبوع مقارنةً بالأسبوع الماضي. */
export function weekDelta(part) {
  const now = Date.now(), W = 7 * 864e5;
  const at = repo.attempts().filter((a) => topicInPart(a.topic, part));
  const acc = (arr) => (arr.length >= 5 ? Math.round((arr.filter((a) => a.correct).length / arr.length) * 100) : null);
  const cur = acc(at.filter((a) => now - a.at < W)), prev = acc(at.filter((a) => now - a.at >= W && now - a.at < 2 * W));
  return { cur, prev, delta: cur != null && prev != null ? cur - prev : null };
}
export function motivationLine(part) {
  const streak = eng.engineState().streak || 0, w = weekDelta(part);
  if (!streak && w.cur == null) return null;
  const bits = [];
  if (streak) bits.push(`${AR(streak)} ${streak === 1 ? 'يوم' : streak === 2 ? 'يومان' : streak <= 10 ? 'أيام' : 'يوماً'} من الاستمرار`);
  if (w.cur != null) bits.push(w.delta == null ? `دقتك هذا الأسبوع ${AR(w.cur)}٪` : w.delta === 0 ? `دقتك هذا الأسبوع ${AR(w.cur)}٪ كالأسبوع الماضي` : `دقتك هذا الأسبوع ${AR(w.cur)}٪، ${w.delta > 0 ? 'أعلى' : 'أقل'} بـ${AR(Math.abs(w.delta))} من الأسبوع الماضي`);
  return h('p', { class: 'muted small', style: 'margin:0' }, bits.join(' — '));
}
