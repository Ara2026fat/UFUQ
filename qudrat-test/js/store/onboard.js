/** حالة بداية الطالب: الأقسام ومستوياته المقدَّرة والاختبارات المطلوبة. ARAFAT ALRAJHI © 2026 */
import { storage } from './storage.js';
import { repo } from './repo.js';
import { getResult } from '../engine/diagnostic.js';
import { isStaff } from '../core/staff.js';

const K = 'onboard';
export const ob = () => storage.get(K, null) || { step: 0, secs: [], lv: {}, done: false };
export const obSet = (patch) => { const v = { ...ob(), ...patch }; storage.set(K, v); return v; };
const hasAny = () => !!(getResult('quant') || getResult('verbal') || (repo.attempts() || []).length);
/** طالب جديد لم يكمل البداية ولا يملك أي نشاط سابق. */
export function needsOnboard() {
  if (isStaff()) return false;
  const o = ob();
  if (o.done) return false;
  if (hasAny() && !(o.secs && o.secs.length)) { obSet({ done: true }); return false; } // طالب قديم
  return true;
}
/** الأقسام التي لم يُجرَ اختبارها بعد. */
export const pendingSecs = () => (ob().secs || []).filter((s) => !getResult(s));
