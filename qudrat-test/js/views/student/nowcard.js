/**
 * «ماذا أفعل الآن؟»: خطوة واحدة واضحة بحسب حال الطالب.
 * أقل من ١٠ محاولات: اختبار تشخيصي قصير. بعدها: أضعف موضوع (مع فيديو الأستاذ إن وُجد)، ثم أخطاؤه المستحقة.
 * ARAFAT ALRAJHI © 2026
 */
import { h } from '../../core/dom.js';
import { icon } from '../../core/icons.js';
import { repo } from '../../store/repo.js';
import { topicTitle } from '../../data/taxonomy.js';
import * as eng from '../../engine/engine.js';
import { ustazFor } from '../../core/ustaz-link.js';
import { getPart, topicInPart } from '../../store/part.js';
import * as dg from '../../engine/diagnostic.js';

const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);

export function nowCard() {
  const part = getPart(), n = repo.attempts().filter((a) => topicInPart(a.topic, part)).length, hasDiag = !!dg.getResult(part);
  const box = h('section', { class: 'card stack now-card', 'aria-label': 'ماذا أفعل الآن' });
  const redo = () => (hasDiag && dg.isStale(part) ? h('a', { class: 'btn sm ghost block', href: '#/diagnostic?redo=1' }, 'أعد التشخيص') : null);
  const put = (title, why, href, label, extra) => box.replaceChildren(
    h('b', null, 'ماذا أفعل الآن؟'), h('div', { class: 'now-t' }, title), h('small', { class: 'muted' }, why),
    h('a', { class: 'btn primary block', href }, label), extra || null, redo());
  if (!hasDiag && n < 10) {
    const live = dg.getLive(part);
    put(live ? 'أكمل الاختبار التشخيصي' : 'اختبار تشخيصي', 'ثمانية عشر سؤالاً موزّعة على مهارات القسم، نعرف منها مستواك ونرتّب لك التدريب.', '#/diagnostic', live ? 'تابع التشخيص' : 'ابدأ التشخيص');
    return box;
  }
  const diagLink = hasDiag ? null : h('a', { class: 'btn sm ghost block', href: '#/diagnostic' }, 'اختبار تشخيصي لهذا القسم');
  const st = repo.topicStats();
  const weak = Object.entries(st).filter(([k, t]) => t.n >= 3 && topicInPart(k, part)).sort((a, b) => a[1].acc - b[1].acc)[0];
  const due = eng.dueCount(part);
  if (weak && weak[1].acc < 70) {
    const [topic, t] = weak;
    put(`قوِّ «${topicTitle(topic)}»`, `نسبة نجاحك الأخيرة فيه ${AR(t.acc)}٪ — هذا أسرع موضع لرفع درجتك.`, `#/practice?mode=topic&topic=${topic}&k=${Date.now()}`, 'تدرّب عليه الآن', diagLink);
    ustazFor({ id: 'now', topic }, 1).then((u) => { if (u && u.unit) box.append(h('a', { class: 'btn ghost block', href: `#/unit/${u.unit}` }, h('span', { class: 'ic-film', 'aria-hidden': 'true', html: icon('film') }), ' شاهد شرح الأستاذ أولاً')); });
    return box;
  }
  if (due) { put('راجع أخطاءك', `عندك ${AR(due)} خطأً حان وقت مراجعته.`, `#/practice?mode=daily&kind=due&part=${part}&k=${Date.now()}`, 'راجع الآن', diagLink); return box; }
  put('واصل جولة اليوم', 'أنت بحال جيدة. أكمل خطتك لتثبّت المستوى.', '#/practice?mode=quick', 'جولة جديدة', diagLink);
  return box;
}
