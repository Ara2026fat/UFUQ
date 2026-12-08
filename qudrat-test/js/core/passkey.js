/**
 * الدخول ببصمة الجوال (WebAuthn / Passkey) لحسابات الفريق.
 * البصمة لا تغادر الجهاز؛ الخادم يحتفظ بالمفتاح العام فقط. الرقم السري يبقى بديلاً دائماً.
 * ARAFAT ALRAJHI © 2026
 */
import { api } from './auth.js';
import { finishStaffLogin } from './staff-pin.js';

const flagKey = (login) => 'qk_pk_' + login;
const b64u = (buf) => { let s = ''; new Uint8Array(buf).forEach((b) => { s += String.fromCharCode(b); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = (s) => { s = String(s).replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const bin = atob(s); const out = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out; };

export const pkSupported = () => !!(window.PublicKeyCredential && navigator.credentials && navigator.credentials.create && window.isSecureContext);
export const pkEnabledHere = (login) => { try { return localStorage.getItem(flagKey(login)) === '1'; } catch { return false; } };
const setFlag = (login, on) => { try { on ? localStorage.setItem(flagKey(login), '1') : localStorage.removeItem(flagKey(login)); } catch { /* */ } };
const token = () => { try { return localStorage.getItem('qk_adm') || sessionStorage.getItem('qk_stok') || ''; } catch { return ''; } };

const errText = (e) => {
  const n = e && e.name;
  if (n === 'NotAllowedError' || n === 'AbortError') return 'أُلغيت العملية أو انتهت مهلتها';
  if (n === 'InvalidStateError') return 'هذا الجهاز مسجَّل من قبل';
  if (n === 'NotSupportedError' || n === 'SecurityError') return 'هذا المتصفح لا يدعم البصمة. افتح الرابط من Chrome أو Safari';
  return 'تعذّر إتمام العملية';
};

/** تفعيل البصمة للحساب الداخل حالياً. يعيد {ok, msg}. */
export async function enablePasskey() {
  if (!pkSupported()) return { ok: false, msg: 'هذا المتصفح لا يدعم البصمة. افتح الموقع من Chrome أو Safari' };
  const tok = token();
  if (!tok) return { ok: false, msg: 'أعد دخول الفريق ثم حاول مرة أخرى' };
  const o = await api('/api/passkey/register/options', { method: 'POST', token: tok });
  if (o.status !== 200) return { ok: false, msg: (o.data && o.data.error) || 'تعذّر الاتصال' };
  let cred;
  try {
    cred = await navigator.credentials.create({ publicKey: {
      challenge: unb64u(o.data.challenge),
      rp: { name: 'أفق قدرات', id: location.hostname },
      user: { id: unb64u(o.data.user.id), name: o.data.user.name, displayName: o.data.user.displayName || o.data.user.name },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'preferred' },
      excludeCredentials: (o.data.excludeCredentials || []).map((c) => ({ type: 'public-key', id: unb64u(c.id) })),
      attestation: 'none', timeout: 60000,
    } });
  } catch (e) { return { ok: false, msg: errText(e) }; }
  const r = await api('/api/passkey/register/verify', { method: 'POST', token: tok, body: {
    id: b64u(cred.rawId), clientDataJSON: b64u(cred.response.clientDataJSON), attestationObject: b64u(cred.response.attestationObject),
    label: (navigator.platform || 'جهاز').slice(0, 40),
  } });
  if (r.status !== 200) return { ok: false, msg: (r.data && r.data.error) || 'رفض الخادم البصمة' };
  setFlag(r.data.login, true);
  return { ok: true, msg: 'تم تفعيل الدخول بالبصمة على هذا الجهاز', login: r.data.login };
}

/** الدخول بالبصمة لحساب معيّن (login = ustaz | verbal | admin). */
export async function loginWithPasskey(login) {
  if (!pkSupported()) return { ok: false, msg: 'هذا المتصفح لا يدعم البصمة' };
  const o = await api('/api/passkey/login/options', { method: 'POST', body: { login } });
  if (o.status === 404) { setFlag(login, false); return { ok: false, msg: 'لا توجد بصمة مفعّلة لهذا الحساب. ادخل بالرقم السري ثم فعّلها من الإعدادات' }; }
  if (o.status !== 200) return { ok: false, msg: (o.data && o.data.error) || 'تعذّر الاتصال' };
  let cred;
  try {
    cred = await navigator.credentials.get({ publicKey: {
      challenge: unb64u(o.data.challenge), rpId: location.hostname, userVerification: 'required', timeout: 60000,
      allowCredentials: (o.data.allowCredentials || []).map((c) => ({ type: 'public-key', id: unb64u(c.id) })),
    } });
  } catch (e) { return { ok: false, msg: errText(e) }; }
  const r = await api('/api/passkey/login/verify', { method: 'POST', body: {
    login, id: b64u(cred.rawId), clientDataJSON: b64u(cred.response.clientDataJSON),
    authenticatorData: b64u(cred.response.authenticatorData), signature: b64u(cred.response.signature),
  } });
  if (r.status !== 200 || !r.data.token) return { ok: false, msg: (r.data && r.data.error) || 'لم تُقبل البصمة' };
  finishStaffLogin(login, r.data.token, login);
  return { ok: true };
}

export async function listPasskeys() { const r = await api('/api/passkey/list', { token: token() }); return r.status === 200 ? (r.data.items || []) : []; }
export async function removePasskey(id, login) {
  const r = await api('/api/passkey/delete', { method: 'POST', token: token(), body: { id } });
  if (r.status === 200) { const left = await listPasskeys(); if (!left.length) setFlag(login, false); }
  return r.status === 200;
}
export const disableHere = (login) => setFlag(login, false);

/** بعد الدخول بالرقم: إن كان الجهاز يدعم البصمة ولم تُفعَّل بعد، يُعرض تفعيلها. يعيد true إن عُرض العرض. */
export function offerFingerprint(box, login, next) {
  if (!pkSupported() || pkEnabledHere(login)) return false;
  const msg = document.createElement('p'); msg.className = 'muted small'; msg.setAttribute('role', 'alert');
  const mk = (cls, txt, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = txt; b.addEventListener('click', fn); return b; };
  const on = mk('btn primary block', 'تفعيل بصمة الجوال', async () => {
    msg.textContent = 'ضع إصبعك على الحساس…';
    const r = await enablePasskey();
    if (r.ok) { msg.textContent = r.msg; setTimeout(next, 900); } else msg.textContent = r.msg;
  });
  const later = mk('btn ghost block', 'ليس الآن', next);
  const h2 = document.createElement('h2'); h2.textContent = 'ادخل بالبصمة المرة القادمة';
  const p = document.createElement('p'); p.className = 'muted'; p.textContent = 'فعّل بصمة الجوال لتدخل بلمسة واحدة دون كتابة الرقم السري. يبقى الرقم السري بديلاً دائماً.';
  box.replaceChildren(h2, p, on, msg, later);
  return true;
}
