/**
 * اختيار قسم التدرّب: كمي / لفظي / الاثنان. لا يحجب أحداً؛ يُحفظ محلياً ويُرسل للخادم.
 * ARAFAT ALRAJHI © 2026
 */
import { h } from './dom.js';
import { setPart, markPartChosen, clearPartChosen } from '../store/part.js';

export const SECTIONS = [['quant', 'كمي', 'مسائل وخطوات حل'], ['verbal', 'لفظي', 'قطع قراءة وتحليل'], ['both', 'الاثنان', 'أتدرّب على القسمين']];
export const SECTION_LABEL = { quant: 'كمي', verbal: 'لفظي', both: 'الاثنان' };
const K = 'qk_sec', KASK = 'qk_sec_ask';
export const validSection = (s) => (s === 'quant' || s === 'verbal' || s === 'both' ? s : '');
export const savedSection = () => { try { return validSection(localStorage.getItem(K)); } catch { return ''; } };
export const askedSection = () => { try { return localStorage.getItem(KASK) === '1'; } catch { return true; } };
export const markAsked = () => { try { localStorage.setItem(KASK, '1'); } catch { /* */ } };

/** يحفظ الاختيار محلياً ويضبط مبدّل القسم: قسم واحد يُفتح مباشرة، والاثنان يُسأل الطالب عن البداية. */
export function applySection(sec) {
  sec = validSection(sec); if (!sec) return;
  try { localStorage.setItem(K, sec); } catch { /* */ }
  if (sec === 'quant' || sec === 'verbal') { setPart(sec); markPartChosen(); } else clearPartChosen();
}

const CSS = `.sc-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.sc-opt{font:inherit;font-weight:800;font-size:1rem;min-height:56px;padding:8px 4px;border-radius:14px;border:1.5px solid #D9CFB8;background:#fff;color:#12306B;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px}
.sc-opt small{font-weight:500;font-size:.68rem;color:#6A7A99;line-height:1.3}
.sc-opt[aria-pressed=true]{border-color:#0F2557;background:#E4ECFA;box-shadow:0 0 0 2px #0F2557 inset}
.sc-opt:focus-visible{outline:3px solid #E5A93A;outline-offset:2px}`;
export function injectCss() { if (document.getElementById('sc-css')) return; const st = document.createElement('style'); st.id = 'sc-css'; st.textContent = CSS; document.head.append(st); }

/** مجموعة أزرار الاختيار. onPick(قيمة). تُرجع {el, get, set}. */
export function sectionChoice(onPick, initial = '') {
  injectCss();
  let cur = validSection(initial);
  const btns = SECTIONS.map(([v, t, s]) => h('button', { class: 'sc-opt', type: 'button', 'aria-pressed': String(v === cur), onClick: () => { cur = v; paint(); onPick && onPick(v); } }, t, h('small', null, s)));
  const paint = () => btns.forEach((b, i) => b.setAttribute('aria-pressed', String(SECTIONS[i][0] === cur)));
  return { el: h('div', { class: 'sc-grid', role: 'group', 'aria-label': 'القسم' }, btns), get: () => cur, set: (v) => { cur = validSection(v); paint(); } };
}

/** بطاقة لطيفة أسفل الشاشة للطلاب القدامى: تُعرض مرة واحدة ولا تحجب شيئاً. save(sec) => Promise<boolean>. */
export function promptSection(save) {
  return new Promise((done) => {
    injectCss(); markAsked();
    const msg = h('div', { style: 'min-height:1.2em;font-size:.82rem;font-weight:700;color:#B73A25', role: 'alert' });
    const close = () => { box.remove(); done(); };
    const pick = async (v) => { msg.textContent = ''; const ok = await save(v); if (ok) { applySection(v); close(); if (v === 'both') { try { dispatchEvent(new HashChangeEvent('hashchange')); } catch { /* */ } } } else msg.textContent = 'تعذّر الحفظ الآن، يمكنك المحاولة لاحقاً.'; };
    const ch = sectionChoice(pick);
    const box = h('div', { id: 'sc-prompt', role: 'dialog', 'aria-label': 'اختيار القسم', style: 'position:fixed;inset-inline:12px;bottom:calc(76px + env(safe-area-inset-bottom));z-index:9000;max-width:440px;margin:auto;background:#FBF7EE;color:#12306B;border:1.5px solid #D9CFB8;border-radius:18px;padding:14px;box-shadow:0 12px 30px -10px rgba(18,48,107,.45);display:flex;flex-direction:column;gap:10px;direction:rtl;font-family:var(--font)' },
      h('b', null, 'ما القسم الذي تريد التدرّب فيه؟'),
      h('small', { style: 'color:#4B5F82;line-height:1.6' }, 'اختيارك يساعدنا نرتّب لك التدريب ونتابعك بشكل أفضل. تقدر تغيّره لاحقاً.'),
      ch.el, msg,
      h('button', { type: 'button', style: 'background:none;border:0;font:inherit;color:#6A7A99;text-decoration:underline;min-height:44px;cursor:pointer', onClick: close }, 'لاحقاً'));
    document.body.append(box);
  });
}
