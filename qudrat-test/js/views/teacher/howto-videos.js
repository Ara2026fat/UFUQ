/**
 * دليل مصوّر للأستاذ: كيف يحذف الفيديو ويسترجعه، خطوة بخطوة (صورة + كتابة).
 * ARAFAT ALRAJHI © 2026
 */
import { h } from '../../core/dom.js';

const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const STEPS = [
  { t: 'افتح الإعدادات', d: ['اضغط أيقونة الإعدادات ⚙ في أعلى الشاشة.'] },
  { t: 'ادخل بوضع الفريق', d: ['انزل إلى «دخول الفريق» واضغط «دخول».', 'اكتب رقمك السري المكوّن من ٦ أرقام.', 'اضغط «دخول» وستفتح لوحة الفريق.'] },
  { t: 'افتح الفيديوهات', d: ['من لوحة الفريق اضغط بطاقة «الفيديوهات 🎬».'] },
  { t: 'اختر الفيديو واحذفه', d: ['ابحث برقم السؤال مثل ٣٠٦، وهذا اختياري.', 'اضغط الصورة ▶ لتشاهد الفيديو وتتأكد منه.', 'اضغط «🗑 حذف».'] },
  { t: 'أكّد الحذف', d: ['اقرأ عنوان الفيديو ثم اضغط «موافق».', 'يختفي الفيديو عند كل الطلاب، ولا يُمحى نهائياً.'] },
  { t: 'حذفت بالخطأ؟ استرجعه', d: ['افتح «🗑 سلة المحذوفات».', 'اضغط «↩ استرجاع» فيرجع الفيديو لكل الطلاب.'] },
];

function guideView({ title: pageTitle, intro, prefix, steps: STEPS, endLabel, endHash }) {
  let i = 0;
  const img = h('img', { class: 'ht-img', alt: '' });
  const title = h('h2', { class: 'ht-t' });
  const list = h('ol', { class: 'ht-l' });
  const count = h('span', { class: 'ht-c' });
  const dots = h('div', { class: 'ht-dots', 'aria-hidden': 'true' }, STEPS.map((_, k) => h('i', { onClick: () => go(k) })));
  const prev = h('button', { type: 'button', class: 'btn ghost', onClick: () => go(i - 1) }, 'السابق');
  const next = h('button', { type: 'button', class: 'btn primary', onClick: () => (i === STEPS.length - 1 ? (location.hash = endHash) : go(i + 1)) }, 'التالي');
  function go(k) {
    i = Math.max(0, Math.min(STEPS.length - 1, k));
    const s = STEPS[i];
    img.src = `media/guide/${prefix}-${i + 1}.jpg`; img.alt = `الخطوة ${AR(i + 1)}: ${s.t}`;
    title.textContent = `${AR(i + 1)}. ${s.t}`;
    list.replaceChildren(...s.d.map((x) => h('li', null, x)));
    count.textContent = `${AR(i + 1)} من ${AR(STEPS.length)}`;
    [...dots.children].forEach((d, k2) => d.classList.toggle('on', k2 <= i));
    prev.disabled = i === 0;
    next.textContent = i === STEPS.length - 1 ? endLabel : 'التالي';
    if (i < STEPS.length - 1) { const n = new Image(); n.src = `media/guide/${prefix}-${i + 2}.jpg`; }
    window.scrollTo(0, 0);
  }
  const root = h('div', { class: 'stack ht' },
    h('div', { class: 'page-head' }, h('h1', null, pageTitle), h('p', { class: 'muted' }, intro)),
    h('div', { class: 'row-wrap', style: 'align-items:center;justify-content:space-between' }, title, count),
    dots, img, list,
    h('div', { class: 'row-wrap ht-nav' }, prev, next));
  go(0);
  return root;
}

export const howtoVideosView = () => guideView({ title: 'كيف أحذف فيديو؟', intro: 'اتبع الخطوات بالترتيب، وكل خطوة بصورة وكتابة.', prefix: 'del', steps: STEPS, endLabel: 'افتح صفحة الفيديوهات', endHash: '#/t/videos' });

const UP_STEPS = [
  { t: 'افتح الإعدادات', d: ['اضغط أيقونة الإعدادات ⚙ في أعلى الشاشة.'] },
  { t: 'ادخل بوضع الفريق', d: ['انزل إلى «دخول الفريق» واضغط «دخول».', 'اكتب رقمك السري المكوّن من ٦ أرقام.', 'اضغط «دخول» وستفتح لوحة الفريق.'] },
  { t: 'افتح رفع فيديو', d: ['من لوحة الفريق اضغط بطاقة «رفع فيديو».'] },
  { t: 'اختر الوحدة واكتب العنوان', d: ['اختر الوحدة التي سيظهر فيها الفيديو.', 'اختر المرحلة، وغالباً «ركن الأستاذ».', 'اكتب عنواناً واضحاً مثل: حل السؤال ١٢٠.'] },
  { t: 'اختر الفيديو وارفعه', d: ['اضغط المربع المنقّط واختر الفيديو من جوالك (حتى ٩٥ ميجابايت).', 'اضغط «ارفع الفيديو» وانتظر دون أن تغلق الصفحة.'] },
  { t: 'ظهرت «تم الرفع»؟ انتهيت', d: ['تظهر رسالة «تم الرفع»، ويظهر الفيديو للطلاب فوراً.', 'رفعته بالخطأ؟ احذفه من بطاقة «الفيديوهات» ويمكنك استرجاعه.'] },
];
export const howtoUploadView = () => guideView({ title: 'كيف أرفع فيديو؟', intro: 'اتبع الخطوات بالترتيب، وكل خطوة بصورة وكتابة.', prefix: 'up', steps: UP_STEPS, endLabel: 'افتح صفحة رفع فيديو', endHash: '#/t/upload' });
