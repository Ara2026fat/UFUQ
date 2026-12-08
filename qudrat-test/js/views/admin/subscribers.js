/** المشتركون: أقسامهم واشتراكاتهم (للمشرف فقط). ARAFAT ALRAJHI © 2026 */
import { h, toast } from '../../core/dom.js';
import { api } from '../../core/auth.js';
import { staffToken } from '../../store/ustaz.js';
import { SECTION_LABEL } from '../../core/section.js';

const AR = (n) => String(n ?? 0).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const DAY = 864e5;
const day = (ms) => (ms ? AR(new Date(ms).toLocaleDateString('ar-SA-u-nu-latn', { timeZone: 'Asia/Riyadh', day: 'numeric', month: 'short', year: 'numeric' })) : '—');
const ago = (ms) => { if (!ms) return 'لم يدخل'; const d = Math.floor((Date.now() - ms) / DAY); return d <= 0 ? 'اليوم' : d === 1 ? 'أمس' : `قبل ${AR(d)} يوماً`; };
export const waPhone = (p) => { const d = String(p || '').replace(/\D/g, ''); if (/^05\d{8}$/.test(d)) return '966' + d.slice(1); if (/^5\d{8}$/.test(d)) return '966' + d; if (/^9665\d{8}$/.test(d)) return d; if (/^009665\d{8}$/.test(d)) return d.slice(2); return ''; };
const waUrl = (p, text) => { const n = waPhone(p); return n ? `https://wa.me/${n}?text=${encodeURIComponent(text)}` : ''; };

/** حالة الاشتراك المشتقة: trial | paid | expiring | expired | cancelled | none */
export function subState(u, now = Date.now()) {
  const st = u.sub_status;
  if (!st) return 'none';
  if (st === 'cancelled') return 'cancelled';
  if (u.ends_at && u.ends_at < now) return 'expired';
  return st; // trial | paid
}
const isExpiring = (u, now = Date.now()) => ['trial', 'paid'].includes(subState(u, now)) && u.ends_at && u.ends_at - now <= 7 * DAY;
const STATE_LABEL = { trial: 'تجريبي', paid: 'مدفوع', expired: 'منتهي', cancelled: 'ملغى', none: 'بلا اشتراك' };
const STATE_CLS = { trial: 'info', paid: 'ok', expired: 'bad', cancelled: 'bad', none: '' };
const SRC = { admin: 'المشرف', trial: 'تجربة', signup: 'تسجيل', code: 'كود', manual: 'يدوي' };

const FILTERS = [
  ['all', 'الكل', () => true],
  ['quant', 'كمي', (u) => u.effective_section === 'quant'],
  ['verbal', 'لفظي', (u) => u.effective_section === 'verbal'],
  ['both', 'الاثنان', (u) => u.effective_section === 'both'],
  ['none', 'بلا قسم', (u) => !u.effective_section],
  ['trial', 'تجريبي', (u) => subState(u) === 'trial'],
  ['paid', 'مدفوع', (u) => subState(u) === 'paid'],
  ['exp7', 'ينتهي خلال ٧ أيام', (u) => isExpiring(u)],
  ['expired', 'منتهي', (u) => subState(u) === 'expired'],
];

const css = `.sb-cards{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.sb-cards .tile{padding:10px 6px;text-align:center;align-items:center}.sb-cards .tile b{font-size:1.4rem}.sb-cards .tile span{font-size:.75rem}
.sb-chips{display:flex;gap:8px;overflow-x:auto;padding-bottom:4px}.sb-chips .chip{white-space:nowrap;min-height:44px;font:inherit;cursor:pointer}
.sb-q{font:inherit;font-size:1rem;min-height:48px;padding:0 14px;border-radius:14px;border:1.5px solid var(--line);background:var(--card);color:inherit;width:100%;box-sizing:border-box}
.sb-row{display:flex;flex-direction:column;gap:8px;padding:12px;border:1px solid var(--line);border-radius:14px;background:var(--card)}
.sb-row .top{display:flex;justify-content:space-between;gap:8px;align-items:flex-start}
.sb-row .meta{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.sb-row .acts{display:flex;flex-wrap:wrap;gap:8px}
.sb-row .acts .btn,.sb-ed .btn{min-height:46px;padding:0 14px}
.sb-ed{display:flex;flex-direction:column;gap:10px;padding-top:10px;border-top:1px dashed var(--line)}
.sb-ed .sbseg{display:flex;flex-wrap:wrap;gap:8px}.sb-ed .sbseg .chip{min-height:44px;font:inherit;cursor:pointer}
.sb-ed input,.sb-ed select{font:inherit;min-height:46px;border-radius:12px;border:1.5px solid var(--line);padding:0 12px;background:var(--card);color:inherit;box-sizing:border-box;width:100%}
.sb-ed label{display:flex;flex-direction:column;gap:4px;font-size:.85rem;font-weight:700}`;

export function subscribersView() {
  const root = h('div', { class: 'stack' });
  const body = h('div', { class: 'stack' }, h('small', { class: 'muted' }, 'جارٍ التحميل…'));
  root.append(h('style', null, css), h('div', { class: 'page-head' }, h('h1', null, 'المشتركون'), h('p', { class: 'muted' }, 'أقسام الطلاب واشتراكاتهم والتواصل معهم.')), body);
  let rows = [], counts = {}, filter = 'all', q = '', open = null;
  const list = h('div', { class: 'stack' }), cards = h('div', { class: 'sb-cards' }), chips = h('div', { class: 'sb-chips', role: 'group', 'aria-label': 'تصفية' });

  const call = async (path, opts = {}) => {
    for (let i = 0; i < 2; i++) {
      const token = await staffToken(i > 0); if (!token) return { status: 401, data: {} };
      const r = await api(path, { ...opts, token });
      if (r.status !== 401 && r.status !== 403) return r;
    }
    return { status: 401, data: {} };
  };
  const act = async (path, bodyObj, okMsg) => {
    const r = await call(path, { method: 'POST', body: bodyObj });
    if (r.status === 200 || r.status === 201) { toast(okMsg); open = null; await load(true); return true; }
    toast(r.data && r.data.error ? r.data.error : r.status === 429 ? 'محاولات كثيرة، انتظر قليلاً' : r.status === 0 ? 'تعذّر الاتصال' : 'تعذّر تنفيذ العملية');
    return false;
  };

  const countsFor = () => {
    const c = counts || {};
    const now = Date.now();
    const f = (k, fn) => (c[k] != null ? c[k] : rows.filter(fn).length);
    return [
      ['المسجّلون', f('registered', () => true)], ['كمي', f('quant', (u) => u.effective_section === 'quant')], ['لفظي', f('verbal', (u) => u.effective_section === 'verbal')],
      ['الاثنان', f('both', (u) => u.effective_section === 'both')], ['بلا قسم', f('unassigned', (u) => !u.effective_section)], ['تجريبي', f('trial', (u) => subState(u, now) === 'trial')],
      ['مدفوع', f('paid', (u) => subState(u, now) === 'paid')], ['ينتهي خلال ٧ أيام', f('expiring_7d', (u) => isExpiring(u, now))], ['منتهي', f('expired', (u) => subState(u, now) === 'expired')],
    ];
  };

  const editor = (u) => {
    let sec = u.effective_section || '', subSec = u.sub_section || u.effective_section || 'both', status = u.sub_status === 'paid' ? 'paid' : 'trial';
    const days = h('input', { type: 'number', inputmode: 'numeric', min: 1, max: 730, value: 7, 'aria-label': 'عدد الأيام' });
    const note = h('input', { type: 'text', maxlength: 120, placeholder: 'ملاحظة (اختياري)', 'aria-label': 'ملاحظة' });
    const seg = (items, get, set, label) => {
      const bs = items.map(([v, t]) => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(get() === v), onClick: () => { set(v); bs.forEach((b, i) => b.setAttribute('aria-pressed', String(items[i][0] === get()))); } }, t));
      return h('div', { class: 'sbseg', role: 'group', 'aria-label': label }, bs);
    };
    const S3 = [['quant', 'كمي'], ['verbal', 'لفظي'], ['both', 'الاثنان']];
    const hasSub = u.sub_status === 'trial' || u.sub_status === 'paid';
    return h('div', { class: 'sb-ed' },
      h('b', null, 'قسم الطالب'),
      seg([...S3, ['', 'بلا قسم']], () => sec, (v) => { sec = v; }, 'قسم الطالب'),
      h('button', { class: 'btn', type: 'button', onClick: () => act('/api/admin/student/section', { id: u.id, section: sec || null }, 'حُفظ القسم') }, 'حفظ القسم'),
      h('b', null, hasSub ? 'تمديد الاشتراك' : 'منح اشتراك'),
      seg(S3, () => subSec, (v) => { subSec = v; }, 'قسم الاشتراك'),
      seg([['trial', 'تجريبي'], ['paid', 'مدفوع']], () => status, (v) => { status = v; }, 'نوع الاشتراك'),
      h('label', null, 'عدد الأيام', days), h('label', null, 'ملاحظة', note),
      h('button', { class: 'btn primary', type: 'button', onClick: () => {
        const d = Math.round(Number(String(days.value).replace(/[٠-٩]/g, (c) => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)))); if (!(d >= 1 && d <= 730)) { toast('أدخل عدد أيام بين ١ و٧٣٠'); return; }
        act('/api/admin/subscription', { user_id: u.id, section: subSec, days: d, status, source: 'admin', note: note.value.trim() || undefined }, hasSub ? 'مُدّد الاشتراك' : 'مُنح الاشتراك');
      } }, hasSub ? 'تمديد' : 'منح الاشتراك'),
      hasSub ? h('button', { class: 'btn ghost danger', type: 'button', onClick: () => { if (confirm('إلغاء اشتراك ' + u.name + '؟')) act('/api/admin/subscription/cancel', u.sub_id != null || u.subscription_id != null ? { id: u.sub_id ?? u.subscription_id } : { user_id: u.id }, 'أُلغي الاشتراك'); } }, 'إلغاء الاشتراك') : null,
      h('button', { class: 'btn ghost', type: 'button', onClick: () => { open = null; draw(); } }, 'إغلاق'));
  };

  const rowEl = (u) => {
    const st = subState(u), wa = waUrl(u.phone, `السلام عليكم ${u.name}، معك فريق أفق قدرات. حبّينا نطمئن عليك ونتابع معك في التدريب، وإن احتجت أي مساعدة فنحن بخدمتك. بالتوفيق.`);
    const sec = u.effective_section;
    return h('div', { class: 'sb-row' },
      h('div', { class: 'top' }, h('div', { class: 'grow' }, h('b', null, u.name || '—'), h('div', { class: 'muted small', style: 'direction:ltr;text-align:right' }, AR(u.phone || ''))),
        h('span', { class: `badge ${STATE_CLS[st]}` }, STATE_LABEL[st])),
      h('div', { class: 'meta small muted' },
        h('span', { class: 'badge' }, sec ? 'القسم: ' + SECTION_LABEL[sec] + (u.section ? '' : ' (مستنتج)') : 'بلا قسم'),
        u.ends_at ? h('span', null, 'ينتهي ' + day(u.ends_at)) : null,
        u.source ? h('span', null, 'المصدر: ' + (SRC[u.source] || u.source)) : null,
        h('span', null, 'آخر دخول: ' + ago(u.last_login_at))),
      h('div', { class: 'acts' },
        h('button', { class: 'btn primary', type: 'button', 'aria-expanded': String(open === u.id), onClick: () => { open = open === u.id ? null : u.id; draw(); } }, 'إدارة'),
        wa ? h('a', { class: 'btn', href: wa, target: '_blank', rel: 'noopener' }, 'واتساب') : null),
      open === u.id ? editor(u) : null);
  };

  const draw = () => {
    cards.replaceChildren(...countsFor().map(([t, n]) => h('div', { class: 'tile' }, h('b', null, AR(n)), h('span', null, t))));
    chips.replaceChildren(...FILTERS.map(([k, t]) => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(filter === k), onClick: () => { filter = k; draw(); } }, t)));
    const fn = (FILTERS.find((f) => f[0] === filter) || FILTERS[0])[2];
    const qq = q.trim().replace(/[٠-٩]/g, (c) => '٠١٢٣٤٥٦٧٨٩'.indexOf(c));
    const shown = rows.filter(fn).filter((u) => !qq || String(u.name || '').includes(qq) || String(u.phone || '').includes(qq));
    list.replaceChildren(h('small', { class: 'muted' }, `${AR(shown.length)} من ${AR(rows.length)}`), ...(shown.length ? shown.map(rowEl) : [h('div', { class: 'card empty small' }, 'لا نتائج.')]));
  };

  const search = h('input', { class: 'sb-q', type: 'search', placeholder: 'ابحث بالاسم أو الجوال', 'aria-label': 'بحث', onInput: (e) => { q = e.target.value; open = null; draw(); } });
  async function load(keep) {
    if (!keep) body.replaceChildren(h('small', { class: 'muted' }, 'جارٍ التحميل…'));
    const r = await call('/api/admin/subscribers?limit=500');
    if (r.status !== 200) { body.replaceChildren(h('div', { class: 'card empty small' }, r.status === 401 || r.status === 403 ? 'يلزم الرقم السري للمشرف.' : 'تعذّر تحميل المشتركين.'), h('button', { class: 'btn', type: 'button', onClick: () => load() }, 'إعادة المحاولة')); return; }
    rows = r.data.subscribers || r.data.rows || r.data.students || []; counts = r.data.counts || {};
    body.replaceChildren(cards, search, chips, list, h('button', { class: 'btn ghost', type: 'button', onClick: () => load(true) }, 'تحديث'));
    draw();
  }
  load();
  return root;
}
