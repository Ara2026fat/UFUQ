/**
 * تحسين مشغّل الفيديو للطالب: سرعات، رجوع/تقديم ١٠ ثوانٍ، ومتابعة من حيث توقّف.
 * ARAFAT ALRAJHI © 2026
 */
import { h } from './dom.js';

const K_POS = 'qd1:vpos', K_RATE = 'qd1:vrate';
const RATES = [0.75, 1, 1.25, 1.5, 2];
const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]).replace('.', '٫');
const get = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch { return d; } };
const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* */ } };

export function enhanceVideo(video, id) {
  const bar = h('div', { class: 'vp-bar', role: 'group', 'aria-label': 'أدوات الفيديو' });
  const rate = get(K_RATE, 1);
  const apply = (r) => { video.playbackRate = r; set(K_RATE, r); btns.forEach(([b, v]) => b.setAttribute('aria-pressed', String(v === r))); };
  const btns = RATES.map((r) => [h('button', { type: 'button', class: 'vp-b', 'aria-label': `السرعة ${AR(r)}`, onClick: () => apply(r) }, `${AR(r)}×`), r]);
  const skip = (s, label, t) => h('button', { type: 'button', class: 'vp-b vp-skip', 'aria-label': label, onClick: () => { video.currentTime = Math.max(0, Math.min((video.duration || 1e9) - 0.1, video.currentTime + s)); } }, t);
  bar.append(skip(-10, 'رجوع عشر ثوانٍ', '⟲ ١٠'), ...btns.map((b) => b[0]), skip(10, 'تقديم عشر ثوانٍ', '١٠ ⟳'));

  let last = 0;
  video.addEventListener('loadedmetadata', () => {
    video.playbackRate = rate; apply(rate);
    const p = id ? get(K_POS, {})[id] : 0;
    if (p && p > 3 && p < (video.duration || 0) - 5) { video.currentTime = p; bar.prepend(h('span', { class: 'vp-resume' }, 'تابعنا من حيث توقفت')); setTimeout(() => bar.querySelector('.vp-resume')?.remove(), 4000); }
  });
  video.addEventListener('timeupdate', () => {
    if (!id) return; const now = Date.now(); if (now - last < 3000) return; last = now;
    const m = get(K_POS, {}); if (video.currentTime > 3) m[id] = Math.floor(video.currentTime); set(K_POS, m);
  });
  video.addEventListener('ended', () => { if (!id) return; const m = get(K_POS, {}); delete m[id]; set(K_POS, m); });
  return bar;
}
