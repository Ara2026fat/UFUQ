/**
 * رفع فيديو من جوال الأستاذ إلى الخادم (R2). يظهر للطلاب فوراً في الوحدة والمرحلة المختارة.
 * ARAFAT ALRAJHI © 2026
 */
import { h, toast } from '../../core/dom.js';
import { API_BASE } from '../../core/config.js';
import { getUnits, staffToken } from '../../store/ustaz.js';
import { scopeAllowsTopic, staffScope } from '../../core/staff-scope.js';

const MAX = 95 * 1024 * 1024;
const STAGES_Q = [['corner', 'ركن الأستاذ'], ['idea', 'الفكرة'], ['rule', 'القاعدة'], ['example', 'مثال محلول']];
const STAGES_V = [['corner', 'ركن الأستاذ'], ['idea', 'الفكرة'], ['rule', 'الطريقة'], ['example', 'مثال محلول']];

/** صورة غلاف من الثانية الأولى للفيديو (jpeg صغير). */
function posterOf(file) {
  return new Promise((res) => {
    const v = document.createElement('video'); const url = URL.createObjectURL(file);
    const done = (b, d) => { URL.revokeObjectURL(url); res({ blob: b, dur: d }); };
    v.muted = true; v.playsInline = true; v.preload = 'metadata'; v.src = url;
    v.onerror = () => done(null, 0);
    v.onloadedmetadata = () => { v.currentTime = Math.min(1, (v.duration || 2) / 3); };
    v.onseeked = () => {
      try {
        const w = 480, hh = Math.round((v.videoHeight / v.videoWidth) * w) || 270;
        const c = document.createElement('canvas'); c.width = w; c.height = hh; c.getContext('2d').drawImage(v, 0, 0, w, hh);
        c.toBlob((b) => done(b, Math.round(v.duration || 0)), 'image/jpeg', 0.7);
      } catch { done(null, Math.round(v.duration || 0)); }
    };
    setTimeout(() => done(null, 0), 15000);
  });
}

function send(path, token, body, type, onProg) {
  return new Promise((res) => {
    const x = new XMLHttpRequest(); x.open('POST', API_BASE + path);
    x.setRequestHeader('Authorization', 'Bearer ' + token); x.setRequestHeader('Content-Type', type);
    if (onProg) x.upload.onprogress = (e) => e.lengthComputable && onProg(e.loaded / e.total);
    x.onload = () => { let d = {}; try { d = JSON.parse(x.responseText); } catch { /* */ } res({ status: x.status, data: d }); };
    x.onerror = () => res({ status: 0, data: {} });
    x.send(body);
  });
}

export function uploadView() {
  const root = h('div', { class: 'stack' });
  const unitSel = h('select', { 'aria-label': 'الوحدة' });
  const stageSel = h('select', { 'aria-label': 'المرحلة' }, (staffScope() === 'verbal' ? STAGES_V : STAGES_Q).map(([v, t]) => h('option', { value: v }, t)));
  const title = h('input', { type: 'text', maxlength: 200, placeholder: 'عنوان الفيديو، مثال: حل السؤال ١٢٠ — مساحة المستطيل', 'aria-label': 'العنوان' });
  const file = h('input', { type: 'file', accept: 'video/*', 'aria-label': 'الفيديو', class: 'up-file' });
  const pickTxt = h('span', null, '🎬 اضغط لاختيار الفيديو من جوالك');
  const pick = h('label', { class: 'up-pick' }, pickTxt, file);
  file.addEventListener('change', () => { const f = file.files && file.files[0]; pickTxt.textContent = f ? `تم اختيار الفيديو — ${(f.size / 1048576).toFixed(1).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d])} ميجابايت` : '🎬 اضغط لاختيار الفيديو من جوالك'; });
  const bar = h('progress', { max: 1, value: 0, hidden: true, style: 'width:100%' });
  const msg = h('small', { class: 'muted' });
  const go = h('button', { type: 'button', class: 'btn primary block' }, 'ارفع الفيديو');
  go.onclick = async () => {
    const f = file.files && file.files[0]; const t = title.value.trim();
    if (!f) { toast('اختر الفيديو أولاً'); return; }
    if (t.length < 2) { toast('اكتب عنواناً للفيديو'); return; }
    if (f.size > MAX) { msg.textContent = 'الفيديو أكبر من ٩٥ ميجابايت. قصّه أو اضغطه ثم أعد المحاولة.'; return; }
    const token = await staffToken(false); if (!token) { msg.textContent = 'أدخل الرقم السري للأستاذ ثم أعد المحاولة.'; return; }
    go.disabled = true; bar.hidden = false; bar.value = 0; msg.textContent = 'جارٍ الرفع… لا تغلق الصفحة';
    const { blob, dur } = await posterOf(f);
    const type = ['video/mp4', 'video/webm', 'video/quicktime'].includes(f.type) ? f.type : 'video/mp4';
    const q = new URLSearchParams({ unit: unitSel.value, stage: stageSel.value, title: t, dur: String(dur) });
    const r = await send('/api/up/video?' + q, token, f, type, (p) => { bar.value = p; });
    if (r.status === 200 && r.data.id) {
      if (blob) await send('/api/up/poster?id=' + r.data.id, token, blob, 'image/jpeg');
      msg.textContent = 'تم الرفع. الفيديو ظاهر للطلاب الآن.'; title.value = ''; file.value = ''; pickTxt.textContent = '🎬 اضغط لاختيار الفيديو من جوالك'; toast('تم رفع الفيديو');
    } else if (r.status === 401 || r.status === 403) { try { sessionStorage.removeItem('qk_stok'); localStorage.removeItem('qk_adm'); } catch { /* */ } msg.textContent = 'الرقم السري غير صحيح، أعد المحاولة.'; }
    else if (r.status === 503) msg.textContent = 'تخزين الفيديو غير مفعّل بعد على الخادم.';
    else msg.textContent = (r.data && r.data.error) || 'تعذّر الرفع. تأكد من الاتصال وأعد المحاولة.';
    go.disabled = false; bar.hidden = true;
  };
  getUnits().then((d) => unitSel.replaceChildren(...Object.entries(d.units || {}).filter(([id, u]) => scopeAllowsTopic(u.topic || id)).map(([id, u]) => h('option', { value: id }, u.title || id))));
  root.append(h('div', { class: 'page-head' }, h('h1', null, 'رفع فيديو'), h('p', { class: 'muted' }, 'من جوالك مباشرة، ويظهر للطلاب فوراً. الحد ٩٥ ميجابايت.')),
    h('div', { class: 'card stack' },
      h('label', { class: 'up-l' }, h('b', null, '١) الوحدة'), unitSel), h('label', { class: 'up-l' }, h('b', null, '٢) المرحلة'), stageSel), h('label', { class: 'up-l' }, h('b', null, '٣) عنوان الفيديو'), title), h('div', { class: 'up-l' }, h('b', null, '٤) الفيديو'), pick), go, bar, msg),
    h('a', { class: 'btn ghost', href: '#/t/howto-upload' }, 'كيف أرفع فيديو؟ (دليل مصوّر)'),
    h('a', { class: 'btn ghost', href: '#/t/videos' }, 'إدارة الفيديوهات (حذف واسترجاع)'));
  return root;
}
