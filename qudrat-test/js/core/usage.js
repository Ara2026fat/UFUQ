/**
 * قياس الوقت الفعلي في التطبيق: نبضة كل ٣٠ ثانية تُحتسب فقط والصفحة ظاهرة وفيها تفاعل خلال آخر دقيقة.
 * تُرسل للخادم بحساب صاحب الجلسة (طالباً كان أو أحد الفريق). ARAFAT ALRAJHI © 2026
 */
import { api, session } from './auth.js';
import { isStaff } from './staff.js';
import { staffToken } from './review-api.js';

const TICK = 5000, SEND = 30000, IDLE = 60000;
let last = Date.now(), acc = 0, sent = Date.now();
const touch = () => { last = Date.now(); };

async function flush() {
  if (acc < 5) return;
  const secs = Math.min(60, Math.round(acc)); acc = 0; sent = Date.now();
  const token = (isStaff() && staffToken()) || (session() && session().token) || '';
  if (!token) return;
  try { await api('/api/me/ping', { method: 'POST', body: { secs }, token }); } catch { /* */ }
}

export function startUsage() {
  ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach((e) => addEventListener(e, touch, { passive: true, capture: true }));
  setInterval(() => {
    if (document.visibilityState === 'visible' && Date.now() - last < IDLE) acc += TICK / 1000;
    if (Date.now() - sent >= SEND) flush();
  }, TICK);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
}
