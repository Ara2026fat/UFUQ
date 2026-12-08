// القسم الذي يتدرّب فيه الطالب الآن: «كمي» أو «لفظي». التدريب منفصل؛ الاختبارات (المحاكاة) هي التي تجمع القسمين.
import { staffScope } from '../core/staff-scope.js';
const K = 'qd1:part';
export const PARTS = { quant: 'كمي', verbal: 'لفظي' };
export function getPart() {
  const sc = staffScope(); if (sc !== 'all') return sc; // حساب مقيَّد بقسم واحد
  try { const v = localStorage.getItem(K); return v === 'verbal' ? 'verbal' : 'quant'; } catch { return 'quant'; }
}
const paint = () => { try { document.documentElement.dataset.part = getPart(); } catch { /* ignore */ } };
export function setPart(p) { try { localStorage.setItem(K, p === 'verbal' ? 'verbal' : 'quant'); } catch { /* ignore */ } paint(); }
const KC = 'qd1:partChosen';
export const hasChosenPart = () => { if (staffScope() !== 'all') return true; try { return localStorage.getItem(KC) === '1'; } catch { return true; } };
export const markPartChosen = () => { try { localStorage.setItem(KC, '1'); } catch { /* ignore */ } };
export const clearPartChosen = () => { try { localStorage.removeItem(KC); } catch { /* ignore */ } };
paint();
export const isVerbalTopic = (t) => String(t).startsWith('v_');
export const topicInPart = (t, part = getPart()) => isVerbalTopic(t) === (part === 'verbal');
export const skillInPart = (x, part = getPart()) => (x.part === 'verbal') === (part === 'verbal');
