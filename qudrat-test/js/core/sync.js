/**
 * مزامنة محاولات الطالب مع الخادم (مجهولة الهوية في الإحصاءات) لتظهر للأستاذ:
 * الأسئلة الأكثر خطأً، والوحدات الأضعف، ومن انقطع. تُرسل دفعات صغيرة ولا تعطّل التطبيق.
 * ARAFAT ALRAJHI © 2026
 */
import { api, session } from './auth.js';

const K = 'qd1:syncq';
const read = () => { try { return JSON.parse(localStorage.getItem(K)) || []; } catch { return []; } };
const write = (v) => { try { localStorage.setItem(K, JSON.stringify(v.slice(-500))); } catch { /* */ } };
let busy = false;

export function queueAttempt(a) {
  const q = read(); q.push(a); write(q);
  if (q.length >= 10) flush();
}

export async function flush() {
  if (busy) return; const s = session(); if (!s || !s.token) return;
  const q = read(); if (!q.length) return;
  busy = true;
  try {
    const batch = q.slice(0, 100);
    const r = await api('/api/me/attempts', { method: 'POST', token: s.token, body: { items: batch } });
    if (r.status === 200) write(read().slice(batch.length));
    else if ([400, 401, 403].includes(r.status)) write(read().slice(batch.length)); // مرفوضة أو ليست حساب طالب: لا نعلق عليها
  } catch { /* */ }
  busy = false;
}

addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
addEventListener('online', flush);
setInterval(flush, 30000);
setTimeout(flush, 5000);
