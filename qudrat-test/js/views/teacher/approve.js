/**
 * اعتماد الأسئلة: سؤال واحد في كل شاشة، ثلاثة أزرار كبيرة، وجلسات من ١٥ سؤالاً.
 * الترتيب: ما فيه بلاغات طلاب أولاً، ثم الأكثر محاولات، ثم ترتيب المواضيع.
 * ARAFAT ALRAJHI © 2026
 */
import { h, toast } from '../../core/dom.js';
import { repo } from '../../store/repo.js';
import { loadAllBanks } from '../../store/bank.js';
import { getPart, isVerbalTopic } from '../../store/part.js';
import { staffScope, scopeAllowsTopic } from '../../core/staff-scope.js';
import { GROUPS } from '../../data/taxonomy.js';
import { QuestionCard, stepsList } from '../../components/question.js';
import { vizFor } from '../../components/viz.js';
import { rich } from '../../core/math.js';
import { AR, rid, REASONS, reasonLabel, fetchStatus, fetchPriority, fetchReports, queued, queueDecision, cancelQueued, flushQueue, staffToken } from '../../core/review-api.js';

const SIZE = 15;
const TAX = (() => { const m = {}; let n = 0; for (const g of GROUPS) for (const t of g.topics) m[t] = n++; return m; })();
const skipped = new Set(); // ما تأجّل في هذه الزيارة

/** قائمة المرشّحين للاعتماد لقسم معيّن: all | quant | verbal */
export async function buildQueue(sec) {
  await loadAllBanks();
  const param = sec === 'all' ? '' : sec;
  const [st, pr, rp] = await Promise.all([fetchStatus(param), fetchPriority(param), fetchReports(param)]);
  const items = (st && st.items) || {};
  const local = new Set(queued().map((x) => x.qid));
  const att = new Map(pr.map((p) => [p.qid, p.attempts || 0]));
  const rep = new Map(rp.map((r) => [r.qid, r]));
  const pool = repo.practiceQuestions().filter((q) => !q.twinOnly && scopeAllowsTopic(q.topic, sec === 'all' ? 'all' : sec));
  const list = pool.map((q, i) => ({ q, i })).filter(({ q }) => {
    const s = items[rid(q)] && items[rid(q)].status;
    return s !== 'approved' && s !== 'needs_edit' && !local.has(rid(q));
  });
  list.sort((a, b) => {
    const ra = rep.has(rid(a.q)) ? 1 : 0, rb = rep.has(rid(b.q)) ? 1 : 0;
    if (ra !== rb) return rb - ra;
    if (ra && rb) return (rep.get(rid(b.q)).count || 0) - (rep.get(rid(a.q)).count || 0);
    const da = att.get(a.q.id) || 0, db = att.get(b.q.id) || 0;
    if (da !== db) return db - da;
    const ta = TAX[a.q.topic] ?? 999, tb = TAX[b.q.topic] ?? 999;
    return ta - tb || a.i - b.i;
  });
  return { list: list.map((x) => x.q), reports: rep, known: !!st, counts: (st && st.counts) || null };
}

/** للوحة الفريق: المتبقي لكل قسم يخص الحساب */
export async function remainingCounts() {
  const sc = staffScope();
  if (sc !== 'all') return { [sc]: (await buildQueue(sc)).list.length };
  const [a, b] = [await buildQueue('quant'), await buildQueue('verbal')];
  return { quant: a.list.length, verbal: b.list.length };
}

export function approveView() {
  const root = h('div', { class: 'ap' });
  const scoped = staffScope() !== 'all';
  let sec = scoped ? staffScope() : getPart();
  let Q = null, s = null, held = null, undoEl = null, timer = null;

  const stop = () => { clearInterval(timer); document.removeEventListener('keydown', onKey); if (undoEl) undoEl.remove(); };
  timer = setInterval(() => { if (!root.isConnected) return stop(); flushQueue(); }, 6000);
  window.addEventListener('online', () => flushQueue());

  async function start() {
    root.replaceChildren(h('div', { class: 'empty' }, h('p', null, 'جارٍ تجهيز الأسئلة…')));
    await flushQueue();
    Q = await buildQueue(sec);
    const list = Q.list.filter((q) => !skipped.has(q.id));
    s = { list: list.slice(0, SIZE), i: 0, ok: 0, edit: 0, skip: 0, remain: list.length, log: [] };
    paint();
  }

  const secBar = () => (scoped ? null : h('div', { class: 'ap-secs' }, [['quant', 'كمي'], ['verbal', 'لفظي']].map(([k, l]) =>
    h('button', { type: 'button', 'aria-pressed': String(sec === k), onClick: () => { sec = k; skipped.clear(); start(); } }, l))));

  function top() {
    const done = s.ok + s.edit;
    return h('div', { class: 'ap-top' }, secBar(),
      h('div', { class: 'ap-count' }, h('span', { 'data-t': 'count' }, `اعتمدت ${AR(s.ok)} من ${AR(s.list.length)}`), h('small', null, `متبقي ${AR(Math.max(0, s.remain - done))}`)),
      h('div', { class: 'ap-bar', role: 'progressbar', 'aria-valuenow': s.i, 'aria-valuemax': s.list.length }, h('i', { style: `width:${s.list.length ? (s.i / s.list.length) * 100 : 0}%` })));
  }

  function paint() {
    if (!Q.known && !staffToken()) { root.replaceChildren(top0(), h('div', { class: 'card empty' }, 'سجّل الدخول بحساب الفريق (رمز الدخول) لتفعيل الاعتماد.')); return; }
    if (!s.list.length || s.i >= s.list.length) return finish();
    const q = s.list[s.i];
    const card = QuestionCard(q, { readonly: true });
    const vz = vizFor(q);
    const steps = Array.isArray(q.solution) ? q.solution : [];
    const r = Q.reports.get(rid(q));
    const sol = h('section', { class: 'ap-sol' },
      h('h4', null, 'الحل'), vz ? vz.el : null,
      steps.length ? stepsList(steps) : h('p', { class: 'muted small' }, 'لا توجد خطوات حل لهذا السؤال.'),
      q.alt ? h('div', { class: 'alt' }, h('h4', null, q.alt.title || 'طريقة أخرى'), h('p', { style: 'margin:0', html: rich(q.alt.body || '') })) : null);
    if (vz && vz.set) try { vz.set(vz.max); } catch { /* */ }
    const flag = r ? h('div', { class: 'ap-flag' }, h('b', null, `بلاغات من الطلاب: ${AR(r.count)}`),
      h('div', null, Object.entries(r.reasons || {}).map(([k, n]) => `${reasonLabel(k)} (${AR(n)})`).join('، ')),
      ...(r.notes || []).slice(0, 2).map((n) => h('div', { class: 'small muted' }, `«${n}»`))) : null;

    const cardWrap = h('div', { class: 'ap-card card stack' }, flag, card.el, sol);
    bindSwipe(cardWrap);
    const actions = h('div', { class: 'ap-act' },
      h('button', { class: 'yes', type: 'button', 'data-a': 'approve', onClick: approve }, '✔ صحيح'),
      h('button', { class: 'edit', type: 'button', 'data-a': 'edit', onClick: openEdit }, '✎ فيه خطأ'),
      h('button', { class: 'skip', type: 'button', 'data-a': 'skip', onClick: skip }, '⏭ لاحقاً'));
    const bottom = h('div', { class: 'ap-bottom' }, actions,
      matchMedia('(hover:hover)').matches ? h('p', { class: 'ap-hint' }, '→ صحيح · ← لاحقاً · ↓ فيه خطأ') : h('p', { class: 'ap-hint' }, 'اسحب البطاقة يميناً للاعتماد'));
    root.replaceChildren(top(), cardWrap, bottom);
    root._bottom = bottom; root._q = q; root._wrap = cardWrap;
    scrollTo(0, 0);
  }
  const top0 = () => h('div', { class: 'ap-top' }, secBar());

  function advance() { s.i++; paint(); }

  function approve() {
    const q = s.list[s.i]; if (!q || root._busy) return;
    queueDecision(q, 'approved', null, 4000);
    s.ok++; s.log.push({ i: s.i, kind: 'ok', qid: rid(q) });
    showUndo(rid(q));
    setTimeout(() => flushQueue(), 4200);
    advance();
  }
  function skip() { const q = s.list[s.i]; if (!q) return; skipped.add(q.id); s.skip++; s.log.push({ i: s.i, kind: 'skip', qid: q.id }); advance(); }

  function showUndo(qid) {
    if (undoEl) undoEl.remove(); clearTimeout(held);
    undoEl = h('div', { class: 'ap-undo', role: 'status' }, h('span', null, 'تم الاعتماد'),
      h('button', { type: 'button', 'data-a': 'undo', onClick: () => {
        cancelQueued(qid); undoEl.remove(); undoEl = null; clearTimeout(held);
        const k = s.log.findIndex((x) => x.qid === qid && x.kind === 'ok'); if (k >= 0) { s.i = s.log[k].i; s.log.splice(k, 1); s.ok--; }
        paint(); toast('أُلغي الاعتماد');
      } }, 'تراجع'));
    document.body.append(undoEl);
    held = setTimeout(() => { if (undoEl) { undoEl.remove(); undoEl = null; } }, 4000);
  }

  function openEdit() {
    const q = s.list[s.i]; if (!q) return;
    const picked = new Set();
    const ta = h('textarea', { rows: '3', placeholder: 'اكتب ما يلزم تعديله (اختياري إن اخترت سبباً)', 'aria-label': 'ملاحظة' });
    const save = h('button', { class: 'btn primary', type: 'button', 'data-a': 'save-edit', disabled: true }, 'حفظ وانتقل');
    const upd = () => { save.disabled = !(picked.size || ta.value.trim()); };
    ta.addEventListener('input', upd);
    const chips = h('div', { class: 'ap-chips' }, REASONS.map(([id, label]) => h('button', { type: 'button', 'aria-pressed': 'false', 'data-r': id, onClick: (e) => {
      if (picked.has(label)) picked.delete(label); else picked.add(label);
      e.currentTarget.setAttribute('aria-pressed', String(picked.has(label))); upd();
    } }, label)));
    save.addEventListener('click', () => {
      const note = [...picked].join('، ') + (ta.value.trim() ? (picked.size ? ' — ' : '') + ta.value.trim() : '');
      queueDecision(q, 'needs_edit', note, 0); flushQueue();
      s.edit++; s.log.push({ i: s.i, kind: 'edit', qid: q.id }); toast('سُجّلت ملاحظتك'); advance();
    });
    const panel = h('div', { class: 'ap-edit' }, h('b', null, 'ما المشكلة في هذا السؤال؟'), chips, ta,
      h('div', { class: 'ap-row2' }, save, h('button', { class: 'btn ghost', type: 'button', onClick: () => paint() }, 'رجوع')));
    root.replaceChildren(top(), root._wrap, panel);
    panel.scrollIntoView({ block: 'center' });
  }

  function finish() {
    const more = Math.max(0, s.remain - s.ok - s.edit);
    root.replaceChildren(top0(), h('div', { class: 'card ap-done' },
      h('h2', null, s.list.length ? 'أحسنت، انتهت الجلسة' : (Q.list.length ? 'لا أسئلة جديدة الآن' : 'لا يوجد ما يحتاج اعتماداً')),
      s.list.length ? h('div', { class: 'nums' }, h('span', null, h('b', null, AR(s.ok)), 'معتمد'), h('span', null, h('b', null, AR(s.edit)), 'فيه ملاحظة'), h('span', null, h('b', null, AR(s.skip)), 'مؤجّل')) : null,
      h('p', { class: 'muted' }, more ? `متبقي ${AR(more)} سؤالاً لم يُعتمد بعد.` : 'اعتمدتَ كل الأسئلة المتاحة في هذا القسم.'),
      more ? h('button', { class: 'btn primary block', type: 'button', 'data-a': 'continue', onClick: start }, `أكمل بـ ${AR(Math.min(SIZE, more))} سؤالاً أخرى`) : null,
      h('a', { class: 'btn block', href: '#/t' }, 'العودة للوحة الفريق')));
  }

  // سحب البطاقة يميناً = اعتماد
  function bindSwipe(el) {
    let x0 = 0, y0 = 0, dx = 0, on = false;
    el.addEventListener('touchstart', (e) => { const t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; dx = 0; on = true; }, { passive: true });
    el.addEventListener('touchmove', (e) => {
      if (!on) return; const t = e.touches[0]; dx = t.clientX - x0; const dy = Math.abs(t.clientY - y0);
      if (dy > 40 && dy > Math.abs(dx)) { on = false; el.style.transform = ''; el.classList.remove('drag', 'ok-hint'); return; }
      if (dx > 10) { el.classList.add('drag'); el.style.transform = `translateX(${Math.min(dx, 160)}px)`; el.classList.toggle('ok-hint', dx > 100); }
    }, { passive: true });
    el.addEventListener('touchend', () => {
      if (!on) return; on = false; el.classList.remove('drag', 'ok-hint'); el.style.transform = '';
      if (dx > 100) approve();
    });
  }

  function onKey(e) {
    if (!root.isConnected) return stop();
    if (/^(textarea|input)$/i.test(e.target.tagName) || !s || !s.list[s.i] || root.querySelector('.ap-edit')) { if (e.key === 'Escape' && root.querySelector('.ap-edit')) paint(); return; }
    if (e.key === 'ArrowRight') { e.preventDefault(); approve(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); skip(); }
    else if (e.key === 'ArrowDown' || e.key === 'e') { e.preventDefault(); openEdit(); }
  }
  document.addEventListener('keydown', onKey);

  start();
  return h('div', null, h('div', { class: 'page-head' }, h('h1', null, 'اعتماد الأسئلة'), h('a', { class: 'small', href: '#/t' }, 'لوحة الفريق')), root);
}
