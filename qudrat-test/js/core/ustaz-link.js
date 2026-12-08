/**
 * ربط الخطأ بشرح الأستاذ: يقترح فيديوهات وحدة السؤال (بحسب المهارة ثم الموضوع).
 * الاختيار ثابت لكل سؤال، ويقدّم الفيديوهات التي لم تُشاهد بعد.
 * ARAFAT ALRAJHI © 2026
 */
import { getUnits, loadShipped } from '../store/ustaz.js';
import { unitOpen } from './trial.js';
import { videosOf } from '../views/student/unit.js';

const hash = (s) => { let x = 0; for (const c of String(s)) x = (x * 31 + c.charCodeAt(0)) >>> 0; return x; };
const seen = () => { try { return Object.keys(JSON.parse(localStorage.getItem('qd1:vpos')) || {}); } catch { return []; } };

// تشابه بسيط بين نص السؤال وعنوان الفيديو (كلمات مشتركة بعد إزالة ال التعريف)
const toks = (t) => new Set(String(t || '').replace(/<[^>]*>/g, ' ').replace(/[\u064B-\u0652]/g, '').split(/[^\u0621-\u064Aa-zA-Z]+/).map((w) => w.replace(/^(ال|وال|بال|لل)/, '')).filter((w) => w.length > 2));
const sim = (q, v) => { const a = toks(`${q.stem || ''} ${q.passage || ''}`), b = toks(String(v.title || '').replace(/^حل السؤال\s*[\d٠-٩]+\s*—?/, '')); let n = 0; b.forEach((w) => { if (a.has(w)) n++; }); return n; };

export async function ustazFor(q, max = 3) {
  try {
    const d = await getUnits(); await loadShipped();
    const entries = Object.entries(d.units || {});
    const unit = entries.find(([, u]) => u.skill && u.skill === q.skill) || entries.find(([, u]) => u.topic && u.topic === q.topic);
    if (!unit || !unitOpen(unit[0])) return null;
    const all = videosOf(unit[0]); if (!all.length) return null;
    const watched = new Set(seen());
    const ordered = [...all].sort((a, b) => (sim(q, b) - sim(q, a)) || (hash(q.id + a.id) - hash(q.id + b.id)));
    // لا نعرض فيديو على أنه «حلّ هذا السؤال» إلا إن تشابه عنوانه فعلاً مع نص السؤال (كلمتان مشتركتان على الأقل)
    const matched = ordered.filter((v) => sim(q, v) >= 2).slice(0, max);
    const pick = matched;
    return { unit: unit[0], title: unit[1].title, videos: pick, matched: pick.length > 0, total: all.length };
  } catch { return null; }
}
