/**
 * دخول الفريق بالرقم السري (٦ أرقام) الذي يتحقق منه الخادم: للأستاذ أو المشرف.
 * ملف مستقل عن staff.js عمداً: اسم جديد لا يوجد له نسخة قديمة في ذاكرة المتصفح.
 */
import { unlockStaff, lockStaff } from './staff.js';
import { setStaffLogin, clearStaffLogin, ACCOUNTS } from './staff-scope.js';
const KEY = 'qk_staff';
const HASH = 'd4ced582f35ea4e8faba5cce543b81aa9d5acf3d1372ba9c1b576ac14fb4ce0e';

export function finishStaffLogin(login, token, only) {
  localStorage.setItem(KEY, HASH);
  try { localStorage.setItem('qk_sdev', '1'); } catch (e) { /* */ }
  if (only && ACCOUNTS[only]) setStaffLogin(only); else clearStaffLogin();
  try { sessionStorage.setItem('qk_stok', token); if (login === 'admin') localStorage.setItem('qk_adm', token); } catch (e) { /* */ }
}

export async function unlockStaffPin(pin, only) {
  const p = String(pin).trim();
  if (!/^\d{6}$/.test(p)) return false;
  try {
    const { api } = await import('./auth.js');
    for (const login of (only && ACCOUNTS[only] ? [only] : ['ustaz', 'admin'])) {
      const r = await api('/api/login', { method: 'POST', body: { login, pin: p } });
      if (r.status === 200 && r.data.token) {
        finishStaffLogin(login, r.data.token, only);
        return true;
      }
    }
  } catch (e) { /* بلا اتصال */ }
  return false;
}
export const unlockAny = async (code, login) => (await unlockStaffPin(code, login)) || ((!login || login === 'admin') && (clearStaffLogin(), unlockStaff(code)));
export function lockStaffAll() { lockStaff(); clearStaffLogin(); try { localStorage.removeItem('qk_adm'); sessionStorage.removeItem('qk_stok'); } catch (e) { /* */ } }
