/**
 * الفيديو التعريفي: للطالب حسب قسمه، وللأستاذ حسب حسابه (لا يرى أحدهما فيديو الآخر).
 * ARAFAT ALRAJHI © 2026
 */
import { h } from '../../core/dom.js';
import { getPart } from '../../store/part.js';
import { isStaff } from '../../core/staff.js';
import { staffLogin, staffScope } from '../../core/staff-scope.js';

const V = {
  sq: { f: 'student-quant', t: 'فيديو تعريفي — القسم الكمي', d: 'جولة سريعة تعرّفك على أفق الكمي وكيف تستفيد منه.' },
  sv: { f: 'student-verbal', t: 'فيديو تعريفي — القسم اللفظي', d: 'جولة سريعة تعرّفك على أفق اللفظي وكيف تستفيد منه.' },
  ti: { f: 'teacher-ibrahim', t: 'دليل الأستاذ إبراهيم — القسم الكمي', d: 'شرح لوحة الفريق وما تفعله في القسم الكمي.' },
  ta: { f: 'teacher-ahmed', t: 'دليل الأستاذ أحمد — القسم اللفظي', d: 'شرح لوحة الفريق وما تفعله في القسم اللفظي.' },
};
const player = (k) => { const v = V[k]; return h('section', { class: 'card stack' },
  h('h2', null, v.t), h('p', { class: 'muted' }, v.d),
  h('video', { controls: true, playsinline: true, preload: 'metadata', poster: `media/intro/${v.f}.jpg`, src: `media/intro/${v.f}.mp4`, style: 'width:100%;border-radius:14px;background:#0F2557' })); };

/** مفاتيح الفيديوهات المسموحة للمستخدم الحالي في مسار الفريق */
export function staffIntroKeys() {
  const l = staffLogin(), s = staffScope();
  if (l === 'ustaz' || s === 'quant') return ['ti'];
  if (l === 'verbal' || s === 'verbal') return ['ta'];
  return ['ti', 'ta'];
}
export const studentIntroKey = () => (getPart() === 'verbal' ? 'sv' : 'sq');

export function introView() {
  const keys = isStaff() && location.hash.startsWith('#/t/') ? staffIntroKeys() : [studentIntroKey()];
  return h('div', { class: 'stack' }, h('div', { class: 'page-head' }, h('h1', null, 'فيديو تعريفي')), keys.map(player));
}
export const introPath = () => (isStaff() && staffScope() !== 'all' ? '#/t/intro' : '#/intro');
