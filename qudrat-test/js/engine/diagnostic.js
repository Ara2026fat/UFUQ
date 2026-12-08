/**
 * الاختبار التشخيصي: ١٨ سؤالاً موزّعة على مهارات القسم (كمي أو لفظي) بصعوبة متوسطة،
 * تُحسب نتيجته مرة لكل قسم وتُحفظ تحت مفتاح خاص بالقسم. لا يمسّ حالة المحرّك إلا عبر eng.record.
 * ARAFAT ALRAJHI © 2026
 */
import { storage } from '../store/storage.js';
import { repo } from '../store/repo.js';
import * as eng from './engine.js';

export const DIAG_SIZE = 18;
export const DIAG_STALE_DAYS = 30;
const DAY = 86400000;
const key = (part) => `diag_${part}`;
const liveKey = (part) => `diag_live_${part}`;

/** أُسَر المهارات الكمية لعرض أشرطة واضحة (سؤال أو اثنان لكل مهارة لا يكفيان لشريط لكل مهارة). اللفظي: لكل مهارة شريطها. */
const FAM = [
  ['num', 'الأعداد والحساب', ['arith', 'div', 'dec', 'frac', 'roots', 'pow', 'conv', 'ratios', 'percent']],
  ['alg', 'الجبر والمعادلات', ['eq', 'algebra']],
  ['app', 'النسب والتطبيقات', ['pct', 'ratio', 'speed', 'avg', 'proportion', 'averages']],
  ['geo', 'الهندسة', ['angles', 'quad', 'area', 'circle', 'parallel', 'solid', 'geom', 'geometry', 'clock']],
  ['cnt', 'العدّ والبيانات والتفكير', ['seq', 'count', 'prob', 'strat', 'sequences', 'probability', 'comparisons', 'cmp', 'data', 'data_read']],
];
export function familyOf(skillId, part) {
  if (part === 'verbal') return { id: skillId, name: eng.skillInfo(skillId).name };
  const f = FAM.find(([, , ids]) => ids.includes(skillId));
  return f ? { id: f[0], name: f[1] } : { id: 'oth', name: 'مهارات أخرى' };
}

const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const diffOf = (q) => q.d5 || ({ 1: 2, 2: 3, 3: 4 }[q.difficulty] || 3);

/** يبني الأسئلة: يوزّع المهارات على الأُسَر بالتناوب، ويأخذ سؤالاً أو أكثر لكل مهارة. يتطلّب تحميل البنوك والرسم. */
export function buildDiagnostic(part, size = DIAG_SIZE) {
  const st = eng.state();
  const skills = eng.skillsWithContent().filter((id) => eng.partOf(id) === part);
  const pool = {};
  repo.practiceQuestions().filter((q) => q.status !== 'review').forEach((q) => { const id = eng.skillOf(q); if (skills.includes(id)) (pool[id] ||= []).push(q); });
  const ids = Object.keys(pool);
  if (!ids.length) return [];
  const per = ids.length <= 9 ? Math.ceil(size / ids.length) : 1;
  const nSkills = Math.min(ids.length, Math.ceil(size / per));
  const fams = {};
  shuffle(ids).forEach((id) => (fams[familyOf(id, part).id] ||= []).push(id));
  const order = [], lists = Object.values(fams);
  while (order.length < nSkills && lists.some((l) => l.length)) for (const l of lists) { if (l.length && order.length < nSkills) order.push(l.shift()); }
  const out = [], used = new Set();
  const want = [3, 2, 4, 3, 2];
  for (const id of order) {
    const L = pool[id];
    const fresh = (q) => (st.asked[q.id] == null ? 0 : 1);
    const pick = (d, only) => shuffle(L.filter((q) => !used.has(q.id) && (!only || only(q)))).sort((a, b) => fresh(a) - fresh(b) || Math.abs(diffOf(a) - d) - Math.abs(diffOf(b) - d))[0];
    const got = [];
    if (per > 1 && L.some((q) => q.passage)) {                // قطع القراءة: أسئلة القطعة الواحدة معاً
      const byP = {}; L.filter((q) => q.passage && !used.has(q.id)).forEach((q) => (byP[q.passage] ||= []).push(q));
      const cand = Object.values(byP).filter((g) => g.length >= per);
      if (cand.length) shuffle(cand)[0].slice(0, per).forEach((q) => got.push(q));
    }
    for (let i = 0; got.length < per && i < 6; i++) { const q = pick(want[got.length % want.length], (x) => !got.includes(x)); if (!q) break; got.push(q); }
    got.forEach((q) => { used.add(q.id); out.push(q); });
  }
  const groups = [], seen = new Map();
  out.forEach((q) => { if (!q.passage) return groups.push([q]); if (seen.has(q.passage)) seen.get(q.passage).push(q); else { const g = [q]; seen.set(q.passage, g); groups.push(g); } });
  return shuffle(groups).flat().slice(0, size);
}

/** يحسب النتيجة من صفوف {q, picked}. */
export function scoreDiagnostic(part, rows) {
  const skills = {}, fams = {};
  rows.forEach(({ q, picked }) => {
    const id = eng.skillOf(q), ok = picked === q.answer, f = familyOf(id, part);
    const s = (skills[id] ||= { n: 0, ok: 0, name: eng.skillInfo(id).name }); s.n++; if (ok) s.ok++;
    const g = (fams[f.id] ||= { n: 0, ok: 0, name: f.name }); g.n++; if (ok) g.ok++;
  });
  const n = rows.length, ok = rows.filter((r) => r.picked === r.q.answer).length, pct = n ? Math.round((ok / n) * 100) : 0;
  const weak = Object.entries(skills).filter(([, v]) => v.ok < v.n).sort((a, b) => a[1].ok / a[1].n - b[1].ok / b[1].n || b[1].n - a[1].n)
    .slice(0, 3).map(([id, v]) => ({ id, name: v.name, ok: v.ok, n: v.n }));
  return { at: Date.now(), part, n, ok, pct, level: levelOf(pct), skills, fams, weak };
}
export const levelOf = (pct) => (pct >= 80 ? 'متقدّم' : pct >= 60 ? 'جيّد' : pct >= 40 ? 'متوسّط' : 'مبتدئ');
export const bandOf = (pct) => (pct >= 75 ? 'strong' : pct >= 50 ? 'medium' : 'weak');
export const BAND_WORD = { strong: 'قوية', medium: 'متوسطة', weak: 'تحتاج عملاً' };

export const getResult = (part) => storage.get(key(part), null);
export const saveResult = (part, r) => { storage.set(key(part), r); storage.remove(liveKey(part)); };
export const ageDays = (part) => { const r = getResult(part); return r ? Math.floor((Date.now() - r.at) / DAY) : null; };
export const isStale = (part) => { const a = ageDays(part); return a != null && a > DIAG_STALE_DAYS; };
export const getLive = (part) => storage.get(liveKey(part), null);
export const setLive = (part, v) => (v ? storage.set(liveKey(part), v) : storage.remove(liveKey(part)));
