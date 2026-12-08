/**
 * حسابات الفريق وحدود كل حساب: المشرف يرى القسمين، والأستاذ إبراهيم القسم الكمي، ومدرس اللفظي القسم اللفظي.
 * الحساب الذي دخل به الفريق يُحفظ على الجهاز؛ وبلا حساب محفوظ (جلسة قديمة) يبقى السلوك كما كان: كل الصلاحيات.
 * ARAFAT ALRAJHI © 2026
 */
import { isStaff } from './staff.js';

export const ACCOUNTS = {
  admin: { label: 'المشرف', scope: 'all' },
  ustaz: { label: 'الأستاذ إبراهيم — القسم الكمي', scope: 'quant' },
  verbal: { label: 'الأستاذ أحمد عبدالله — القسم اللفظي', scope: 'verbal' },
};
const K = 'qk_login';
export const staffLogin = () => { try { const v = localStorage.getItem(K); return ACCOUNTS[v] ? v : ''; } catch { return ''; } };
export const setStaffLogin = (l) => { try { if (ACCOUNTS[l]) localStorage.setItem(K, l); else localStorage.removeItem(K); } catch { /* */ } };
export const clearStaffLogin = () => { try { localStorage.removeItem(K); } catch { /* */ } };
/** all | quant | verbal */
export const staffScope = () => { if (!isStaff()) return 'all'; const l = staffLogin(); return l ? ACCOUNTS[l].scope : 'all'; };
export const isScoped = () => staffScope() !== 'all';
/** هل الموضوع (أو المعرّف الذي يبدأ بـ v_ للفظي) ضمن قسم هذا الحساب؟ */
export const scopeAllowsTopic = (t, s = staffScope()) => s === 'all' || (String(t || '').startsWith('v_') === (s === 'verbal'));
