/**
 * Ustaz corner + learning-track store. Contract: docs/learn-contract.md
 * localStorage: qd1:ustaz (items meta) / qd1:unitprog (progress); IndexedDB 'ufuq-ustaz' (media blobs).
 * Every storage access is guarded; an in-memory fallback keeps the session working.
 */
import { api } from '../core/auth.js';
import { API_BASE } from '../core/config.js';
import { isStaff } from '../core/staff.js';
import { staffLogin } from '../core/staff-scope.js';
export const STAGES = ['idea', 'rule', 'example', 'corner'];
const K_ITEMS = 'qd1:ustaz', K_PROG = 'qd1:unitprog', K_HID = 'qd1:ustaz-hidden', K_OVR = 'qd1:ustaz-ovr';
const BY = 'ustaz';
const K_SRV = 'qd1:srv-hidden';
let srvHidden = null; // معرّفات أخفاها الأستاذ من الخادم، تسري على كل الطلاب

const mem = { items: {}, prog: {}, blobs: new Map() };
let unitsCache = null, shipped = null;

function lsGet(key, fallback) {
  try { const r = globalThis.localStorage.getItem(key); return r ? JSON.parse(r) : fallback; } catch { return fallback; }
}
function lsSet(key, val) {
  try { globalThis.localStorage.setItem(key, JSON.stringify(val)); return true; } catch { return false; }
}
const readItems = () => { const v = lsGet(K_ITEMS, null); return v && typeof v === 'object' ? v : mem.items; };
function writeItems(o) { mem.items = o; lsSet(K_ITEMS, o); }
const readProg = () => { const v = lsGet(K_PROG, null); return v && typeof v === 'object' ? v : mem.prog; };
function writeProg(o) { mem.prog = o; lsSet(K_PROG, o); }
const key = (u, s) => `${u}:${s}`;

/* ---------- IndexedDB blobs ---------- */
let dbP = null;
function db() {
  if (dbP) return dbP;
  dbP = new Promise((res, rej) => {
    try {
      const r = globalThis.indexedDB.open('ufuq-ustaz', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('blobs');
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    } catch (e) { rej(e); }
  });
  dbP.catch(() => {});
  return dbP;
}
async function putBlob(id, blob) {
  mem.blobs.set(id, blob);
  try {
    const d = await db();
    await new Promise((res, rej) => { const t = d.transaction('blobs', 'readwrite'); t.objectStore('blobs').put(blob, id); t.oncomplete = res; t.onerror = () => rej(t.error); });
  } catch { /* kept in memory only */ }
}
async function getBlob(id) {
  try {
    const d = await db();
    const b = await new Promise((res, rej) => { const q = d.transaction('blobs').objectStore('blobs').get(id); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
    if (b) return b;
  } catch { /* fall through */ }
  return mem.blobs.get(id) || null;
}
async function delBlob(id) {
  mem.blobs.delete(id);
  try {
    const d = await db();
    await new Promise((res, rej) => { const t = d.transaction('blobs', 'readwrite'); t.objectStore('blobs').delete(id); t.oncomplete = res; t.onerror = () => rej(t.error); });
  } catch { /* ignore */ }
}

/* ---------- data ---------- */
export async function getUnits() {
  if (unitsCache) return unitsCache;
  try { const r = await fetch('data/learn/units.json'); unitsCache = await r.json(); } catch { unitsCache = { version: 1, tracks: [], units: {} }; }
  return unitsCache;
}

/** مسار الوحدات: اللفظي لحساب اللفظي أو الطالب في قسم اللفظي، وإلا الكمي. */
export function trackOf(data, verbal) {
  const tr = (data && data.tracks) || [];
  return tr.find((t) => (t.id === 'verbal') === !!verbal) || tr[0] || null;
}

export async function loadShipped() {
  if (shipped) return shipped;
  shipped = { items: {} };
  try {
    const r = await fetch('data/learn/ustaz-media.json');
    if (r.ok) { const j = await r.json(); if (j && j.items && typeof j.items === 'object') shipped = j; }
  } catch { /* manifest absent: empty */ }
  await loadServerHidden();
  await loadUploaded();
  return shipped;
}

/** فيديوهات رفعها الأستاذ من جواله (مخزّنة في الخادم) تُضاف إلى المنشورة. */
async function loadUploaded() {
  try {
    const t = new Promise((res) => setTimeout(() => res(null), 3500));
    const r = await Promise.race([api('/api/up/list'), t]);
    if (!r || r.status !== 200 || !Array.isArray(r.data.items)) return;
    for (const i of r.data.items) {
      const k = `${i.unit}:${i.stage}`; const arr = (shipped.items[k] ||= []);
      if (arr.some((x) => x.id === i.id)) continue;
      arr.push({ id: i.id, type: 'video', title: i.title, src: API_BASE + i.src, poster: i.poster ? API_BASE + i.poster : null, duration: i.dur || 0, ts: i.ts || Date.now(), uploaded: true });
    }
  } catch { /* بلا اتصال: لا جديد */ }
}

const srvCache = () => { const v = lsGet(K_SRV, []); return Array.isArray(v) ? v : []; };
async function loadServerHidden() {
  srvHidden = new Set(srvCache());
  try {
    const t = new Promise((res) => setTimeout(() => res(null), 3500));
    const r = await Promise.race([api('/api/media/hidden'), t]);
    if (r && r.status === 200 && Array.isArray(r.data.ids)) { srvHidden = new Set(r.data.ids); lsSet(K_SRV, r.data.ids); }
  } catch { /* بلا اتصال: نستعمل آخر قائمة محفوظة */ }
}

/** يخفي (أو يُظهر) فيديو منشوراً عند كل الطلاب عبر الخادم. يلزم رقم الأستاذ أو المشرف السري. */
export async function staffToken(force) {
  const get = (k) => { try { return localStorage.getItem(k) || sessionStorage.getItem(k) || ''; } catch { return ''; } };
  if (!force) { const t = get('qk_adm') || get('qk_stok'); if (t) return t; }
  const pin = typeof prompt === 'function' ? prompt('لإخفاء الفيديو عند كل الطلاب، أدخل الرقم السري للأستاذ (٦ أرقام):') : null;
  if (!pin) return '';
  for (const login of (staffLogin() ? [staffLogin()] : ['ustaz', 'admin'])) {
    const r = await api('/api/login', { method: 'POST', body: { login, pin: pin.trim() } });
    if (r.status === 200 && r.data.token) { try { sessionStorage.setItem('qk_stok', r.data.token); } catch { /* */ } return r.data.token; }
  }
  return '';
}
export async function hideForAll(id, title, hidden = true) {
  if (!isStaff()) return false;
  for (let tries = 0; tries < 2; tries++) {
    const token = await staffToken(tries > 0);
    if (!token) return false;
    const r = await api('/api/media/hide', { method: 'POST', token, body: { id, title: title || '', hidden } });
    if (r.status === 200) {
      const cur = new Set(srvCache()); hidden ? cur.add(id) : cur.delete(id); lsSet(K_SRV, [...cur]); srvHidden = cur;
      return true;
    }
    if (r.status === 401 || r.status === 403) { try { sessionStorage.removeItem('qk_stok'); localStorage.removeItem('qk_adm'); } catch { /* */ } continue; }
    return false;
  }
  return false;
}


/** كل الفيديوهات المنشورة مع التطبيق (للصفحة الإدارية): الظاهرة ثم المحذوفة في السلة. */
export function shippedVideos() {
  const hid = new Set([...hiddenShipped().map((x) => x.id), ...(srvHidden || srvCache())]);
  const out = [];
  for (const [k, arr] of Object.entries((shipped && shipped.items) || {})) {
    const [unit, stage] = k.split(':');
    for (const i of arr) if (i.type === 'video') out.push({ ...i, unit, stage, trashed: hid.has(i.id) });
  }
  return out.sort((a, b) => (a.ts || 0) - (b.ts || 0));
}
/** استرجاع فيديو من السلة: يعود لكل الطلاب. */
export async function restoreShipped(id, title) {
  const ok = await hideForAll(id, title || '', false);
  if (ok) lsSet(K_HID, hiddenShipped().filter((x) => x.id !== id));
  return ok;
}

/** عناصر منشورة مع التطبيق أخفاها الأستاذ على جهازه (تُحذف نهائياً من القائمة في النسخة القادمة). */
const ovr = () => { const v = lsGet(K_OVR, {}); return v && typeof v === 'object' ? v : {}; };
const setOvr = (id, patch) => lsSet(K_OVR, { ...ovr(), [id]: { ...(ovr()[id] || {}), ...patch } });
export const hiddenShipped = () => { const v = lsGet(K_HID, []); return Array.isArray(v) ? v : []; };
export function restoreHidden() { lsSet(K_HID, []); }

export function listItems(unitId, stage) {
  const k = key(unitId, stage);
  const hid = new Set([...hiddenShipped().map((x) => x.id), ...(srvHidden || srvCache())]);
  const sh = ((shipped && shipped.items && shipped.items[k]) || []).filter((i) => !hid.has(i.id)).map((i) => ({ ...i, ...(ovr()[i.id] || {}), by: BY, shipped: true }));
  const loc = (readItems()[k] || []).map((i) => ({ ...i, by: BY }));
  return [...sh, ...loc].sort((a, b) => (a.ts || 0) - (b.ts || 0));
}

const uid = () => 'it_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export async function addItem(unitId, stage, item, blob) {
  const it = { id: uid(), type: 'text', title: '', text: '', ts: Date.now(), ...item, by: BY };
  if (blob) { it.blobId = it.id; await putBlob(it.blobId, blob); }
  const all = { ...readItems() };
  const k = key(unitId, stage);
  all[k] = [...(all[k] || []), it];
  writeItems(all);
  return it;
}

export async function removeItem(unitId, stage, id) {
  const sh = ((shipped && shipped.items && shipped.items[key(unitId, stage)]) || []).find((i) => i.id === id);
  if (sh) {
    lsSet(K_HID, [...hiddenShipped().filter((x) => x.id !== id), { id, unit: unitId, stage, title: sh.title || '' }]);
    return (await hideForAll(id, sh.title || '')) ? 'all' : 'local'; // all = عند كل الطلاب، local = على هذا الجهاز فقط
  }
  const all = { ...readItems() };
  const k = key(unitId, stage);
  const found = (all[k] || []).find((i) => i.id === id);
  all[k] = (all[k] || []).filter((i) => i.id !== id);
  writeItems(all);
  if (found && found.blobId) await delBlob(found.blobId);
}

export async function renameItem(unitId, stage, id, title) {
  if (((shipped && shipped.items && shipped.items[key(unitId, stage)]) || []).some((i) => i.id === id)) { setOvr(id, { title }); return; }
  const all = { ...readItems() }; const k = key(unitId, stage);
  all[k] = (all[k] || []).map((i) => (i.id === id ? { ...i, title } : i));
  writeItems(all);
}

/** dir: -1 = up, +1 = down — يبدّل الترتيب مع الجار (المنشور مع التطبيق يُحفظ محلياً على جهاز الأستاذ). */
export async function moveItem(unitId, stage, id, dir) {
  const arr = listItems(unitId, stage);
  const i = arr.findIndex((x) => x.id === id), j = i + (dir < 0 ? -1 : 1);
  if (i < 0 || j < 0 || j >= arr.length) return;
  let ta = arr[i].ts || 0, tb = arr[j].ts || 0;
  if (ta === tb) tb = ta + dir;
  const put = (it, ts) => {
    if (it.shipped) { setOvr(it.id, { ts }); return; }
    const all = { ...readItems() }; const k = key(unitId, stage);
    all[k] = (all[k] || []).map((x) => (x.id === it.id ? { ...x, ts } : x)); writeItems(all);
  };
  put(arr[i], tb); put(arr[j], ta);
}

export async function mediaURL(item) {
  if (!item) return '';
  if (item.blobId) {
    const b = await getBlob(item.blobId);
    if (b) return URL.createObjectURL(b);
  }
  return item.src || '';
}

/* ---------- export / import ---------- */
function blobToB64(blob) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(',')[1] || '');
    r.onerror = () => rej(r.error);
    r.readAsDataURL(blob);
  });
}
function b64ToBlob(b64, type) {
  const bin = atob(b64); const u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return new Blob([u], { type: type || 'application/octet-stream' });
}

export async function exportBundle() {
  const items = readItems(); const media = {};
  for (const list of Object.values(items)) {
    for (const it of list) {
      if (!it.blobId) continue;
      const b = await getBlob(it.blobId);
      if (b) media[it.blobId] = { type: b.type, data: await blobToB64(b) };
    }
  }
  return new Blob([JSON.stringify({ kind: 'ufuq-ustaz-bundle', version: 1, items, progress: readProg(), media })], { type: 'application/json' });
}


/* ---------- ZIP (بلا ضغط: الفيديو مضغوط أصلًا) للإرسال عبر واتساب ---------- */
const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(u8) { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = CRC_T[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
const le = (n, b) => { const a = new Uint8Array(b); for (let i = 0; i < b; i++) a[i] = (n >>> (8 * i)) & 255; return a; };
async function makeZip(files) { // files: [{name, data:Uint8Array}]
  const enc = new TextEncoder(), parts = [], cen = []; let off = 0;
  for (const f of files) {
    const nm = enc.encode(f.name), crc = crc32(f.data);
    const lh = [le(0x04034b50, 4), le(20, 2), le(0x0800, 2), le(0, 2), le(0, 2), le(0x21, 2), le(crc, 4), le(f.data.length, 4), le(f.data.length, 4), le(nm.length, 2), le(0, 2), nm];
    parts.push(...lh, f.data);
    cen.push([le(0x02014b50, 4), le(20, 2), le(20, 2), le(0x0800, 2), le(0, 2), le(0, 2), le(0x21, 2), le(crc, 4), le(f.data.length, 4), le(f.data.length, 4), le(nm.length, 2), le(0, 2), le(0, 2), le(0, 2), le(0, 2), le(0, 4), le(off, 4), nm]);
    off += 30 + nm.length + f.data.length;
  }
  const cstart = off; let csize = 0;
  for (const c of cen) for (const x of c) { parts.push(x); csize += x.length; }
  parts.push(le(0x06054b50, 4), le(0, 2), le(0, 2), le(files.length, 2), le(files.length, 2), le(csize, 4), le(cstart, 4), le(0, 2));
  return new Blob(parts, { type: 'application/zip' });
}
async function readZip(file) { // STORE فقط (ما نكتبه نحن)
  const u = new Uint8Array(await file.arrayBuffer()), dv = new DataView(u.buffer), dec = new TextDecoder(), out = {};
  let e = u.length - 22; while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('zip');
  const n = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true);
  for (let i = 0; i < n; i++) {
    if (dv.getUint32(p, true) !== 0x02014b50) throw new Error('zip');
    const method = dv.getUint16(p + 10, true), size = dv.getUint32(p + 24, true), nl = dv.getUint16(p + 28, true), el = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true);
    const name = dec.decode(u.subarray(p + 46, p + 46 + nl));
    if (method !== 0) throw new Error('unsupported');
    const lnl = dv.getUint16(lo + 26, true), lel = dv.getUint16(lo + 28, true), ds = lo + 30 + lnl + lel;
    out[name] = u.slice(ds, ds + size);
    p += 46 + nl + el + cl;
  }
  return out;
}

/** يجمع كل ما أضافه الأستاذ في ملف zip واحد (نصوص + وسائط) جاهز للإرسال. */
export async function exportZip() {
  const items = readItems(), files = [], media = {}; let count = 0;
  for (const list of Object.values(items)) {
    for (const it of list) {
      count++;
      if (!it.blobId) continue;
      const b = await getBlob(it.blobId);
      if (b) { const nm = 'media/' + it.blobId; media[it.blobId] = { type: b.type, file: nm }; files.push({ name: nm, data: new Uint8Array(await b.arrayBuffer()) }); }
    }
  }
  files.unshift({ name: 'bundle.json', data: new TextEncoder().encode(JSON.stringify({ kind: 'ufuq-ustaz-bundle', version: 2, items, progress: readProg(), media })) });
  return { blob: await makeZip(files), count, name: `ustaz-ufuq-${new Date().toISOString().slice(0, 10)}.zip` };
}

export async function importBundle(file) {
  let j, zf = null;
  const head = new Uint8Array(await file.slice(0, 2).arrayBuffer());
  if (head[0] === 0x50 && head[1] === 0x4B) { zf = await readZip(file); j = JSON.parse(new TextDecoder().decode(zf['bundle.json'])); } else j = JSON.parse(await file.text());
  if (!j || j.kind !== 'ufuq-ustaz-bundle') throw new Error('bad bundle');
  const all = { ...readItems() };
  for (const [k, list] of Object.entries(j.items || {})) {
    const have = new Set((all[k] || []).map((i) => i.id));
    all[k] = [...(all[k] || []), ...list.filter((i) => !have.has(i.id)).map((i) => ({ ...i, by: BY }))];
  }
  for (const [id, m] of Object.entries(j.media || {})) await putBlob(id, m.file && zf ? new Blob([zf[m.file]], { type: m.type }) : b64ToBlob(m.data, m.type));
  writeItems(all);
  return Object.values(j.items || {}).reduce((n, l) => n + l.length, 0);
}

/* ---------- progress ---------- */
export function getProgress(unitId) {
  const p = readProg()[unitId];
  return { stages: { ...(p && p.stages) }, checked: p && typeof p.checked === 'boolean' ? p.checked : null, ts: (p && p.ts) || 0 };
}
function save(unitId, p) { const all = { ...readProg() }; all[unitId] = { ...p, ts: Date.now() }; writeProg(all); }
export function markStage(unitId, stage) {
  const p = getProgress(unitId); p.stages[stage] = true; save(unitId, p);
}
export function setChecked(unitId, ok) {
  const p = getProgress(unitId); p.checked = !!ok; save(unitId, p);
}
export function unitStatus(unitId) {
  const p = getProgress(unitId);
  if (p.checked === true) return 'done';
  return Object.keys(p.stages).length || p.checked === false ? 'progress' : 'new';
}
