/**
 * إدارة الفيديوهات للأستاذ: حذف فقط، والمحذوف يذهب إلى سلة المحذوفات ويمكن استرجاعه.
 * الحذف يسري على كل الطلاب (الخادم)، ولا يمحو الملف نهائياً.
 * ARAFAT ALRAJHI © 2026
 */
import { h, toast } from '../../core/dom.js';
import * as store from '../../store/ustaz.js';
import { scopeAllowsTopic } from '../../core/staff-scope.js';

const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const norm = (s) => String(s).replace(/[٠-٩]/g, (c) => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).toLowerCase();
const fmtDur = (s) => `${Math.floor((s || 0) / 60)}:${String(Math.round((s || 0) % 60)).padStart(2, '0')}`;

export function videosView() {
  const root = h('div', { class: 'stack vd' });
  let units = {}, tab = 'live', q = '';
  const body = h('div', { class: 'stack' });
  const search = h('input', { type: 'search', inputmode: 'search', placeholder: 'ابحث برقم السؤال أو العنوان', 'aria-label': 'بحث', class: 'vd-search', onInput: (e) => { q = norm(e.target.value.trim()); draw(); } });
  const tabLive = h('button', { type: 'button', class: 'vd-tab on', onClick: () => setTab('live') });
  const tabTrash = h('button', { type: 'button', class: 'vd-tab', onClick: () => setTab('trash') });
  const setTab = (t) => { tab = t; tabLive.classList.toggle('on', t === 'live'); tabTrash.classList.toggle('on', t === 'trash'); draw(); };

  const play = (card, v) => {
    const old = card.querySelector('video'); if (old) { old.remove(); return; }
    const vid = h('video', { src: v.src, poster: v.poster, controls: true, playsinline: true, preload: 'metadata', class: 'vd-player' });
    card.append(vid); vid.play().catch(() => {});
  };

  const row = (v) => {
    const card = h('div', { class: 'vd-card' });
    const act = v.trashed
      ? h('button', { type: 'button', class: 'btn sm primary', onClick: async (e) => {
          const b = e.currentTarget; b.disabled = true;
          const ok = await store.restoreShipped(v.id, v.title);
          if (ok) { toast('أُعيد الفيديو لجميع الطلاب'); draw(); } else { b.disabled = false; toast('تعذّر الاسترجاع. تأكد من الاتصال والرقم السري.'); }
        } }, '↩ استرجاع')
      : h('button', { type: 'button', class: 'btn sm danger', onClick: async (e) => {
          if (!confirm(`حذف هذا الفيديو؟\n\n«${v.title}»\n\nسيختفي عند كل الطلاب، وتجده في «سلة المحذوفات» إن أردت استرجاعه.`)) return;
          const b = e.currentTarget; b.disabled = true;
          const r = await store.removeItem(v.unit, v.stage, v.id);
          if (r === 'all') { toast('نُقل إلى سلة المحذوفات'); draw(); }
          else { b.disabled = false; toast('لم يُحذف عند الطلاب. تأكد من الاتصال والرقم السري ثم أعد المحاولة.'); draw(); }
        } }, '🗑 حذف');
    card.append(h('div', { class: 'vd-main' },
      h('button', { type: 'button', class: 'vd-thumb', 'aria-label': 'تشغيل', onClick: () => play(card, v) }, h('img', { src: v.poster, alt: '', loading: 'lazy' }), h('span', { class: 'vd-play' }, '▶'), h('small', null, fmtDur(v.duration))),
      h('div', { class: 'vd-info' }, h('b', null, v.title), h('small', { class: 'muted' }, (units[v.unit] && units[v.unit].title) || '')),
      act));
    return card;
  };

  const draw = () => {
    const all = store.shippedVideos().filter((v) => scopeAllowsTopic(v.unit));
    const live = all.filter((v) => !v.trashed), trash = all.filter((v) => v.trashed);
    tabLive.textContent = `الفيديوهات (${AR(live.length)})`;
    tabTrash.textContent = `🗑 سلة المحذوفات (${AR(trash.length)})`;
    const list = (tab === 'trash' ? trash : live).filter((v) => !q || norm(v.title).includes(q));
    if (!list.length) { body.replaceChildren(h('div', { class: 'card empty small' }, tab === 'trash' ? 'السلة فارغة.' : 'لا توجد فيديوهات مطابقة.')); return; }
    const groups = new Map();
    for (const v of list) { if (!groups.has(v.unit)) groups.set(v.unit, []); groups.get(v.unit).push(v); }
    body.replaceChildren(...[...groups].map(([u, arr]) => h('section', { class: 'st-card' },
      h('h2', { class: 'st-h2' }, `${(units[u] && units[u].title) || u} (${AR(arr.length)})`),
      ...arr.map(row))));
  };

  root.append(
    h('div', { class: 'page-head' }, h('h1', null, 'الفيديوهات'), h('p', { class: 'muted' }, 'احذف الفيديو المكرر أو الخاطئ؛ يختفي عند كل الطلاب، وتسترجعه من السلة متى شئت.'), h('a', { class: 'btn sm ghost', href: '#/t/howto-videos' }, 'ℹ️ كيف أحذف؟ دليل مصوّر')),
    h('div', { class: 'vd-tabs' }, tabLive, tabTrash), search, body);
  body.replaceChildren(h('p', { class: 'muted' }, 'جارٍ التحميل…'));
  Promise.resolve(store.getUnits()).then(async (d) => {
    units = (d && d.units) || {};
    try { await store.loadShipped(); } catch { /* */ }
    draw();
  });
  return root;
}
