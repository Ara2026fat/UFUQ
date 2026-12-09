/**
 * تسجيل الطالب بالاسم ورقم الجوال فقط.
 * يولّد التطبيق رقماً سرياً من ٤ أرقام ويحفظه في الجهاز دون أن يراه الطالب (الخادم يشترطه).
 * يُستعمل الرقم نفسه لاستعادة الدخول على نفس الجهاز إن مُسحت الجلسة.
 */
import { h } from './dom.js';
import { API_BASE } from './config.js';
import { isStaff } from './staff.js';
import { REPORT_WHATSAPP } from './brand.js';
import { sectionChoice, applySection, validSection, savedSection } from './section.js';

const SKEY = 'qk_sess', PKEY = 'qk_dp';
const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } };
const drop = (k) => { try { localStorage.removeItem(k); } catch { /* ignore */ } };

export const session = () => read(SKEY);
export const needsRegistration = () => !session() && !isStaff() && !location.hash.startsWith('#/staff') && !location.hash.startsWith('#/watch');

export async function api(path, { method = 'GET', body, token } = {}) {
  try {
    const r = await fetch(API_BASE + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    let data = {}; try { data = await r.json(); } catch { /* ignore */ }
    return { status: r.status, data };
  } catch { return { status: 0, data: {} }; }
}

const latin = (s) => String(s).replace(/[٠-٩]/g, (c) => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[۰-۹]/g, (c) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(c));
const cleanPhone = (v) => latin(v).replace(/[\s\-().+]/g, '');
const phoneOk = (v) => /^(05\d{8}|5\d{8}|9665\d{8}|009665\d{8}|\d{8,15})$/.test(cleanPhone(v));
const APP_PIN = '7391';

const contactUrl = (t) => `https://wa.me/${REPORT_WHATSAPP}?text=${encodeURIComponent(t)}`;

async function attempt(name, phone, section) {
  const pin = APP_PIN; // الدخول بالجوال فقط: رقم داخلي ثابت يشترطه الخادم ولا يراه الطالب
  const reg = await api('/api/register', { method: 'POST', body: section ? { name, phone, pin, section } : { name, phone, pin } });
  if (reg.status === 201 && reg.data.token) return { ok: true, token: reg.data.token, name: reg.data.user?.name || name };
  if (reg.status === 409) { // الجوال مسجّل: نجرّب الدخول بالرقم المحفوظ على هذا الجهاز
    const lg = await api('/api/login', { method: 'POST', body: { login: phone, pin } });
    if (lg.status === 200 && lg.data.token) { if (section) api('/api/me/section', { method: 'POST', token: lg.data.token, body: { section } }); return { ok: true, token: lg.data.token, name: lg.data.user?.name || name }; }
    return { ok: false, msg: 'هذا الجوال مسجّل من قبل، لكن تعذّر الدخول به. تواصل معنا ونفعّله لك.', contact: true };
  }
  if (reg.status === 429) return { ok: false, msg: 'محاولات كثيرة. انتظر قليلاً ثم أعد المحاولة.' };
  if (reg.status === 0) return { ok: false, msg: 'تعذّر الاتصال. تأكد من الإنترنت وأعد المحاولة.' };
  if (reg.status === 400 && reg.data.error) return { ok: false, msg: reg.data.error };
  return { ok: false, msg: 'حدث خطأ مؤقت. أعد المحاولة بعد قليل.' };
}

/** شاشة التسجيل: تُحلّ الوعد حين ينجح التسجيل. */
export function showRegistration() {
  return new Promise((done) => {
    const st = document.createElement('style');
    st.textContent = `.reg{position:fixed;inset:0;z-index:99999;overflow:auto;display:flex;flex-direction:column;align-items:center;padding:34px 24px 28px;background:radial-gradient(90% 40% at 50% 0,rgba(240,196,92,.28),transparent 70%),linear-gradient(180deg,#EEF3FC 0,#FBF7EE 55%,#F7F0E0 100%);color:#12306B;font-family:var(--font);direction:rtl}
    .reg .rg-logo{width:132px;height:auto;margin-top:clamp(8px,6vh,54px)}
    .reg .rg-beta{margin-top:10px;font-size:.78rem;font-weight:700;color:#8A6410;border:1.5px solid #C9A24A;border-radius:99px;padding:3px 12px}
    .reg form{margin-top:clamp(18px,4vh,36px);max-width:360px;width:100%;display:flex;flex-direction:column;gap:14px;text-align:right}
    .reg h1{margin:0;font-size:1.7rem;text-align:center;font-family:'Amiri',var(--font),serif;color:#12306B}
    .reg p{margin:0 0 6px;color:#4B5F82;font-size:.95rem;line-height:1.7;text-align:center}
    .reg label{font-weight:700;font-size:.88rem;display:flex;flex-direction:column;gap:6px;color:#12306B}
    .reg input{font:inherit;font-size:1.1rem;padding:13px 14px;border-radius:14px;border:1.5px solid #D9CFB8;background:#fff;color:#12306B;width:100%;box-sizing:border-box}
    .reg input[name=phone]{direction:ltr;text-align:center;letter-spacing:.1em}
    .reg input:focus-visible,.reg button:focus-visible,.reg a:focus-visible{outline:3px solid #E5A93A;outline-offset:2px}
    .reg .sc-lab{font-weight:700;font-size:.88rem;color:#12306B;display:flex;flex-direction:column;gap:6px}
    .reg .err{min-height:1.3em;color:#B73A25;font-size:.88rem;font-weight:700;text-align:center}
    .reg .rg-go{border:0;border-radius:14px;padding:14px;font:inherit;font-size:1.1rem;font-weight:800;color:#fff;background:#0F2557;box-shadow:0 8px 18px -8px rgba(23,70,158,.6);cursor:pointer}
    .reg .rg-go:disabled{opacity:.7}
    .reg .rg-help{margin-top:auto;padding-top:22px;text-align:center;font-size:.82rem;color:#6A7A99;line-height:1.8;max-width:340px}
    .reg .rg-help a{color:#1C4FB0;font-weight:700;text-decoration:underline;text-underline-offset:3px}
    .reg{background:radial-gradient(1.2px 1.2px at 15% 14%,#fff8 50%,transparent 51%),radial-gradient(1.2px 1.2px at 82% 22%,#fff7 50%,transparent 51%),radial-gradient(90% 38% at 50% 100%,rgba(233,182,74,.35),transparent 70%),linear-gradient(180deg,#070F24 0,#0B1B45 100%);color:#fff}
    .reg h1{color:#fff;font-family:'AmiriDS','Amiri',var(--font),serif}.reg p,.reg .rg-help{color:#B4C1E0}.reg label,.reg .sc-lab{color:#fff}
    .reg .rg-beta{color:#E9B64A;border-color:#E9B64A}
    .reg input{background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.25);color:#fff}.reg input::placeholder{color:#8FA0C8}
    .reg .err{color:#FF9B8A}.reg .rg-help a{color:#E9B64A}
    .reg .rg-go{background:linear-gradient(180deg,#F2C766,#E0A93A);color:#2A1D00;box-shadow:0 10px 24px -10px rgba(233,182,74,.7)}
    .reg .sc-opt{background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.25);color:#fff}.reg .sc-opt small{color:#B4C1E0}
    .reg .sc-opt:nth-child(1)[aria-pressed=true]{background:#2B5FC7;border-color:#2B5FC7;box-shadow:none}
    .reg .sc-opt:nth-child(2)[aria-pressed=true]{background:#8B2252;border-color:#8B2252;box-shadow:none}
    .reg .sc-opt:nth-child(3)[aria-pressed=true]{background:#E9B64A;border-color:#E9B64A;color:#2A1D00;box-shadow:none}
    .reg .sc-opt[aria-pressed=true] small{color:inherit}`;
    document.head.append(st);
    const name = h('input', { name: 'name', autocomplete: 'name', maxlength: 60, required: true, 'aria-label': 'الاسم' });
    const phone = h('input', { name: 'phone', type: 'tel', inputmode: 'tel', autocomplete: 'tel', maxlength: 16, required: true, placeholder: '05XXXXXXXX', 'aria-label': 'رقم الجوال' });
    const sec = sectionChoice(() => { if (err.textContent.includes('القسم')) err.textContent = ''; });
    const err = h('div', { class: 'err', role: 'alert' });
    const btn = h('button', { type: 'submit', class: 'rg-go' }, 'ابدأ');
    const form = h('form', { novalidate: true },
      h('h1', null, 'أهلاً بك في أفق'),
      h('p', null, 'اسمك ورقم جوالك فقط، وتبدأ. وإن كنت مسجّلاً من قبل فاكتب الجوال نفسه وتدخل مباشرة.'),
      h('label', null, 'الاسم', name),
      h('label', null, 'رقم الجوال', phone),
      h('div', { class: 'sc-lab' }, 'ما القسم الذي تريد التدرّب فيه؟', sec.el),
      err, btn);
    const help = h('div', { class: 'rg-help' }, 'نحفظ اسمك وجوالك ليتابع معك المعلّم. لا نشاركهما مع أحد.', h('br'),
      REPORT_WHATSAPP ? h('a', { target: '_blank', rel: 'noopener', href: contactUrl('أحتاج مساعدة في التسجيل في أفق') }, 'تواصل مع المطوّرين') : null);
    const box = h('div', { class: 'reg' }, h('img', { class: 'rg-logo', src: 'icons/logo-sm.png?v=4', alt: 'أفق' }), h('span', { class: 'rg-beta' }, 'نسخة تجريبية'), form, help);
    document.body.append(box);
    name.focus();
    form.onsubmit = async (e) => {
      e.preventDefault();
      const n = name.value.trim().replace(/\s+/g, ' ');
      if (n.length < 2) { err.textContent = 'اكتب اسمك (حرفان على الأقل)'; name.focus(); return; }
      if (!phoneOk(phone.value)) { err.textContent = 'رقم الجوال غير صحيح'; phone.focus(); return; }
      if (!validSection(sec.get())) { err.textContent = 'اختر القسم الذي تريد التدرّب فيه (كمي أو لفظي أو الاثنان)'; return; }
      err.textContent = ''; btn.disabled = true; btn.textContent = 'جارٍ التسجيل…';
      const r = await attempt(n, cleanPhone(phone.value), sec.get());
      if (r.ok) { applySection(sec.get()); write(SKEY, { token: r.token, name: r.name, phone: cleanPhone(phone.value) }); box.remove(); st.remove(); done(); return; }
      err.textContent = r.msg; btn.disabled = false; btn.textContent = 'ابدأ';
    };
  });
}

/** تحقّق هادئ من الجلسة؛ إن أُبطلت (مثلاً أعادت الإدارة ضبط الحساب) نعيد التسجيل. */
export async function verifySession() {
  const s = session(); if (!s) return;
  const r = await api('/api/me', { token: s.token });
  if (r.status === 401) { drop(SKEY); location.reload(); return; }
  // القسم المعتمد من الخادم (اشتراك فعّال أولاً، ثم اختيار الطالب/الإدارة). إن لم يرجعه الخادم نُبقي المحفوظ محلياً.
  try {
    const u = r.data && r.data.user; if (!u || u.role !== 'student') return;
    const srv = validSection(u.sub_section || u.section);
    if (srv && srv !== savedSection()) { applySection(srv); try { dispatchEvent(new HashChangeEvent('hashchange')); } catch { /* */ } }
  } catch { /* */ }
}
