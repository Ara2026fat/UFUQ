import { h, toast } from '../core/dom.js';
import { REASONS, wasReported, sendReport, studentToken } from '../core/review-api.js';

/** رابط هادئ «أرى خطأً في هذا السؤال» يفتح ورقة سفلية. يُخفى لمن لا حساب طالب له. */
export function reportLink(q) {
  if (!q || !q.id || !studentToken()) return null;
  const link = h('button', { class: 'rp-link', type: 'button', onClick: () => open() }, 'أرى خطأً في هذا السؤال');
  if (wasReported(q)) { link.textContent = 'وصل بلاغك — شكراً لك'; link.disabled = true; }
  function open() {
    let reason = '';
    const note = h('textarea', { class: 'rp-note', maxlength: '300', rows: '3', placeholder: 'اكتب ملاحظتك (اختياري)', 'aria-label': 'ملاحظة' });
    const send = h('button', { class: 'btn primary block rp-send', type: 'button', disabled: true }, 'إرسال');
    const close = () => { back.remove(); };
    const chips = h('div', { class: 'rp-chips' }, REASONS.map(([id, label]) => h('button', {
      class: 'rp-chip', type: 'button', 'aria-pressed': 'false', 'data-r': id,
      onClick: (e) => { reason = id; chips.querySelectorAll('.rp-chip').forEach((c) => c.setAttribute('aria-pressed', String(c === e.currentTarget))); send.disabled = false; },
    }, label)));
    send.addEventListener('click', async () => {
      send.disabled = true; send.textContent = 'جارٍ الإرسال…';
      const r = await sendReport(q, reason, note.value.trim());
      if (r.ok) { close(); toast('شكراً لك، وصل بلاغك إلى الأستاذ'); link.textContent = 'وصل بلاغك — شكراً لك'; link.disabled = true; }
      else { send.disabled = false; send.textContent = 'إرسال'; toast(r.status === 429 ? 'وصلت الحد اليومي للبلاغات' : 'تعذّر الإرسال، حاول لاحقاً'); }
    });
    const back = h('div', { class: 'rp-back', onClick: (e) => { if (e.target === back) close(); } },
      h('div', { class: 'rp-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'الإبلاغ عن خطأ' },
        h('div', { class: 'rp-grab' }),
        h('h3', null, 'ما المشكلة في هذا السؤال؟'), chips, note, send,
        h('button', { class: 'btn ghost block', type: 'button', onClick: close }, 'إلغاء')));
    document.body.append(back);
  }
  return h('div', { class: 'rp-wrap' }, link);
}
