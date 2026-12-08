import { h } from '../../core/dom.js';
import { rich } from '../../core/math.js';
import { repo } from '../../store/repo.js';
import { STATUS, topicTitle } from '../../data/taxonomy.js';
import { icon } from '../../core/icons.js';
import { LIB_FILES } from '../../data/library.js';
import { API_BASE } from '../../core/config.js';
import { staffScope } from '../../core/staff-scope.js';
import { remainingCounts } from './approve.js';
import { flushQueue } from '../../core/review-api.js';

const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const tile = (to, ic, label, sub, c) => { const i = h('span', { class: 'ic' }); i.innerHTML = icon(ic); return h('a', { class: `qt c${c}`, href: to }, i, h('b', null, label), sub ? h('small', null, sub) : null); };

const plain = (q) => (q.type === 'compare' ? `قارن: ${q.a} ، ${q.b}` : q.stem);

export function teacherDashboard() {
  const qs = repo.questions().filter((q) => !q.twinOnly);
  const by = (s) => qs.filter((q) => q.status === s).length;
  const flags = repo.flags().map((f) => ({ ...f, q: repo.get(f.qid) })).filter((f) => f.q);
  const missed = repo.mostMissed(5);
  const queue = qs.filter((q) => ['review', 'draft'].includes(q.status));

  const apRem = h('small', { class: 'tile-rem' }, '…');
  const apTile = tile('#/t/approve', 'list', 'اعتماد الأسئلة', null, 1); apTile.append(apRem);
  flushQueue().then(() => remainingCounts()).then((c) => {
    apRem.textContent = c.quant != null && c.verbal != null ? `متبقي: كمي ${AR(c.quant)} · لفظي ${AR(c.verbal)}` : `متبقي ${AR(c.quant ?? c.verbal ?? 0)}`;
  }).catch(() => { apRem.textContent = 'ابدأ الاعتماد'; });

  const regs = h('small', null, '');
  try {
    const t = localStorage.getItem('qk_adm') || sessionStorage.getItem('qk_stok');
    if (t) fetch(API_BASE + '/api/admin/sections', { headers: { Authorization: 'Bearer ' + t } }).then((r) => (r.ok ? r.json() : null)).then((d) => {
      if (!d) return;
      if (d.registered != null) regs.textContent = `${AR(d.registered)} مسجّل · تدرّب منهم: كمي ${AR(d.quant ? d.quant.students : 0)} ولفظي ${AR(d.verbal ? d.verbal.students : 0)}`;
      else { const sec = d.quant || d.verbal; if (sec) regs.textContent = `${AR(sec.students)} طالب في قسمك · ${AR(sec.active7)} نشط هذا الأسبوع`; }
    }).catch(() => {});
  } catch { /* */ }
  const regTile = tile(staffScope() === 'all' ? '#/a/users' : '#/t/stats', 'users', staffScope() === 'all' ? 'المسجّلون' : 'طلاب قسمك', null, 3); regTile.append(regs);
  const review = h('details', { class: 'card' }, h('summary', { style: 'cursor:pointer' }, h('b', null, 'مراجعة المحتوى'), ' ', h('small', { class: 'muted' }, `${AR(by('approved'))} معتمد · ${AR(by('review'))} بانتظارك`)),
    h('div', { class: 'stack' },
    h('div', { class: 'grid cols-4' },
      h('a', { class: 'tile', href: '#/t/content?status=approved' }, h('b', null, by('approved')), h('span', null, 'معتمد')),
      h('a', { class: 'tile', href: '#/t/content?status=review' }, h('b', null, by('review')), h('span', null, 'بانتظار اعتمادك')),
      h('a', { class: 'tile', href: '#/t/content?status=draft' }, h('b', null, by('draft')), h('span', null, 'مسودات')),
      h('a', { class: 'tile', href: '#/t/content?status=demo' }, h('b', null, by('demo')), h('span', null, 'تجريبي (للاستبدال)'))),

    h('section', null,
      h('div', { class: 'section-title' }, h('h2', null, 'تحتاج شرحاً أبسط'), h('span', { class: 'badge' }, 'حين لا ينجح الشرحان مع الطالب')),
      flags.length
        ? h('div', { class: 'list' }, flags.map((f) => h('a', { class: 'item', href: `#/t/edit/${f.q.id}` },
            h('div', { class: 'grow' }, h('div', { class: 't', html: rich(plain(f.q)) }), h('small', { class: 'muted' }, topicTitle(f.q.topic))),
            h('span', { class: 'btn sm' }, 'أضف شرحاً'))))
        : h('div', { class: 'card empty small' }, 'لا شيء الآن.')),

    h('section', null,
      h('div', { class: 'section-title' }, h('h2', null, 'الأكثر خطأً'), h('span', { class: 'badge demo' }, 'من محاولات هذا الجهاز فقط')),
      missed.length
        ? h('div', { class: 'list' }, missed.map((m) => h('a', { class: 'item', href: `#/t/edit/${m.q.id}` },
            h('div', { class: 'grow' }, h('div', { class: 't', html: rich(plain(m.q)) }), h('small', { class: 'muted' }, topicTitle(m.q.topic))),
            h('b', null, `${m.wrong} من ${m.n}`))))
        : h('div', { class: 'card empty small' }, 'ستظهر هنا بعد أن يتدرّب الطلاب.')),

    queue.length
      ? h('section', null, h('div', { class: 'section-title' }, h('h2', null, 'بانتظار قرارك')),
          h('div', { class: 'list' }, queue.slice(0, 5).map((q) => h('a', { class: 'item', href: `#/t/edit/${q.id}` },
            h('div', { class: 'grow' }, h('div', { class: 't', html: rich(plain(q)) })), h('span', { class: `badge ${STATUS[q.status].cls}` }, STATUS[q.status].label)))))
      : null));
  return h('div', { class: 'stack' },
    h('div', { class: 'page-head' }, h('h1', null, 'لوحة الفريق'), h('p', { class: 'muted' }, `${(new Date().getHours() < 12) ? 'صباح الخير' : (new Date().getHours() < 18 ? 'أهلاً بك' : 'مساء الخير')} يا أستاذ — هذه مساحتك، لا يراها غيرك`)),
    h('div', { class: 'qgrid' },
      apTile,
      tile('#/t/library', 'books', 'مكتبة الملفات', `${AR(LIB_FILES.length)} ملفاً`, 5),
      tile('#/t/videos', 'video', 'الفيديوهات', 'حذف المكرر + سلة المحذوفات', 3),
      tile('#/t/upload', 'plus', 'رفع فيديو', 'من جوالك مباشرة', 6),
      tile('#/t/asks', 'info', 'أسئلة الطلاب', 'أجب فيستفيد الجميع', 2),
      tile('#/t/stats', 'list', 'إحصاءات الطلاب', 'الأضعف والمنقطعون', 4),
      tile('#/t/guide', 'books', 'دليل الاستخدام', 'مفصّل بالصور وتبويبات', 1),
      tile('#/t/intro', 'video', 'فيديو تعريفي', 'شرح لوحة الفريق', 3),
      tile('#/t/howto-upload', 'info', 'كيف أرفع فيديو؟', 'دليل مصوّر خطوة بخطوة', 5),
      tile('#/t/howto-videos', 'info', 'كيف أحذف فيديو؟', 'دليل مصوّر خطوة بخطوة', 5),
      tile('#/t/live', 'pen', 'حصة مباشرة', 'افتح ملفاً واكتب عليه', 6),
      tile('#/t/studio', 'pen', 'استوديو الأستاذ', 'الدروس والتسجيل', 1),
      regTile,
      tile('#/t/content', 'list', 'المحتوى', 'الأسئلة وحالتها', 4),
      tile('#/t/new', 'plus', 'سؤال جديد', null, 2)),
    review);
}
