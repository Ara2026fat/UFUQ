/** شبكة أمان: أي كسر ظهر في الصفحة بالشرطة المائلة (٣/٤) يُرسم بخط أفقي (بسط فوق مقام).
 *  تعمل على العقد النصّية المعروضة فقط (لا السمات ولا حقول الإدخال ولا الروابط)، فلا تمسّ البيانات ولا المنطق.
 *  التواريخ والأوقات والوحدات والروابط محميّة داخل autoFrac نفسها. */
import { fracHTML, VULG_RE } from './math.js';
const has = (v) => v.includes('/') || VULG_RE.test(v);

const SKIP = 'script,style,textarea,input,select,option,code,pre,svg,title,.frac,[contenteditable="true"],[data-nofrac]';
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function fix(node) {
  const v = node.nodeValue;
  if (!v || !has(v) || v.includes('://') || v.includes('@')) return;
  const p = node.parentElement;
  if (!p || p.closest(SKIP)) return;
  const html = fracHTML(esc(v));
  if (!html.includes('class="frac"')) return;
  const t = document.createElement('template'); t.innerHTML = html;
  node.replaceWith(t.content);
}
function walk(root) {
  if (root.nodeType === 3) { fix(root); return; }
  if (root.nodeType !== 1) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const list = []; while (w.nextNode()) if (has(w.currentNode.nodeValue)) list.push(w.currentNode);
  list.forEach(fix);
}
export function fracDom(root = document.body) {
  walk(root);
  new MutationObserver((muts) => {
    for (const m of muts) {
      if (m.type === 'characterData') fix(m.target);
      else m.addedNodes.forEach(walk);
    }
  }).observe(root, { childList: true, subtree: true, characterData: true });
}
