/**
 * التقارير الأسبوعية: بطاقة A4 ملوّنة تُرسم على canvas وتُصدَّر PNG/PDF وتُشارك على واتساب (يدوياً من المشرف).
 * ARAFAT ALRAJHI © 2026
 */
import { h, toast } from '../../core/dom.js';
import { api } from '../../core/auth.js';
import { staffToken } from '../../store/ustaz.js';
import { topicTitle } from '../../data/taxonomy.js';

const AR = (n) => String(n ?? 0); // أرقام لاتينية في البطاقة: أوضح في الصفر وأسهل للقراءة على واتساب
const U = (p) => new URL(p, import.meta.url).href;
const C = { navy: '#0F2557', navy2: '#2A4586', paper: '#FAF6EC', line: '#E6DDC8', gold: '#B5821A', gold2: '#E9B64A', soft: '#F6E8BC', green: '#17766A', red: '#B3392F', ok: '#2E7D32', ink: '#1B2540', mute: '#6B7390' };
const W = 794, H = 1123, S = 2;
const SCOPES = [['all', 'المنصة كاملة'], ['quant', 'القسم الكمي'], ['verbal', 'القسم اللفظي']];
const TITLE = { all: 'تقرير المنصة', quant: 'تقرير القسم الكمي', verbal: 'تقرير القسم اللفظي' };
const ACC = { all: C.navy, quant: C.navy, verbal: C.green };

let fontsP = null;
function loadFonts() {
  if (fontsP) return fontsP;
  const list = [['Amiri', 700, 'amiri-arabic-700-normal'], ['Amiri', 400, 'amiri-arabic-400-normal'], ['Tajawal', 700, 'tajawal-arabic-700-normal'], ['Tajawal', 500, 'tajawal-arabic-500-normal'], ['AmiriL', 400, 'amiri-latin-400-normal']];
  fontsP = Promise.all(list.map(async ([fam, w, f]) => { const ff = new FontFace(fam, `url(${U(`../../../fonts/${f}.woff2`)})`, { weight: String(w) }); await ff.load(); document.fonts.add(ff); })).catch(() => null);
  return fontsP;
}
const loadImg = (src) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });

const fmtDay = (ms) => AR(new Date(ms).toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { timeZone: 'Asia/Riyadh', day: 'numeric', month: 'long' }));
const WD = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const wd = (day) => WD[new Date(day + 'T12:00:00Z').getUTCDay()];
const pct = (x) => (x == null ? '—' : '\u200E' + Math.round(x * 100) + '%\u200E');
function delta(cur, prev, kind = 'n') {
  if (kind === 'acc') { if (cur == null || prev == null) return null; const d = Math.round((cur - prev) * 100); return { v: d, t: `${d > 0 ? '▲' : d < 0 ? '▼' : '='} ${AR(Math.abs(d))} نقطة` }; }
  if (cur == null || prev == null) return null;
  if (!prev) return cur ? { v: 1, t: 'جديد هذا الأسبوع' } : { v: 0, t: '= كالأسبوع الماضي' };
  const d = Math.round(((cur - prev) / prev) * 100);
  return { v: d, t: `${d > 0 ? '▲' : d < 0 ? '▼' : '='} ${AR(Math.abs(d))}٪` };
}

/* ---------- أدوات الرسم ---------- */
function mk() {
  const cv = document.createElement('canvas'); cv.width = W * S; cv.height = H * S;
  const x = cv.getContext('2d'); x.scale(S, S); x.direction = 'rtl';
  const rr = (a, b, w, hh, r, fill, stroke) => { x.beginPath(); x.roundRect(a, b, w, hh, r); if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = 1.2; x.stroke(); } };
  const t = (s, a, b, { size = 16, fam = 'Tajawal', w = 700, color = C.ink, align = 'right', max } = {}) => {
    x.font = `${w} ${size}px ${fam}, sans-serif`; x.fillStyle = color; x.textAlign = align; x.textBaseline = 'alphabetic';
    let sz = size; if (max) while (x.measureText(s).width > max && sz > 9) { sz -= 1; x.font = `${w} ${sz}px ${fam}, sans-serif`; }
    x.fillText(String(s), a, b);
  };
  return { cv, x, rr, t };
}

/* ---------- أيقونات مرسومة (بلا إيموجي حتى تثبت على كل الأجهزة) ---------- */
function icon(x, kind, cx, cy, r, col) {
  x.save(); x.fillStyle = col; x.strokeStyle = col; x.lineWidth = r * 0.22; x.lineCap = 'round'; x.lineJoin = 'round';
  if (kind === 'star') { x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr2 = i % 2 ? r * 0.45 : r; x.lineTo(cx + Math.cos(a) * rr2, cy + Math.sin(a) * rr2); } x.closePath(); x.fill(); }
  else if (kind === 'flame') { x.beginPath(); x.moveTo(cx, cy - r); x.bezierCurveTo(cx + r * 0.2, cy - r * 0.4, cx + r * 0.95, cy - r * 0.1, cx + r * 0.7, cy + r * 0.55); x.bezierCurveTo(cx + r * 0.5, cy + r, cx - r * 0.5, cy + r, cx - r * 0.7, cy + r * 0.5); x.bezierCurveTo(cx - r * 0.95, cy, cx - r * 0.3, cy - r * 0.4, cx, cy - r); x.fill(); x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.ellipse(cx, cy + r * 0.5, r * 0.28, r * 0.38, 0, 0, 7); x.fill(); }
  else if (kind === 'target') { for (const [k, f] of [[1, 0], [0.62, 1], [0.26, 0]]) { x.beginPath(); x.arc(cx, cy, r * k, 0, 7); x.fillStyle = f ? '#fff' : col; x.fill(); } x.beginPath(); x.arc(cx, cy, r, 0, 7); x.stroke(); }
  else if (kind === 'users') { x.beginPath(); x.arc(cx, cy - r * 0.35, r * 0.42, 0, 7); x.fill(); x.beginPath(); x.arc(cx, cy + r * 0.95, r * 0.85, Math.PI * 1.15, Math.PI * 1.85); x.lineWidth = r * 0.5; x.stroke(); }
  else if (kind === 'clock') { x.beginPath(); x.arc(cx, cy, r * 0.9, 0, 7); x.stroke(); x.beginPath(); x.moveTo(cx, cy - r * 0.5); x.lineTo(cx, cy); x.lineTo(cx + r * 0.4, cy + r * 0.25); x.stroke(); }
  else if (kind === 'book') { x.beginPath(); x.moveTo(cx, cy - r * 0.6); x.quadraticCurveTo(cx - r * 0.6, cy - r * 0.85, cx - r, cy - r * 0.55); x.lineTo(cx - r, cy + r * 0.65); x.quadraticCurveTo(cx - r * 0.6, cy + r * 0.4, cx, cy + r * 0.7); x.quadraticCurveTo(cx + r * 0.6, cy + r * 0.4, cx + r, cy + r * 0.65); x.lineTo(cx + r, cy - r * 0.55); x.quadraticCurveTo(cx + r * 0.6, cy - r * 0.85, cx, cy - r * 0.6); x.closePath(); x.fill(); }
  else if (kind === 'up' || kind === 'down') { const sg = kind === 'up' ? -1 : 1; x.beginPath(); x.moveTo(cx, cy + sg * r); x.lineTo(cx - r, cy - sg * r * 0.7); x.lineTo(cx + r, cy - sg * r * 0.7); x.closePath(); x.fill(); }
  x.restore();
}

const N = (n) => (n == null ? '—' : n >= 10000 ? (n / 1000).toFixed(n >= 100000 ? 0 : 1).replace('.0', '') + 'K' : Math.round(n).toLocaleString('en-US'));
const PC = (x) => (x == null ? '—' : Math.round(x * 100) + '%');
const SKY = {
  up: ['#0B1D4A', '#1B3677', '#3F5A9C', '#C99B3E'],
  warn: ['#0B1D4A', '#1B3677', '#4A5586', '#D08A3A'],
  down: ['#1E1A33', '#3A2A45', '#7A4A4F', '#C9703A'],
};
function verdict(d) {
  const { cur, prev } = d;
  if (!cur.attempts) return ['down', 'لا نشاط هذا الأسبوع', '#FF8D80'];
  const accDrop = cur.accuracy != null && prev.accuracy != null ? (prev.accuracy - cur.accuracy) * 100 : 0;
  const q = prev.attempts ? (cur.attempts - prev.attempts) / prev.attempts : 0, a = prev.active ? (cur.active - prev.active) / prev.active : 0;
  if (accDrop >= 5 || q <= -0.25) return ['down', 'تراجع واضح', '#FF8D80'];
  if (q < -0.1 || a < -0.1) return ['warn', 'يحتاج انتباهاً', '#FFD36B'];
  return ['up', 'في صعود', '#8FE3A0'];
}

function draw(d, scope, logo, label) {
  const { cv, x, rr, t } = mk();
  const { cur, prev } = d, full = !!d.subs;
  const [vk, vtxt, vcol] = verdict(d);
  const HZ = 440, CX = 397, NUM = 'AmiriL';
  const num = (str, a, b, o = {}) => { // أرقام لاتينية بخط أميري مع حدّ خفيف ليبدو أثقل
    const size = o.size || 40; x.font = `400 ${size}px ${NUM}, serif`; x.textAlign = o.align || 'right'; x.direction = 'ltr';
    x.fillStyle = o.color || C.ink; x.strokeStyle = o.color || C.ink; x.lineWidth = o.stroke ?? 1.1; x.textBaseline = 'alphabetic';
    x.strokeText(String(str), a, b); x.fillText(String(str), a, b); x.direction = 'rtl';
  };
  // السماء
  const sk = SKY[vk], sg = x.createLinearGradient(0, 0, 0, HZ); sg.addColorStop(0, sk[0]); sg.addColorStop(.5, sk[1]); sg.addColorStop(.86, sk[2]); sg.addColorStop(1, sk[3]);
  x.fillStyle = C.paper; x.fillRect(0, 0, W, H); x.fillStyle = sg; x.fillRect(0, 0, W, HZ);
  x.save(); x.beginPath(); x.rect(0, 0, W, HZ); x.clip();
  const glow = x.createRadialGradient(CX, HZ, 0, CX, HZ, 330); glow.addColorStop(0, 'rgba(246,210,122,.55)'); glow.addColorStop(.45, 'rgba(246,210,122,.16)'); glow.addColorStop(1, 'rgba(246,210,122,0)');
  x.fillStyle = glow; x.fillRect(0, 0, W, HZ);
  for (const [sx, sy, sr] of [[80, 150, 1.4], [150, 110, 1.1], [300, 140, 1.5], [420, 130, 1.2], [520, 100, 1.1], [600, 160, 1.5], [700, 220, 1.3], [60, 260, 1.2], [740, 130, 1.4], [220, 220, 1.1]]) { x.beginPath(); x.arc(sx, sy, sr, 0, 7); x.fillStyle = 'rgba(255,255,255,.8)'; x.fill(); }
  x.lineWidth = 1; x.strokeStyle = 'rgba(255,255,255,.07)'; for (const r of [190, 250, 310]) { x.beginPath(); x.arc(CX, HZ, r, Math.PI, 0); x.stroke(); }
  // الأشعة = أيام الأسبوع (الأقدم يميناً)
  const days = d.daily.slice(-7), n = days.length, mx = Math.max(1, ...days.map((r) => r.attempts));
  const bestI = days.length ? days.reduce((m, r, i) => (r.attempts > days[m].attempts ? i : m), 0) : -1;
  days.forEach((r, i) => {
    const a = n === 1 ? 90 : 14 + i * (152 / Math.max(1, n - 1)), rad = a * Math.PI / 180, best = i === bestI && r.attempts > 0, r0 = 154;
    const len = r.attempts ? 24 + 70 * (r.attempts / mx) : 8, ca = Math.cos(rad), sa = Math.sin(rad);
    const x0 = CX + r0 * ca, y0 = HZ - r0 * sa, x1 = CX + (r0 + len) * ca, y1 = HZ - (r0 + len) * sa;
    const lg = x.createLinearGradient(x0, y0, x1, y1); lg.addColorStop(0, best ? C.gold2 : 'rgba(255,255,255,.75)'); lg.addColorStop(1, best ? C.gold2 : 'rgba(255,255,255,.12)');
    x.lineCap = 'round'; x.lineWidth = best ? 20 : 16; x.strokeStyle = r.attempts ? lg : 'rgba(255,255,255,.25)'; if (!r.attempts) x.setLineDash([2, 7]);
    x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke(); x.setLineDash([]);
    if (r.attempts) { const rl = r0 + len + 22 + 20 * ca * ca; num(N(r.attempts), CX + rl * ca, HZ - rl * sa + 6, { size: best ? 21 : 17, align: 'center', color: best ? C.gold2 : '#fff', stroke: .6 }); }
    const ex = CX + 338 * ca, ey = HZ - 292 * sa; t(wd(r.day), ex, ey, { size: 13, align: 'center', color: best ? '#fff' : 'rgba(255,255,255,.62)', w: best ? 700 : 500 });
  });
  // الشمس
  x.beginPath(); x.arc(CX, HZ, 150, Math.PI, 0); const hg = x.createRadialGradient(CX, HZ, 60, CX, HZ, 150); hg.addColorStop(0, 'rgba(255,230,160,.45)'); hg.addColorStop(1, 'rgba(255,230,160,0)'); x.fillStyle = hg; x.fill();
  x.lineCap = 'round'; x.lineWidth = 14; x.strokeStyle = 'rgba(255,255,255,.2)'; x.beginPath(); x.arc(CX, HZ, 138, Math.PI, 0); x.stroke();
  const acc = cur.accuracy;
  if (acc != null) {
    x.strokeStyle = acc >= .7 ? '#8FE3A0' : acc >= .5 ? '#FFD36B' : '#FF8D80'; x.beginPath(); x.arc(CX, HZ, 138, 0, -Math.PI * Math.max(0.02, acc), true); x.stroke();
    const ta = -Math.PI * .7; x.lineWidth = 2.5; x.strokeStyle = '#fff'; x.lineCap = 'butt'; x.beginPath(); x.moveTo(CX + 126 * Math.cos(ta), HZ + 126 * Math.sin(ta)); x.lineTo(CX + 152 * Math.cos(ta), HZ + 152 * Math.sin(ta)); x.stroke();
  }
  x.beginPath(); x.arc(CX, HZ, 118, Math.PI, 0); const bg = x.createRadialGradient(CX, HZ - 30, 0, CX, HZ - 30, 125); bg.addColorStop(0, '#FFF1C4'); bg.addColorStop(.6, '#F6D27A'); bg.addColorStop(1, '#E9B64A'); x.fillStyle = bg; x.fill();
  x.restore();
  num(acc == null ? '—' : PC(acc), CX, 402, { size: acc == null ? 64 : 76, align: 'center', color: C.navy, stroke: 1.4 });
  t('دقة الإجابات', CX, 430, { size: 15, align: 'center', color: C.navy });
  // الترويسة
  t('أسبوعك في أفق', W - 40, 64, { size: 44, fam: 'Amiri', color: '#fff' });
  const pl = `${fmtDay(d.from)} – ${fmtDay(d.to)}`; x.font = '700 14px Tajawal'; const pw = x.measureText(pl).width + 34; rr(W - 40 - pw, 78, pw, 30, 15, C.gold2); t(pl, W - 40 - pw / 2, 99, { size: 14, align: 'center', color: C.navy });
  t(TITLE[scope], 40, 44, { size: 15, align: 'left', color: 'rgba(255,255,255,.8)', w: 500 });
  x.font = '700 13.5px Tajawal'; const vw = x.measureText(vtxt).width + 52; rr(40, 62, vw, 30, 15, 'rgba(255,255,255,.14)', 'rgba(255,255,255,.35)'); x.beginPath(); x.arc(40 + 20, 77, 5, 0, 7); x.fillStyle = vcol; x.fill(); t(vtxt, 40 + vw - 14, 82, { size: 13.5, color: '#fff' });
  if (logo) { x.save(); x.globalAlpha = .95; rr(40, 104, 64, 50, 12, 'rgba(255,255,255,.95)'); x.drawImage(logo, 44, 108, 56, 42); x.restore(); }
  // خط الأفق
  x.fillStyle = C.gold2; x.fillRect(0, HZ, W, 3); const gg = x.createLinearGradient(0, HZ + 3, 0, HZ + 17); gg.addColorStop(0, '#F3E3B0'); gg.addColorStop(1, C.paper); x.fillStyle = gg; x.fillRect(0, HZ + 3, W, 14);
  const pill = (rightX, cy, dl, unit = '') => { if (!dl || (!dl.v && prev.attempts)) return; const up = dl.v >= 0, col = up ? C.ok : C.red, txt = unit ? `${Math.abs(dl.v)} ${unit}` : (dl.t.includes('جديد') ? 'جديد' : Math.abs(dl.v) + '%'); x.font = '700 14px Tajawal'; const w2 = x.measureText(txt).width + 44; rr(rightX - w2, cy - 14, w2, 28, 14, up ? '#E3F2E4' : '#F8E1DE'); icon(x, up ? 'up' : 'down', rightX - 18, cy, 6, col); t(txt, rightX - 32, cy + 5, { size: 14, color: col }); };
  const dAcc = delta(cur.accuracy, prev.accuracy, 'acc'); if (dAcc && dAcc.v) pill(CX + 56, 480, dAcc, 'نقطة');
  // الأرض
  num(N(cur.attempts), 750, 564, { size: cur.attempts > 99999 ? 70 : 86, color: C.navy, stroke: 1.5 });
  t('سؤال تم حلّه', 750, 592, { size: 20, color: C.mute, w: 500 });
  pill(530, 584, delta(cur.attempts, prev.attempts));
  if (full && cur.hours != null) {
    rr(44, 500, 300, 104, 22, '#fff', C.line); icon(x, 'clock', 84, 536, 20, C.navy2);
    num(cur.hours >= 100 ? Math.round(cur.hours) : cur.hours.toFixed(1), 320, 556, { size: 50, color: C.navy2, stroke: 1 }); t('ساعة تدرّب', 320, 586, { size: 15, color: C.mute, w: 500 });
    const dh = delta(cur.hours, prev.hours); if (dh && dh.v) pill(190, 586, dh);
  } else {
    rr(44, 500, 300, 104, 22, '#fff', C.line); icon(x, 'users', 84, 540, 20, C.green); num(N(cur.active), 320, 556, { size: 50, color: C.green, stroke: 1 }); t('طالب نشط', 320, 586, { size: 15, color: C.mute, w: 500 });
  }
  // إشارات المرور
  const lvl = (v, a, b) => (v <= a ? C.ok : v <= b ? '#D98A1C' : C.red);
  const regs = full ? d.registered : cur.active + d.inactive, abs = regs ? d.inactive / regs : 0;
  const sig = [['طلاب نشطون', N(cur.active), full ? `من ${N(d.registered)} مسجّل` : 'هذا الأسبوع', C.ok, delta(cur.active, prev.active)],
    ['غائبون 7 أيام+', N(d.inactive), `${Math.round(abs * 100)}% من الطلاب`, lvl(abs, .05, .2), null],
    ...(full ? [['ينتهي اشتراكهم', N(d.subs.expiring_7d), 'خلال 7 أيام', d.subs.expiring_7d === 0 ? C.ok : d.subs.expiring_7d < 5 ? '#D98A1C' : C.red, null]] : []),
    ['مسجّلون جدد', N(cur.new_students), 'هذا الأسبوع', cur.new_students > 0 ? C.ok : '#D98A1C', delta(cur.new_students, prev.new_students)]];
  const sw = (W - 80 - (sig.length - 1) * 10) / sig.length;
  sig.forEach(([lb, v, note, col, dl], i) => {
    const bx = W - 40 - sw - i * (sw + 10), by = 614; rr(bx, by, sw, 102, 18, '#fff', C.line); x.save(); x.beginPath(); x.roundRect(bx, by, sw, 102, 18); x.clip(); x.fillStyle = col; x.fillRect(bx, by, sw, 7); x.restore();
    x.beginPath(); x.arc(bx + sw - 22, by + 28, 11, 0, 7); x.fillStyle = col + '2E'; x.fill(); x.beginPath(); x.arc(bx + sw - 22, by + 28, 6, 0, 7); x.fillStyle = col; x.fill();
    t(lb, bx + sw - 40, by + 33, { size: 13.5, color: C.mute, w: 500, max: sw - 56 }); num(v, bx + sw - 14, by + 74, { size: String(v).length > 5 ? 34 : 44, color: C.ink, stroke: 1 });
    t(note, bx + sw - 14, by + 94, { size: 11.5, color: C.mute, w: 500, max: sw - 80 });
    if (dl && dl.v) { const up = dl.v > 0; icon(x, up ? 'up' : 'down', bx + 18, by + 90, 5, up ? C.ok : C.red); num(Math.abs(dl.v) + '%', bx + 30, by + 95, { size: 13, align: 'left', color: up ? C.ok : C.red, stroke: .4 }); }
  });
  let y = 732;
  if (full) {
    rr(40, y, W - 80, 84, 20, '#fff', C.line);
    const ys = y + 32, nodes = [[640, d.registered, 'مسجّلون', C.navy2], [397, d.subs.trial, 'تجريبي', C.gold], [154, d.subs.paid, 'مدفوع', C.green]];
    x.setLineDash([3, 8]); x.lineWidth = 4; x.lineCap = 'round'; x.strokeStyle = '#E6DDC8'; x.beginPath(); x.moveTo(616, ys); x.lineTo(180, ys); x.stroke(); x.setLineDash([]);
    nodes.forEach(([nx, v, lb, col]) => { x.beginPath(); x.arc(nx, ys, 24, 0, 7); x.fillStyle = col; x.fill(); num(N(v), nx, ys + 9, { size: String(N(v)).length > 3 ? 18 : 24, align: 'center', color: '#fff', stroke: .5 }); t(lb, nx, y + 72, { size: 14, align: 'center' }); });
    const conv = d.subs.paid + d.subs.trial ? Math.round((d.subs.paid / (d.subs.paid + d.subs.trial)) * 100) : 0;
    rr(275 - 34, ys - 14, 68, 28, 14, C.soft); num(conv + '%', 275, ys + 6, { size: 17, align: 'center', color: C.gold, stroke: .4 });
    y += 100;
  }
  // أين يتعثّر الطلاب
  const wk = d.weak.slice(0, 3), wh = full ? 128 : 150, rsp = full ? 28 : 36; rr(40, y, W - 80, wh, 20, '#fff', C.line); t('أين يتعثّر الطلاب', W - 62, y + 28, { size: 16, fam: 'Amiri', color: C.red });
  const tx0 = 130, tx1 = 494; x.setLineDash([3, 4]); x.lineWidth = 1.5; x.strokeStyle = '#B5BCCF'; const gx = tx1 - (tx1 - tx0) * .7; x.beginPath(); x.moveTo(gx, y + 38); x.lineTo(gx, y + wh - 12); x.stroke(); x.setLineDash([]); t('الهدف 70%', gx, y + 34, { size: 11, align: 'center', color: C.mute, w: 500 });
  wk.forEach((r, i) => {
    const yy = y + 60 + i * rsp, col = r.acc < .5 ? C.red : r.acc < .7 ? '#D98A1C' : C.gold, px = tx1 - (tx1 - tx0) * Math.max(0.03, r.acc);
    t(topicTitle(r.topic), W - 62, yy + 5, { size: 14.5, max: 236 }); rr(tx0, yy - 3, tx1 - tx0, 6, 3, '#EFE8D6'); rr(px, yy - 3, tx1 - px, 6, 3, col); x.beginPath(); x.arc(px, yy, 8, 0, 7); x.fillStyle = col; x.fill(); x.lineWidth = 2.5; x.strokeStyle = '#fff'; x.stroke();
    num(PC(r.acc), 96, yy + 7, { size: 19, align: 'left', color: col, stroke: .6 });
  });
  if (!wk.length) t('تظهر هنا بعد أن يتدرّب الطلاب', W / 2, y + 78, { size: 14, align: 'center', color: C.mute });
  y += wh + 14;
  // توازن القسمين، أو أكثر الأسئلة خطأً
  if (full && d.sections && d.sections.quant && d.sections.verbal) {
    const q = d.sections.quant.cur, v = d.sections.verbal.cur; rr(40, y, W - 80, 84, 20, '#fff', C.line);
    const tot = Math.max(1, q.attempts + v.attempts), bw = W - 80 - 48, qw = Math.max(16, Math.min(bw - 16, bw * q.attempts / tot));
    rr(W - 64 - qw, y + 14, qw, 16, 8, C.navy); rr(64, y + 14, bw - qw - 6, 16, 8, C.green);
    const side = (rx, nm, c, cc) => { x.beginPath(); x.arc(rx, y + 60, 6, 0, 7); x.fillStyle = c; x.fill(); t(nm, rx - 14, y + 66, { size: 15, color: c, fam: 'Amiri' }); num(N(cc.attempts), rx - 66, y + 68, { size: 22, color: C.ink, stroke: .6 }); t('سؤال', rx - 112, y + 66, { size: 12.5, color: C.mute, w: 500 }); rr(rx - 262, y + 46, 106, 28, 14, c + '1A'); num(PC(cc.accuracy), rx - 254, y + 67, { size: 18, color: c, stroke: .5, align: 'left' }); t('دقة', rx - 164, y + 66, { size: 12, color: C.mute, w: 500 }); };
    side(W - 58, 'الكمي', C.navy, q); side(W / 2 - 40, 'اللفظي', C.green, v);
  } else if (!full && d.missed.length) {
    rr(40, y, W - 80, 124, 20, '#fff', C.line); t('أكثر الأسئلة خطأً', W - 62, y + 28, { size: 16, fam: 'Amiri', color: C.red }); const cwm = (W - 80 - 28 - 20) / 3;
    d.missed.slice(0, 3).forEach((r, i) => { const bx = W - 54 - cwm - i * (cwm + 10); rr(bx, y + 40, cwm, 70, 14, C.soft); num('Q' + (String(r.q).replace(/\D/g, '').slice(-4) || '?'), bx + cwm - 14, y + 70, { size: 24, color: C.ink, stroke: .6 }); t('خطأ', bx + cwm - 14, y + 98, { size: 12.5, color: C.red, w: 500 }); num(PC(r.rate), bx + cwm - 52, y + 99, { size: 19, color: C.red, stroke: .5 }); });
  }
  // التذييل
  x.fillStyle = scope === 'verbal' ? C.green : C.navy; x.fillRect(0, H - 40, W, 40); x.fillStyle = C.gold2; x.fillRect(0, H - 40, W, 3);
  num('ARAFAT ALRAJHI © 2026', W / 2, H - 14, { size: 13, align: 'center', color: '#fff', stroke: .2 });
  t('ufuqqudrat.com', 40, H - 15, { size: 12.5, align: 'left', color: C.soft, w: 500 }); t(label, W - 40, H - 15, { size: 12.5, color: C.soft, w: 500 });
  return cv;
}

const toBlob = (cv, type = 'image/png', q) => new Promise((res) => cv.toBlob(res, type, q));
async function pdfFrom(cv) {
  const { PDFDocument } = await import(U('../../../vendor/pdflib/pdf-lib.esm.min.js'));
  const doc = await PDFDocument.create(); const pg = doc.addPage([595.28, 841.89]);
  const jpg = await doc.embedJpg(await (await toBlob(cv, 'image/jpeg', 0.92)).arrayBuffer());
  pg.drawImage(jpg, { x: 0, y: 0, width: 595.28, height: 841.89 });
  return new Blob([await doc.save()], { type: 'application/pdf' });
}
const download = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); };

export function reportsView() {
  let scope = 'all', cv = null, busy = false;
  const stage = h('div', { class: 'card', style: 'padding:8px;overflow:hidden' }, h('p', { class: 'muted', style: 'padding:24px;text-align:center' }, 'جارٍ إعداد التقرير…'));
  const chips = h('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap' });
  const call = async (path) => {
    for (let i = 0; i < 2; i++) { const token = await staffToken(i > 0); if (!token) return { status: 401, data: {} }; const r = await api(path, { token }); if (r.status !== 401 && r.status !== 403) return r; }
    return { status: 401, data: {} };
  };
  const stamp = () => new Date().toISOString().slice(0, 10);
  const fname = (ext) => `ufuq-weekly-${scope}-${stamp()}.${ext}`;
  async function build() {
    busy = true; stage.replaceChildren(h('p', { class: 'muted', style: 'padding:24px;text-align:center' }, 'جارٍ إعداد التقرير…'));
    const r = await call(`/api/admin/report/weekly?scope=${scope}`);
    if (r.status !== 200 || !r.data || !r.data.ok) { stage.replaceChildren(h('p', { class: 'muted', style: 'padding:24px;text-align:center' }, r.status === 0 ? 'تعذّر الاتصال بالخادم' : 'تعذّر جلب بيانات التقرير')); busy = false; return; }
    const d = r.data;
    if (scope === 'all') { d.sections = {}; for (const k of ['quant', 'verbal']) { const s = await call(`/api/admin/report/weekly?scope=${k}`); if (s.status === 200 && s.data.ok) d.sections[k] = s.data; } }
    await loadFonts(); const logo = await loadImg(U('../../../icons/logo-sm.png'));
    cv = draw(d, scope, logo, TITLE[scope]); cv.style.cssText = 'width:100%;height:auto;display:block;border-radius:10px';
    stage.replaceChildren(cv); busy = false;
  }
  const paintChips = () => chips.replaceChildren(...SCOPES.map(([k, l]) => h('button', { type: 'button', class: `btn ${k === scope ? 'primary' : 'ghost'}`, onClick: async () => { if (busy || k === scope) return; scope = k; paintChips(); await build(); } }, l)));
  paintChips();
  const need = () => { if (!cv) { toast('انتظر اكتمال التقرير'); return false; } return true; };
  const share = async () => {
    if (!need()) return;
    const blob = await toBlob(cv); const file = new File([blob], fname('png'), { type: 'image/png' });
    try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'التقرير الأسبوعي — أفق' }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    download(blob, fname('png')); toast('حُفظت الصورة؛ أرفقها في واتساب'); window.open('https://wa.me/', '_blank', 'noopener');
  };
  return h('div', { class: 'stack' },
    h('div', { class: 'page-head' }, h('h1', null, 'التقارير الأسبوعية'), h('p', { class: 'muted' }, 'بطاقة A4 ملوّنة تُرسَل على واتساب. التوليد يدوي، اختر النطاق ثم شارك.')),
    chips, stage,
    h('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap' },
      h('button', { type: 'button', class: 'btn primary', onClick: share }, 'مشاركة على واتساب'),
      h('button', { type: 'button', class: 'btn ghost', onClick: async () => { if (need()) download(await toBlob(cv), fname('png')); } }, 'حفظ صورة'),
      h('button', { type: 'button', class: 'btn ghost', onClick: async () => { if (!need()) return; try { download(await pdfFrom(cv), fname('pdf')); } catch (e) { toast('تعذّر إنشاء PDF'); } } }, 'حفظ PDF'),
      h('button', { type: 'button', class: 'btn ghost', onClick: () => build() }, 'تحديث')),
    h('p', { class: 'muted small' }, 'تقرير كل قسم لا يحوي أي معلومة عن القسم الآخر، فأرسل لكل أستاذ تقرير قسمه فقط.'),
    (build(), null));
}
