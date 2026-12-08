/** صفحة المراقب (الأخ الأكبر): رابط خاص + رقم سري، قراءة فقط، ترى كل شيء. ARAFAT ALRAJHI © 2026 */
import { h } from '../core/dom.js';
import { api } from '../core/auth.js';
import { topicTitle } from '../data/taxonomy.js';
import { progressMeter, skName, windows, plannedStarted } from '../store/track.js';
import { loadAllBanks } from '../store/bank.js';
import { repo } from '../store/repo.js';

const AR = (n) => String(n ?? 0).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const SK_PART = (k) => (['completion', 'analogy', 'odd_one', 'association', 'context_error', 'reading'].includes(k) ? 'verbal' : 'quant');
const KEY = (c) => `qk_watch_${c}`;
const dur = (s) => { s = Math.round(s || 0); if (s < 60) return s ? `${AR(s)} ث` : '—'; const m = Math.round(s / 60); if (m < 60) return `${AR(m)} د`; const hh = Math.floor(m / 60), mm = m % 60; return mm ? `${AR(hh)} س ${AR(mm)} د` : `${AR(hh)} س`; };
const DN = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const dname = (d) => DN[new Date(d + 'T12:00:00Z').getUTCDay()];
const css = `.wt{display:grid;grid-template-columns:1fr 1fr;gap:10px}.wt .tile{padding:14px;align-items:center;text-align:center}.wt .tile b{font-size:1.6rem}
.wd{display:flex;gap:4px;align-items:flex-end;height:90px}.wd span{flex:1;min-width:6px;max-width:26px;border-radius:5px 5px 2px 2px;background:var(--line,#dde)}.wd span.on{background:#2B5FC7}
.wr{display:flex;justify-content:space-between;gap:10px;padding:10px 0;border-top:1px solid var(--line,#dde)}.wr small{display:block}
.mt{display:flex;flex-direction:column;gap:8px;align-items:center;text-align:center}.mt .big{font-size:3rem;font-weight:800;line-height:1}
.pb{height:10px;border-radius:99px;background:rgba(20,35,74,.12);overflow:hidden;width:100%}.pb i{display:block;height:100%;border-radius:99px;background:#2B5FC7}
.chp{display:inline-block;padding:2px 10px;border-radius:99px;font-size:.78rem;font-weight:700;background:#e9edf5}.chp.mastered{background:#d6f0dd;color:#14663a}.chp.advancing{background:#dbe8ff;color:#1c4aa8}.chp.learning{background:#fff0c9;color:#7a5200}.chp.started{background:#f3e6e6;color:#8a3030}
.sk{display:flex;flex-direction:column;gap:6px;padding:12px 0;border-top:1px solid var(--line,#dde)}`;

export function watchView(ctx) {
  const code = String((ctx.params && ctx.params.code) || '').toLowerCase();
  const root = h('div', { class: 'stack', style: 'max-width:640px;margin:0 auto' });
  const login = () => {
    const err = h('p', { class: 'muted small', role: 'alert' });
    const pin = h('input', { type: 'password', inputmode: 'numeric', autocomplete: 'current-password', maxlength: 12, placeholder: 'الرقم السري', 'aria-label': 'الرقم السري', style: 'direction:ltr;text-align:center;font-size:1.3rem;letter-spacing:.3em;width:100%;min-height:54px;border:1.5px solid var(--line);background:var(--card);border-radius:14px;padding:8px 14px;box-sizing:border-box' });
    const go = async () => {
      err.textContent = 'جارٍ التحقق…';
      const r = await api('/api/watch/login', { method: 'POST', body: { code, pin: pin.value } });
      if (r.data.ok) { try { localStorage.setItem(KEY(code), r.data.token); } catch (e) { /* ignore */ } load(); } else err.textContent = r.data.error || 'تعذّر الدخول';
    };
    pin.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    root.replaceChildren(h('div', { class: 'card stack', style: 'margin:24px 0' }, h('h2', { style: 'margin:0' }, 'متابعة الدورة'), h('p', { class: 'muted' }, 'اكتب الرقم السري الذي وصلك من الإدارة.'), pin, h('button', { class: 'btn primary block', type: 'button', onClick: go }, 'دخول'), err));
  };
  async function load() {
    let token = null; try { token = localStorage.getItem(KEY(code)); } catch (e) { /* ignore */ }
    if (!token) { login(); return; }
    const r = await api('/api/watch/summary', { token });
    if (r.status === 401) { try { localStorage.removeItem(KEY(code)); } catch (e) { /* ignore */ } login(); return; }
    if (r.status !== 200) { root.replaceChildren(h('div', { class: 'card empty' }, 'تعذّر تحميل التقرير. حاول لاحقاً.')); return; }
    draw(r.data);
  }
  async function draw(s) {
    const t = s.track;
    const max = Math.max(1, ...s.list.map((x) => x.n));
    const pm = progressMeter(s.skills), { win } = windows(t), pace = plannedStarted(t, Math.max(1, t.day_index)), gap = pm.covered - pace;
    const paceTxt = gap >= 0 ? (gap > 1 ? 'متقدّم على الخطة' : 'على الخطة') : (gap >= -1 ? 'قريب من الخطة' : 'متأخر عن الخطة');
    const bar = (p) => h('div', { class: 'pb' }, h('i', { style: `width:${p}%` }));
    const skRow = (r) => { const x = r.x, acc = x && x.rn ? Math.round((100 * x.rok) / x.rn) : null, w = win[r.skill];
      return h('div', { class: 'sk' }, h('div', { class: 'row between' }, h('b', null, skName(r.skill)), h('span', { class: `chp ${r.s.id}` }, r.s.label)),
        bar(Math.round(r.s.w * 100)), h('small', { class: 'muted' }, x ? `${AR(x.n)} محاولة على ${AR(x.uniq)} سؤالاً — الدقة الأخيرة ${acc == null ? '—' : AR(acc) + '٪'} — مجدولة من اليوم ${AR(w.from)}` : `لم يبدأها بعد — مجدولة من اليوم ${AR(w.from)}`)); };
    const tiles = [[`${AR(t.day_index)} من ${AR(t.days)}`, 'يوم الدورة'], [`${AR(s.hit)} من ${AR(s.span)}`, 'أيام الالتزام'], [`${AR(s.streak)}`, 'تتابع حالي'], [`${AR(s.ok_pct)}٪`, `الدقة (${AR(s.total)} سؤالاً)`], [dur(s.secs), 'الوقت في التطبيق']];
    const recent = [...s.list].reverse().slice(0, 14);
    const meter = h('section', { class: 'card stack' }, h('h3', { style: 'margin:0' }, 'مقياس التقدم'),
      h('div', { class: 'mt' }, h('div', { class: 'big' }, `${AR(pm.mastery)}٪`), h('small', { class: 'muted' }, 'إتقان المنهج (من ١٦ مهارة)'), bar(pm.mastery)),
      h('div', { class: 'wr' }, h('span', null, 'تغطية المنهج'), h('b', null, `${AR(pm.covered)} من ${AR(pm.total)} مهارة`)),
      h('div', { class: 'wr' }, h('span', null, 'الكمي'), h('b', null, `إتقان ${AR(pm.quant.mastery)}٪ — ${AR(pm.quant.covered)} من ${AR(pm.quant.total)}`)),
      h('div', { class: 'wr' }, h('span', null, 'اللفظي'), h('b', null, `إتقان ${AR(pm.verbal.mastery)}٪ — ${AR(pm.verbal.covered)} من ${AR(pm.verbal.total)}`)),
      h('div', { class: 'wr' }, h('span', null, 'مقارنة بالخطة'), h('b', null, `${paceTxt} (المتوقع ${AR(pace)} مهارة)`)),
      h('small', { class: 'muted' }, 'متقن: ١٥ محاولة فأكثر ودقة أخيرة ٨٠٪ فأكثر. متقدّم: ٨ محاولات و٦٥٪. المهارة المحسوبة في التغطية بدأ فيها ٥ أسئلة على الأقل.'));
    root.replaceChildren(h('style', null, css),
      h('div', { class: 'page-head' }, h('h1', null, s.student || 'الطالب'), h('p', null, t.name + (t.left ? ` — تبقى ${AR(t.left)} يوماً` : ''))),
      meter,
      h('div', { class: 'wt' }, ...tiles.map(([b, l]) => h('div', { class: 'tile' }, h('b', null, b), h('span', { class: 'muted small' }, l)))),
      h('section', { class: 'card stack' }, h('h3', { style: 'margin:0' }, 'نشاط الأيام'), h('div', { class: 'wd' }, ...s.list.slice(-30).map((x) => h('span', { class: x.done ? 'on' : '', style: `height:${Math.max(4, Math.round((x.n / max) * 100))}%`, title: `${x.day}: ${x.n}` })))),
      h('section', { class: 'card stack' }, h('h3', { style: 'margin:0' }, 'آخر الأيام'),
        ...recent.map((x) => h('div', { class: 'wr' }, h('div', null, h('b', null, `${dname(x.day)} ${x.day.slice(5)}`), h('small', { class: 'muted' }, `لفظي ${AR(x.verbal)} — كمي ${AR(x.quant)}`)), h('div', { style: 'text-align:left' }, h('b', null, x.n ? `${AR(x.ok)} من ${AR(x.n)}` : 'لم يتدرّب'), h('small', { class: 'muted' }, x.n ? dur(x.secs) : ''))))),
      h('section', { class: 'card stack' }, h('h3', { style: 'margin:0' }, 'الكمي — مهارة بمهارة'), ...pm.st.filter((r) => ['quant'].includes(r.skill && SK_PART(r.skill))).map(skRow)),
      h('section', { class: 'card stack' }, h('h3', { style: 'margin:0' }, 'اللفظي — مهارة بمهارة'), ...pm.st.filter((r) => SK_PART(r.skill) === 'verbal').map(skRow)),
      h('section', { class: 'card stack', id: 'wrongs' }, h('h3', { style: 'margin:0' }, 'آخر الأخطاء'), h('small', { class: 'muted' }, 'جارٍ تحميل نصوص الأسئلة…')),
      h('button', { class: 'btn ghost', type: 'button', onClick: () => { try { localStorage.removeItem(KEY(code)); } catch (e) { /* ignore */ } login(); } }, 'خروج'));
    try {
      await loadAllBanks();
      const box = root.querySelector('#wrongs');
      const strip = (x) => String(x || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
      const rows = s.wrong.slice(0, 15).map((w) => { const q = repo.get(w.q); return h('div', { class: 'wr' }, h('div', null, h('b', null, topicTitle(w.topic)), h('small', { class: 'muted' }, q ? strip(q.stem || q.text || q.q).slice(0, 110) : w.q)), h('small', { class: 'muted' }, new Date(w.at).toLocaleDateString('ar'))); });
      box.replaceChildren(h('h3', { style: 'margin:0' }, 'آخر الأخطاء'), ...(rows.length ? rows : [h('small', { class: 'muted' }, 'لا أخطاء مسجّلة بعد.')]));
    } catch (e) { /* ignore */ }
  }
  load();
  return root;
}
