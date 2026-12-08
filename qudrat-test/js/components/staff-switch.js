/**
 * زرّ «الإدارة» في واجهة الطالب: يتيح للمشرف والأستاذين الدخول إلى لوحتهم من حساب الطالب بالرقم السري أو البصمة،
 * ثم العودة لواجهة الطالب من شريط الفريق. يظهر فقط على جهاز سبق أن دخل منه أحد الفريق، فلا يراه الطلاب.
 * الرقم السري يحدّد الحساب (والقسم) تلقائياً دون عرض أي أسماء.
 * ARAFAT ALRAJHI © 2026
 */
import { h } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { isStaff } from '../core/staff.js';
import { finishStaffLogin } from '../core/staff-pin.js';
import { pkSupported, pkEnabledHere, loginWithPasskey, offerFingerprint } from '../core/passkey.js';

const DEV = 'qk_sdev';
const LOGINS = ['ustaz', 'verbal', 'admin'];
export const markStaffDevice = () => { try { localStorage.setItem(DEV, '1'); } catch { /* */ } };
export const isStaffDevice = () => { try { return localStorage.getItem(DEV) === '1'; } catch { return false; } };

async function tryPin(pin) {
  const { api } = await import('../core/auth.js');
  for (const login of LOGINS) {
    try {
      const r = await api('/api/login', { method: 'POST', body: { login, pin } });
      if (r.status === 200 && r.data.token) { finishStaffLogin(login, r.data.token, login); lastLogin = login; return true; }
    } catch { /* بلا اتصال */ }
  }
  return false;
}

let lastLogin = '';
function dialog() {
  const err = h('p', { class: 'muted small', role: 'alert' });
  const pin = h('input', { type: 'password', inputmode: 'numeric', autocomplete: 'current-password', maxlength: 12, placeholder: 'الرقم السري', 'aria-label': 'الرقم السري',
    style: 'direction:ltr;text-align:center;font-size:1.3rem;letter-spacing:.3em;width:100%;min-height:54px;border:1.5px solid var(--line);background:var(--card);border-radius:14px;padding:8px 14px;box-sizing:border-box' });
  const close = () => { wrap.remove(); document.removeEventListener('keydown', esc); };
  const esc = (e) => { if (e.key === 'Escape') close(); };
  const done = () => { markStaffDevice(); close(); location.hash = '#/t'; location.reload(); };
  const enter = async () => {
    const v = pin.value.trim();
    if (!/^\d{6}$/.test(v)) { err.textContent = 'الرقم السري ستة أرقام'; return; }
    err.textContent = 'جارٍ التحقق…';
    if (await tryPin(v)) { if (!offerFingerprint(card, lastLogin, done)) done(); } else err.textContent = 'الرقم غير صحيح، أو الحساب مقفل مؤقتاً. حاول بعد قليل.';
  };
  pin.addEventListener('keydown', (e) => { if (e.key === 'Enter') enter(); });
  const fingerLogin = pkSupported() ? LOGINS.find((l) => pkEnabledHere(l)) : null;
  const finger = async () => {
    err.textContent = 'جارٍ التحقق من البصمة…';
    const r = await loginWithPasskey(fingerLogin);
    if (r.ok) done(); else err.textContent = r.msg;
  };
  const card = h('div', { class: 'card stack', style: 'width:min(420px,100%);max-height:90vh;overflow:auto' },
      h('h2', null, 'دخول الإدارة'),
      h('p', { class: 'muted small' }, 'للمشرف والأساتذة فقط. ادخل بالرقم السري، وتعود لواجهة الطالب من شريط الفريق.'),
      fingerLogin ? h('button', { class: 'btn primary block', type: 'button', onClick: finger }, 'الدخول ببصمة الجوال') : null,
      pin, err,
      h('button', { class: fingerLogin ? 'btn ghost block' : 'btn primary block', type: 'button', onClick: enter }, 'دخول'),
      h('button', { class: 'btn ghost block', type: 'button', onClick: close }, 'إلغاء'));
  const wrap = h('div', { class: 'sheet open', role: 'dialog', 'aria-label': 'دخول الإدارة', style: 'position:fixed;inset:0;z-index:99;display:grid;place-items:center;background:rgba(0,0,0,.45);padding:16px', onClick: (e) => { if (e.target === wrap) close(); } }, card);
  document.addEventListener('keydown', esc);
  document.body.append(wrap);
  setTimeout(() => pin.focus(), 50);
}

/** يُعاد زرّ للشريط العلوي، أو null إن لم يكن الجهاز جهاز فريق أو كان الفريق داخلاً أصلاً. */
export function staffSwitchButton() {
  if (isStaff()) { markStaffDevice(); return null; }
  if (!isStaffDevice()) return null;
  return h('button', { class: 'staff-sw', type: 'button', 'aria-label': 'دخول الإدارة', title: 'دخول الإدارة', onClick: dialog }, h('span', { html: icon('lock') }));
}
