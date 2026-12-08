/**
 * شاشة «من أنت؟»: طالب أم ولي أمر + الصف. تظهر مرة واحدة لكل مسجّل لم تُحفظ فئته،
 * وتُحفظ في الخادم عبر /api/me/profile. التخطّي مؤقت (يُسأل مرة أخرى في الزيارة التالية).
 */
import { h } from './dom.js';
import { api, session } from './auth.js';
import { savedSection, askedSection, applySection, validSection, promptSection } from './section.js';

const DONE = 'qk_prof';
const GRADES = [['g1', 'الأول الثانوي'], ['g2', 'الثاني الثانوي'], ['g3', 'الثالث الثانوي'], ['other', 'غير ذلك']];

function ask() {
  return new Promise((done) => {
    const st = document.createElement('style');
    st.textContent = `.pf{position:fixed;inset:0;z-index:99998;overflow:auto;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;background:linear-gradient(180deg,#EEF3FC 0,#FBF7EE 60%,#F7F0E0 100%);color:#12306B;font-family:var(--font);direction:rtl;text-align:center}
    .pf .box{max-width:380px;width:100%;display:flex;flex-direction:column;gap:14px}
    .pf h1{margin:0;font-size:1.6rem;font-family:'Amiri',var(--font),serif}
    .pf p{margin:0;color:#4B5F82;font-size:.95rem;line-height:1.7}
    .pf .opts{display:grid;grid-template-columns:1fr 1fr;gap:10px}
    .pf .opt{font:inherit;font-size:1rem;font-weight:700;padding:14px 8px;border-radius:14px;border:1.5px solid #D9CFB8;background:#fff;color:#12306B;cursor:pointer}
    .pf .opt[aria-pressed=true]{border-color:#0F2557;background:#E4ECFA;box-shadow:0 0 0 2px #0F2557 inset}
    .pf .opt:focus-visible,.pf .go:focus-visible,.pf .skip:focus-visible{outline:3px solid #E5A93A;outline-offset:2px}
    .pf .go{border:0;border-radius:14px;padding:14px;font:inherit;font-size:1.1rem;font-weight:800;color:#fff;background:#0F2557;cursor:pointer}
    .pf .go:disabled{opacity:.5}
    .pf .skip{background:none;border:0;font:inherit;color:#6A7A99;text-decoration:underline;cursor:pointer}
    .pf .err{min-height:1.2em;color:#B73A25;font-weight:700;font-size:.88rem}`;
    document.head.append(st);
    let kind = '', grade = '';
    const go = h('button', { class: 'go', type: 'button', disabled: true }, 'حفظ');
    const err = h('div', { class: 'err', role: 'alert' });
    const upd = () => { go.disabled = !(kind && grade); };
    const group = (items, set, label) => {
      const btns = items.map(([v, t]) => h('button', { class: 'opt', type: 'button', 'aria-pressed': 'false', onClick: () => { set(v); btns.forEach((b, i) => b.setAttribute('aria-pressed', String(items[i][0] === v))); upd(); } }, t));
      return h('div', { class: 'opts', role: 'group', 'aria-label': label }, btns);
    };
    const gradeBlock = h('div', { class: 'stack', style: 'gap:10px' }, h('p', null, 'في أي صف؟'), group(GRADES, (v) => { grade = v; }, 'الصف'));
    const box = h('div', { class: 'pf' }, h('div', { class: 'box' },
      h('h1', null, 'خطوة أخيرة'),
      h('p', null, 'أنت:'),
      group([['student', 'طالب'], ['parent', 'ولي أمر']], (v) => { kind = v; }, 'الفئة'),
      h('p', null, 'الصف (للطالب، أو لابنك/ابنتك):'),
      gradeBlock.querySelector('.opts'),
      err, go,
      h('button', { class: 'skip', type: 'button', onClick: () => { box.remove(); st.remove(); done(); } }, 'لاحقاً')));
    go.onclick = async () => {
      go.disabled = true; go.textContent = 'جارٍ الحفظ…'; err.textContent = '';
      const s = session();
      const r = await api('/api/me/profile', { method: 'POST', token: s && s.token, body: { kind, grade } });
      if (r.status === 200) { try { localStorage.setItem(DONE, JSON.stringify({ kind, grade })); } catch { /* */ } box.remove(); st.remove(); done(); return; }
      err.textContent = r.status === 0 ? 'تعذّر الاتصال. أعد المحاولة.' : (r.data.error || 'تعذّر الحفظ. أعد المحاولة.');
      go.disabled = false; go.textContent = 'حفظ';
    };
    document.body.append(box);
  });
}

/** يُستدعى بعد الإقلاع: يسأل مرة واحدة إن لم تُحفظ الفئة والصف. */
async function ensureProfile0() {
  try {
    const s = session(); if (!s || !s.token) return;
    if (localStorage.getItem(DONE)) return;
    const r = await api('/api/me', { token: s.token });
    if (r.status !== 200) return;
    const u = r.data.user || {};
    if (u.kind && u.grade) { localStorage.setItem(DONE, JSON.stringify({ kind: u.kind, grade: u.grade })); return; }
    if (u.role && u.role !== 'student') return;
    await ask();
  } catch { /* لا نعطّل التطبيق */ }
}

/** الطلاب القدامى بلا قسم: بطاقة لطيفة مرة واحدة، لا تحجب شيئاً. */
async function ensureSection() {
  try {
    const s = session(); if (!s || !s.token) return;
    if (savedSection() || askedSection()) return;
    const r = await api('/api/me', { token: s.token });
    if (r.status !== 200) return;
    const u = r.data.user || {};
    if (u.role && u.role !== 'student') return;
    if (validSection(u.section)) { applySection(u.section); return; }
    await promptSection(async (sec) => { const x = await api('/api/me/section', { method: 'POST', token: s.token, body: { section: sec } }); return x.status === 200; });
  } catch { /* */ }
}
export async function ensureProfile() { await ensureProfile0(); ensureSection(); }
