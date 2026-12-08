/**
 * مسار الدورة الخاصة: يغطي المنهج كله (١٦ مهارة: ١٠ كمي و٦ لفظي) على ٤٥–٦٠ يوماً.
 * تأسيس: مهارتان جديدتان كل يوم (كمي + لفظي) مع مراجعة لما سبق، ثم تثبيت يركّز على الأضعف، ثم محاكاة.
 * ARAFAT ALRAJHI © 2026
 */
export const SKILLS = {
  ratios: ['النسب', 'quant', 'ratio'], percent: ['النسب المئوية', 'quant', 'pct'], proportion: ['التناسب', 'quant', 'ratio'],
  comparisons: ['المقارنات', 'quant', 'cmp'], averages: ['المعدلات', 'quant', 'avg'], algebra: ['الجبر والمعادلات', 'quant', 'eq'],
  geometry: ['الهندسة', 'quant', 'geom'], probability: ['الاحتمالات', 'quant', 'prob'], sequences: ['المتتابعات والأنماط', 'quant', 'seq'],
  data_read: ['تحليل الجداول والرسوم', 'quant', 'data'],
  completion: ['إكمال الجمل', 'verbal', 'v_completion'], analogy: ['التناظر اللفظي', 'verbal', 'v_analogy'], odd_one: ['المفردة الشاذة', 'verbal', 'v_odd'],
  association: ['الارتباط والاختلاف', 'verbal', 'v_assoc'], context_error: ['الخطأ السياقي', 'verbal', 'v_context'], reading: ['استيعاب المقروء', 'verbal', 'v_reading'],
};
export const QUANT_SK = ['ratios', 'percent', 'proportion', 'comparisons', 'averages', 'algebra', 'geometry', 'probability', 'sequences', 'data_read'];
export const VERBAL_SK = ['completion', 'analogy', 'odd_one', 'association', 'context_error', 'reading'];
export const skName = (k) => (SKILLS[k] ? SKILLS[k][0] : k);
export const skTopic = (k) => (SKILLS[k] ? SKILLS[k][2] : null);

/** نوافذ التعلّم: كل مهارة كمية تأخذ Lq يوماً، وكل لفظية Lv يوماً، خلال ٦٠٪ من مدة الدورة. */
export function windows(t) {
  const learn = Math.round(t.days * 0.6);
  const Lq = Math.max(1, Math.floor(learn / QUANT_SK.length)), Lv = Math.max(1, Math.floor(learn / VERBAL_SK.length));
  const win = {};
  QUANT_SK.forEach((k, i) => { win[k] = { from: i * Lq + 1, to: (i + 1) * Lq }; });
  VERBAL_SK.forEach((k, i) => { win[k] = { from: i * Lv + 1, to: (i + 1) * Lv }; });
  return { win, end: Math.max(QUANT_SK.length * Lq, VERBAL_SK.length * Lv) };
}
/** كم مهارة كان يجب أن تبدأ حتى اليوم d حسب الخطة (للمقارنة بالواقع). */
export const plannedStarted = (t, d) => { const { win } = windows(t); return Object.values(win).filter((w) => w.from <= d).length; };

const lowAcc = (stats) => { const m = {}; (stats || []).forEach((x) => { m[x.skill] = x.rn ? x.rok / x.rn : 0; }); return m; };

/** مهام اليوم d (يبدأ من ١). stats: إحصاءات المهارات من الخادم لتوجيه مرحلة التثبيت. */
export function planForDay(t, d, stats) {
  const vN = Math.round((t.daily * t.verbal_pct) / 100), qN = t.daily - vN;
  const { win, end } = windows(t);
  const tasks = [];
  const phase = d <= end ? 'تأسيس' : d <= t.days - 4 ? 'تثبيت' : 'ختام';
  const mock = d > t.days - 3 || d % 10 === 0;
  const learning = (list, N, kind) => {
    const L = win[list[0]].to - win[list[0]].from + 1, idx = Math.min(list.length - 1, Math.floor((d - 1) / L)), cur = list[idx];
    if (d - 1 < list.length * L && d === win[cur].from) tasks.push({ kind: 'lesson', skill: cur });
    const done = list.slice(0, idx);
    const rev = done.length && N >= 6 ? done[(d + idx) % done.length] : null;
    const nRev = rev ? Math.max(3, Math.round(N * 0.3)) : 0;
    tasks.push({ kind, skill: cur, n: N - nRev, role: 'new' });
    if (rev) tasks.push({ kind, skill: rev, n: nRev, role: 'review' });
  };
  const consolidate = (list, N, kind) => {
    const acc = lowAcc(stats);
    const order = [...list].sort((a, b) => ((acc[a] ?? 0) - (acc[b] ?? 0)) || (list.indexOf(a) - list.indexOf(b)));
    const pool = Math.ceil(order.length * 0.6), a = order[d % pool], b = order[(d + 1) % pool];
    const n1 = Math.ceil(N / 2), n2 = N - n1;
    tasks.push({ kind, skill: a, n: n1, role: 'weak' }); if (n2 && b !== a) tasks.push({ kind, skill: b, n: n2, role: 'weak' }); else if (n2) tasks[tasks.length - 1].n += n2;
  };
  const run = (list, N, kind) => (d <= list.length * win[list[0]].to ? learning(list, N, kind) : consolidate(list, N, kind));
  run(VERBAL_SK, vN, 'verbal'); run(QUANT_SK, qN, 'quant');
  return { tasks, phase, mock };
}
export const practiceHref = (task) => (task.kind === 'lesson' ? `#/uf/${task.skill}` : `#/practice?sk=${task.skill}&n=${task.n}`);

/** حالة إتقان مهارة من إحصاءاتها: لم تبدأ / بدأ / قيد التعلّم / متقدّم / متقن. */
export function skillState(x) {
  const n = x ? x.n : 0, acc = x && x.rn ? x.rok / x.rn : 0;
  if (!n) return { id: 'none', label: 'لم تبدأ', w: 0 };
  if (n >= 15 && acc >= 0.8) return { id: 'mastered', label: 'متقن', w: 1 };
  if (n >= 8 && acc >= 0.65) return { id: 'advancing', label: 'متقدّم', w: 0.65 };
  if (n >= 5) return { id: 'learning', label: 'قيد التعلّم', w: 0.35 };
  return { id: 'started', label: 'بدأ', w: 0.15 };
}
/** مقياس التقدم الكلي: تغطية المنهج (مهارات بدأت ≥٥ أسئلة) والإتقان (متوسط أوزان الحالات). */
export function progressMeter(stats) {
  const by = {}; (stats || []).forEach((x) => { by[x.skill] = x; });
  const ids = [...QUANT_SK, ...VERBAL_SK];
  const st = ids.map((k) => ({ skill: k, x: by[k] || null, s: skillState(by[k]) }));
  const covered = st.filter((r) => r.x && r.x.n >= 5).length;
  const mastery = Math.round((100 * st.reduce((a, r) => a + r.s.w, 0)) / ids.length);
  const part = (list) => { const rows = st.filter((r) => list.includes(r.skill)); return { covered: rows.filter((r) => r.x && r.x.n >= 5).length, total: rows.length, mastery: Math.round((100 * rows.reduce((a, r) => a + r.s.w, 0)) / rows.length) }; };
  return { st, covered, total: ids.length, mastery, quant: part(QUANT_SK), verbal: part(VERBAL_SK) };
}
