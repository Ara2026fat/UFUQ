/**
 * Lightweight rich text for Arabic questions.
 *   $ ... $      -> LTR math span
 *   {a|b}        -> stacked fraction (inside math)
 *   √{x}         -> square root with overline
 *   ^{x}         -> superscript (inside math)
 * Input is escaped first, so author content can never inject HTML.
 * Later phase: swap the internals for KaTeX without touching callers.
 */
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** ٣/٤ و ٣ / ٤ و (٣س−٢س)/٦ و ٣س/٤ص و (س+١)/(س−١) و س/ص تُعرض كسراً بخط أفقي بدل الشرطة المائلة.
 *  لا تمسّ التواريخ (١٨/١٢/٢٠٢٥) ولا الأوقات (٠١:٢٠/٠٣:٠٠) ولا الوحدات (كم/س) ولا الروابط. */
const D = '[0-9٠-٩]';
const NUM = `${D}+(?:[.٫]${D}+)?`;
const VAR = '[a-zA-Zسصعمنكلق]'; // متغيّر بعد رقم أو قبله
const VAR2 = '[xyzabcnسصع]';     // متغيّر وحيد على الجانبين (س/ص)
const PAR = '\\(([^()/<>]{1,24})\\)';
const FRAC = (a, b) => `<span class="frac"><span>${a}</span><span>${b}</span></span>`;
const NOT_BEFORE = `(?:(?<![\\p{L}0-9٠-٩/.٫:])|(?<=(?<!\\p{L})و))(?<!\\/\\s)`; // تُقبل «و» العاطفة قبل الرقم: وَ٣/٥
const NOT_AFTER = `(?![0-9٠-٩:]|\\s?/|[.٫][0-9٠-٩])`;
const parenParen = new RegExp(`${PAR}\\s?\\/\\s?\\(([^()/<>]{1,24})\\)`, 'g');
const parenTerm = new RegExp(`${PAR}\\s?\\/\\s?(${NUM}${VAR2}?|${VAR2})${NOT_AFTER}`, 'gu');
const numNum = new RegExp(`${NOT_BEFORE}(${NUM})\\s?\\/\\s?([−-]?${NUM})${NOT_AFTER}`, 'gu');
const termTerm = new RegExp(`${NOT_BEFORE}(${D}*${VAR})\\s?\\/\\s?(${NUM}${VAR2}?)${NOT_AFTER}`, 'gu');
const termVar = new RegExp(`${NOT_BEFORE}(${NUM}${VAR2}?|${VAR2})\\s?\\/\\s?(${VAR2})(?![\\p{L}])${NOT_AFTER}`, 'gu');
/** الكسور المرمَّزة بحرف واحد (½ ⅔ ¾ ⅚ …) و ⁷⁄₁₂ تُرسم هي أيضاً بخط أفقي، فلا يبقى في الصفحة كسرٌ مائل. */
const VULG = { '½': [1, 2], '⅓': [1, 3], '⅔': [2, 3], '¼': [1, 4], '¾': [3, 4], '⅕': [1, 5], '⅖': [2, 5], '⅗': [3, 5], '⅘': [4, 5], '⅙': [1, 6], '⅚': [5, 6], '⅐': [1, 7], '⅛': [1, 8], '⅜': [3, 8], '⅝': [5, 8], '⅞': [7, 8], '⅑': [1, 9], '⅒': [1, 10] };
export const VULG_RE = /[½⅓⅔¼¾⅕⅖⅗⅘⅙⅚⅐⅛⅜⅝⅞⅑⅒]|[⁰¹²³⁴-⁹]+⁄[₀-₉]+/;
const AR9 = '٠١٢٣٤٥٦٧٨٩';
const arD = (n) => String(n).replace(/\d/g, (d) => AR9[d]);
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹', SUB = '₀₁₂₃₄₅₆₇₈₉';
const fromScript = (t, map) => [...t].map((c) => AR9[map.indexOf(c)]).join('');
const vulg = (s) => s
  .replace(/([⁰¹²³⁴-⁹]+)⁄([₀-₉]+)/g, (m, a, b) => FRAC(fromScript(a, SUP), fromScript(b, SUB)))
  .replace(/[½⅓⅔¼¾⅕⅖⅗⅘⅙⅚⅐⅛⅜⅝⅞⅑⅒]/g, (c) => FRAC(arD(VULG[c][0]), arD(VULG[c][1])));
export function autoFrac(s) {
  if (VULG_RE.test(s)) s = vulg(s);
  if (!s.includes('/')) return s;
  return s
    .replace(parenParen, (m, a, b) => FRAC(a, b))
    .replace(parenTerm, (m, a, b) => FRAC(a, b))
    .replace(numNum, (m, a, b) => FRAC(a, b))
    .replace(termTerm, (m, a, b) => FRAC(a, b))
    .replace(termVar, (m, a, b) => FRAC(a, b));
}

/** معادلة كسور خارج $…$ (٣/٤ + ١/٥ =): تُعزل يسار-يمين حتى لا ينعكس ترتيبها داخل نص عربي. */
const ITEM = `(?:<span class="frac"><span>[^<]*</span><span>[^<]*</span></span>|${NUM})`;
const EQ_RUN = new RegExp(`${ITEM}(?:\\s*[=+\\-−×÷]\\s*${ITEM})+(?:\\s*=)?`, 'g');
const eqWrap = (s) => s.replace(EQ_RUN, (m) => (m.includes('class="frac"') ? `<span class="eqx">${m}</span>` : m));

function mathPart(s) {
  return autoFrac(s)
    .replace(/\{([^{}|]+)\|([^{}|]+)\}/g, '<span class="frac"><span>$1</span><span>$2</span></span>')
    .replace(/√\{([^{}]+)\}/g, '<span class="rad">√<span class="radin">$1</span></span>')
    .replace(/\^\{([^{}]+)\}/g, '<sup>$1</sup>');
}

/** نص مُهرَّب → HTML مع الكسور الأفقية (يُستخدم أيضاً في fracdom.js). */
export const fracHTML = (escaped) => eqWrap(autoFrac(escaped));

export function rich(text = '') {
  return esc(text)
    .split('$')
    .map((seg, i) => (i % 2 ? `<span class="mx">${mathPart(seg)}</span>` : eqWrap(autoFrac(seg)).replace(/\^\{([^{}]+)\}/g, '<sup>$1</sup>').replace(/√\{([^{}]+)\}/g, '<span class="rad">√<span class="radin">$1</span></span>')))
    .join('')
    .replace(/\n/g, '<br>');
}
