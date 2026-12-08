/**
 * الاختبار التشخيصي (مرة لكل قسم) وشاشة نتيجته: المستوى، شريط لكل مجال، أضعف ٣ مهارات بزر تدرّب، وخطة يومية مقترحة.
 * المسار: #/diagnostic (يبدأ إن لم يوجد تشخيص) و#/diagnostic?redo=1 (إعادة بعد ٣٠ يوماً أو بطلب الطالب).
 * ARAFAT ALRAJHI © 2026
 */
import { h } from '../../core/dom.js';
import { repo } from '../../store/repo.js';
import { getPart, PARTS } from '../../store/part.js';
import { loadAllBanks } from '../../store/bank.js';
import { QuestionCard } from '../../components/question.js';
import * as eng from '../../engine/engine.js';
import * as jr from '../../store/journey.js';
import * as dg from '../../engine/diagnostic.js';
import { ob, pendingSecs } from '../../store/onboard.js';
import { setPart, markPartChosen } from '../../store/part.js';
import { go } from '../../core/router.js';

const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);

export function diagnosticView(ctx) {
  const part = getPart();
  const root = h('div', { class: 'stack' }, h('p', { class: 'muted' }, 'جارٍ التحميل…'));
  const q = (ctx && ctx.query) || {};
  loadAllBanks().then(() => eng.loadGraph()).then(() => { eng.state(); route(); });

  function route() {
    const res = dg.getResult(part), live = dg.getLive(part);
    if (live && live.ids && live.ids.length) return run(live.ids.map((id) => repo.get(id)).filter(Boolean), live.answers || {}, live.idx || 0);
    if (res && !q.redo) return result(res);
    return intro(!!res);
  }

  function intro(again) {
    root.replaceChildren(
      h('div', { class: 'page-head' }, h('h1', null, `التشخيص — ${PARTS[part]}`), h('p', null, 'ثمانية عشر سؤالاً موزّعة على مهارات القسم، لنعرف أين تقف ونرتّب لك التدريب.')),
      h('section', { class: 'card stack' },
        h('ul', { class: 'ex-rules' },
          h('li', null, 'لا شرح ولا تصحيح أثناء الأسئلة؛ تظهر نتيجتك كاملة في النهاية.'),
          h('li', null, 'لا وقت محدد، لكن لا تطل التفكير: خذ نحو دقيقة للسؤال.'),
          h('li', null, 'إذا لم تعرف الإجابة فخمّن ولا تتركها، فالتخمين لا يُحسب عليك.'),
          h('li', null, 'ما أخطأتَ فيه يدخل جدول مراجعتك ويعود إليك في موعده.')),
        h('button', { class: 'btn primary block', type: 'button', onClick: () => begin(again) }, 'ابدأ التشخيص'),
        h('a', { class: 'btn ghost block', href: '#/' }, 'ليس الآن')));
  }

  function begin() {
    const items = dg.buildDiagnostic(part);
    if (items.length < 6) { root.replaceChildren(h('div', { class: 'empty' }, h('h2', null, 'لا أسئلة كافية للتشخيص'), h('p', { class: 'muted' }, 'تعذّر تحميل بنك الأسئلة. تحقّق من الاتصال ثم أعد المحاولة.'), h('a', { class: 'btn primary', href: '#/' }, 'الرئيسية'))); return; }
    dg.setLive(part, { ids: items.map((x) => x.id), answers: {}, idx: 0, t0: Date.now() });
    run(items, {}, 0);
  }

  function run(items, answers, idx) {
    const total = items.length, cur = items[idx];
    const card = QuestionCard(cur, { onPick: (i) => { answers[cur.id] = i; save(); mark(); nextBtn.disabled = false; } });
    const mark = () => card.el.querySelectorAll('.opt').forEach((b, i) => b.classList.toggle('picked', answers[cur.id] === i));
    const save = () => dg.setLive(part, { ids: items.map((x) => x.id), answers, idx, t0: (dg.getLive(part) || {}).t0 || Date.now() });
    const last = idx === total - 1;
    const nextBtn = h('button', { class: 'btn primary block', type: 'button', disabled: answers[cur.id] == null || null, onClick: () => { if (answers[cur.id] == null) return; if (last) finish(items, answers); else { save(); const l = dg.getLive(part); dg.setLive(part, { ...l, idx: idx + 1 }); run(items, answers, idx + 1); } } }, last ? 'إنهاء وعرض النتيجة' : 'التالي');
    mark();
    root.replaceChildren(
      h('div', { class: 'progress' },
        h('a', { class: 'x', href: '#/', 'aria-label': 'خروج' }, '×'),
        h('div', { class: 'bar', role: 'progressbar', 'aria-valuenow': String(idx), 'aria-valuemax': String(total) }, h('i', { style: `width:${(idx / total) * 100}%` })),
        h('small', { class: 'muted' }, `${AR(idx + 1)} من ${AR(total)}`)),
      h('div', { class: 'card stack' }, card.el),
      nextBtn,
      h('small', { class: 'muted' }, 'تستطيع الخروج وستكمل من حيث توقفت.'));
    scrollTo(0, 0);
  }

  function finish(items, answers) {
    const rows = items.map((x) => ({ q: x, picked: answers[x.id] ?? null }));
    rows.forEach(({ q: x, picked }) => {
      if (picked == null) return;
      const ok = picked === x.answer;
      eng.record(x, ok, { picked, ms: 0 });
      repo.recordAttempt({ qid: x.id, topic: x.topic, choice: picked, correct: ok, ms: 0, mode: 'diag' });
    });
    const res = dg.scoreDiagnostic(part, rows);
    dg.saveResult(part, res);
    try { jr.markActive(); } catch (e) { /* */ }
    result(res);
  }

  /** أثناء بداية الطالب الجديد: الانتقال الإلزامي للقسم التالي، أو إنهاء البداية. */
  function obNext() {
    const o = ob();
    if (!(o.secs || []).length) return null;
    const p = pendingSecs();
    if (p.length) return h('button', { class: 'btn primary block', type: 'button', onClick: () => { setPart(p[0]); markPartChosen(); go('/diagnostic?k=' + Date.now()); } }, `ابدأ اختبار ${PARTS[p[0]]} (يُكمل خطتك)`);
    return null;
  }

  function result(res) {
    const fams = Object.entries(res.fams).map(([id, v]) => ({ id, ...v, pct: Math.round((v.ok / v.n) * 100) })).sort((a, b) => a.pct - b.pct);
    const BAND_CLR = { strong: 'var(--teal,#0F6B78)', medium: 'var(--gold,#C9921A)', weak: '#C0392B' };
    const bar = (f) => { const b = dg.bandOf(f.pct); return h('div', { class: 'stack', style: 'gap:4px' },
      h('div', { class: 'row between small' }, h('span', null, f.name), h('b', { style: `color:${BAND_CLR[b]}` }, `${dg.BAND_WORD[b]} — ${AR(f.ok)} من ${AR(f.n)}`)),
      h('div', { class: 'bar' }, h('i', { style: `width:${Math.max(4, f.pct)}%;background:${BAND_CLR[b]} !important;box-shadow:none` }))); };
    const href = (id) => `#/practice?mode=daily&skill=${encodeURIComponent(id)}&part=${part}&k=${Date.now()}`;
    const weak = res.weak || [];
    const due = eng.dueCount(part);
    const plan = [];
    if (weak[0]) plan.push([`١٢ دقيقة: جولة في «${weak[0].name}»`, href(weak[0].id), 'ابدأ']);
    if (weak[1]) plan.push([`٨ دقائق، كل يومين: «${weak[1].name}»`, href(weak[1].id), 'ابدأ']);
    plan.push([due ? `٥ دقائق: مراجعة ${AR(due)} خطأ مستحق` : '٥ دقائق: مراجعة أخطاء اليوم عند وجودها', due ? `#/practice?mode=daily&kind=due&part=${part}&k=${Date.now()}` : '#/mistakes', due ? 'راجع' : 'أخطائي']);
    plan.push(['مرة كل أسبوع: محاكاة قصيرة لقياس الإيقاع', '#/exam', 'المحاكاة']);
    const stale = dg.isStale(part);
    root.replaceChildren(
      h('div', { class: 'page-head' }, h('h1', null, `نتيجة التشخيص — ${PARTS[part]}`), h('p', null, `${AR(new Date(res.at).getDate())}/${AR(new Date(res.at).getMonth() + 1)}/${AR(new Date(res.at).getFullYear())}`)),
      h('section', { class: 'card stack', style: 'text-align:center' },
        h('small', { class: 'muted' }, 'مستواك الآن'),
        h('h2', { style: 'margin:0;font-size:1.9rem' }, res.level),
        h('p', { class: 'muted', style: 'margin:0' }, `أجبتَ صحيحاً عن ${AR(res.ok)} من ${AR(res.n)} (${AR(res.pct)}٪). هذه صورة البداية، وستتحسّن مع التدريب.`)),
      obNext(),
      h('section', { class: 'card stack' }, h('h3', { style: 'margin:0' }, 'مهاراتك'), ...fams.map(bar)),
      h('section', { class: 'card stack' }, h('h3', { style: 'margin:0' }, 'ابدأ من هنا'),
        weak.length ? weak.map((w) => h('div', { class: 'row between' }, h('span', null, h('b', null, w.name), h('small', { class: 'muted' }, ` — ${AR(w.ok)} من ${AR(w.n)}`)), h('a', { class: 'btn sm primary', href: href(w.id) }, 'تدرّب')))
          : h('p', { class: 'muted', style: 'margin:0' }, 'لم تخطئ في أي مهارة. ثبّت مستواك بمحاكاة وجولات يومية.')),
      h('section', { class: 'card stack' }, h('h3', { style: 'margin:0' }, 'خطتك اليومية المقترحة'),
        ...plan.map(([t, to, lab]) => h('div', { class: 'row between' }, h('span', { class: 'small' }, t), h('a', { class: 'btn sm ghost', href: to }, lab)))),
      h('div', { class: 'row' },
        h('a', { class: 'btn primary', href: '#/' }, 'إلى الرئيسية'),
        h('a', { class: 'btn', href: '#/progress' }, 'تقدّمي'),
        stale ? h('a', { class: 'btn ghost', href: '#/diagnostic?redo=1' }, 'أعد التشخيص') : null),
      stale ? null : h('small', { class: 'muted' }, `يمكن إعادة التشخيص بعد ${AR(dg.DIAG_STALE_DAYS)} يوماً من أول مرة.`));
  }
  return root;
}
