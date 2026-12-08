/**
 * اعتماد الأسئلة: اتصال الخادم + طابور قرارات يعمل دون اتصال + بلاغات الطلاب.
 * ARAFAT ALRAJHI © 2026
 */
import { api, session } from './auth.js';
import { isVerbalTopic, getPart } from '../store/part.js';

/** معرّف السؤال الخام كما في البنك (مثل f-ao01 أو sh_q12) دون أي تعديل. */
export const rid = (q) => String((q && q.id) || '');
/** قسم السؤال ('verbal' | 'quant') من موضوعه، ويُرسل مع المعرّف الخام للخادم. */
export const qsec = (q) => (isVerbalTopic((q && q.topic) || '') ? 'verbal' : 'quant');
export const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
export const staffToken = () => { try { return localStorage.getItem('qk_adm') || sessionStorage.getItem('qk_stok') || ''; } catch { return ''; } };
export const studentToken = () => { const s = session(); return (s && s.token) || ''; };

const QK = 'qk:apq'; // طابور القرارات: {qid, section, decision, note, at, hold}
const rd = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* */ } };
export const queued = () => rd(QK, []);
/** q = كائن السؤال (يُؤخذ منه المعرّف الخام والقسم). */
export const queueDecision = (qq, decision, note, holdMs = 0) => {
  const qid = rid(qq), section = qsec(qq);
  const q = queued().filter((x) => x.qid !== qid);
  q.push({ qid, section, decision, note: note || null, at: Date.now(), hold: holdMs ? Date.now() + holdMs : 0 });
  wr(QK, q);
};
export const cancelQueued = (qid) => wr(QK, queued().filter((x) => x.qid !== qid));

let busy = false;
/** يرسل ما في الطابور؛ ما رُفض نهائياً (٤٠٠/٤٠٣/٤٠٤) يُسقط، وما فشل لانقطاع يبقى. */
export async function flushQueue() {
  const t = staffToken(); if (busy || !t) return { sent: 0, left: queued().length };
  busy = true; let sent = 0, dropped = 0;
  try {
    for (const it of queued()) {
      if (it.hold && it.hold > Date.now()) continue;
      const r = await api('/api/review/decide', { method: 'POST', token: t, body: { qid: it.qid, section: it.section || secOfQid(it.qid), decision: it.decision, note: it.note } });
      if (r.status === 200) { sent++; cancelQueuedIf(it); invalidate(); }
      else if ([400, 403, 404, 422].includes(r.status)) { dropped++; cancelQueuedIf(it); }
      else if (r.status === 401) break;
      else if (r.status === 0 || r.status >= 500 || r.status === 429) break;
    }
  } finally { busy = false; }
  return { sent, dropped, left: queued().length };
}
/** عناصر قديمة في الطابور بلا قسم: نستنتجه من البادئة القديمة v_ ثم من القسم الحالي للمستخدم. */
const secOfQid = (qid) => (String(qid).startsWith('v_') || getPart() === 'verbal' ? 'verbal' : 'quant');
const cancelQueuedIf = (it) => wr(QK, queued().filter((x) => !(x.qid === it.qid && x.at === it.at)));

// ذاكرة مؤقتة قصيرة لحالة الاعتماد
const cache = {};
const invalidate = () => { for (const k of Object.keys(cache)) delete cache[k]; };
export async function fetchStatus(section) {
  const t = staffToken(); if (!t) return null;
  const k = section || 'own'; const c = cache[k]; if (c && Date.now() - c.at < 20000) return c.v;
  const r = await api('/api/review/status' + (section ? `?section=${section}` : ''), { token: t });
  if (r.status !== 200 || !r.data) return null;
  cache[k] = { at: Date.now(), v: r.data }; return r.data;
}
export async function fetchPriority(section) {
  const t = staffToken(); if (!t) return [];
  const r = await api('/api/review/priority?limit=1000' + (section ? `&section=${section}` : ''), { token: t });
  return r.status === 200 && Array.isArray(r.data.items) ? r.data.items : [];
}
export async function fetchReports(section) {
  const t = staffToken(); if (!t) return [];
  const r = await api('/api/review/reports?status=open' + (section ? `&section=${section}` : ''), { token: t });
  return r.status === 200 && Array.isArray(r.data.items) ? r.data.items : [];
}

export const REASONS = [['wrong_answer', 'الإجابة خاطئة'], ['unclear', 'الحل غير واضح'], ['typo', 'خطأ إملائي'], ['other', 'غير ذلك']];
export const reasonLabel = (id) => (REASONS.find((r) => r[0] === id) || [0, id])[1];

// بلاغ الطالب: مرة واحدة لكل سؤال على الجهاز
const RK = 'qk:reported';
export const wasReported = (q) => !!rd(RK, {})[rid(q)];
export async function sendReport(q, reason, note) {
  const qid = rid(q);
  const t = studentToken(); if (!t) return { ok: false, status: 401 };
  const r = await api('/api/me/report', { method: 'POST', token: t, body: { qid, section: qsec(q), reason, note: note ? String(note).slice(0, 300) : undefined } });
  if (r.status === 200 || r.status === 201) { const m = rd(RK, {}); m[qid] = 1; wr(RK, m); return { ok: true, status: r.status }; }
  return { ok: false, status: r.status, msg: r.data && r.data.error };
}
