/**
 * بوابة المعلّمين: لكل حساب رابطه الخاص (/teachers/ibrahim ، /teachers/ahmed ، /teachers/admin).
 * تظهر لصاحب الرابط صفحته وخانة الرقم السري فقط، دون أسماء الحسابات الأخرى.
 * الصفحة العامة (/teachers) لا تعرض أي حساب.
 * ARAFAT ALRAJHI © 2026
 */
import { h } from '../../core/dom.js';
import { isStaff } from '../../core/staff.js';
import { unlockAny } from '../../core/staff-pin.js';
import { pkSupported, pkEnabledHere, loginWithPasskey, offerFingerprint } from '../../core/passkey.js';

const LINKS = {
  ibrahim: { login: 'ustaz', name: 'الأستاذ إبراهيم البربري', sub: 'القسم الكمي' },
  ahmed: { login: 'verbal', name: 'الأستاذ أحمد عبدالله', sub: 'القسم اللفظي' },
  admin: { login: 'admin', name: 'الإدارة', sub: 'القسمان معاً' },
};

export function staffLoginView(ctx) {
  if (isStaff()) { location.hash = '#/t'; return h('div'); }
  const acct = LINKS[(ctx && ctx.params && ctx.params.who) || ''];
  if (!acct) {
    return h('div', { class: 'card stack', style: 'max-width:440px;margin:24px auto' },
      h('h2', null, 'دخول المعلّمين'), h('p', { class: 'muted' }, 'افتح الرابط الخاص بك الذي وصلك من الإدارة.'));
  }
  const err = h('p', { class: 'muted small', role: 'alert' });
  const pin = h('input', { type: 'password', inputmode: 'numeric', autocomplete: 'current-password', maxlength: 12, placeholder: 'الرقم السري', 'aria-label': 'الرقم السري',
    style: 'direction:ltr;text-align:center;font-size:1.3rem;letter-spacing:.3em;width:100%;min-height:54px;border:1.5px solid var(--line);background:var(--card);border-radius:14px;padding:8px 14px;box-sizing:border-box' });
  const enter = async () => {
    if (!pin.value.trim()) { err.textContent = 'أدخل الرقم السري'; return; }
    err.textContent = 'جارٍ التحقق…';
    if (await unlockAny(pin.value, acct.login)) {
      const go = () => { location.hash = '#/t'; location.reload(); };
      if (!offerFingerprint(box, acct.login, go)) go();
    }
    else err.textContent = 'الرقم غير صحيح، أو الحساب مقفل مؤقتاً. حاول بعد قليل.';
  };
  pin.addEventListener('keydown', (e) => { if (e.key === 'Enter') enter(); });
  const byFinger = async () => {
    err.textContent = 'جارٍ التحقق من البصمة…';
    const r = await loginWithPasskey(acct.login);
    if (r.ok) { location.hash = '#/t'; location.reload(); } else err.textContent = r.msg;
  };
  const showFinger = pkSupported() && pkEnabledHere(acct.login);
  const box = h('div', { class: 'card stack', style: 'max-width:440px;margin:24px auto' },
    h('h2', null, acct.name), h('p', { class: 'muted' }, acct.sub),
    showFinger ? h('button', { class: 'btn primary block', type: 'button', id: 'pk-login', onClick: byFinger }, 'الدخول ببصمة الجوال') : null,
    showFinger ? h('p', { class: 'muted small', style: 'text-align:center' }, 'أو بالرقم السري') : null,
    pin, err,
    h('button', { class: showFinger ? 'btn ghost block' : 'btn primary block', type: 'button', onClick: enter }, 'دخول'));
  return box;
}
