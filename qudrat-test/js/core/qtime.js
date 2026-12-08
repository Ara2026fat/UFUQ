/** مؤقّت صامت لزمن السؤال: لا يظهر للطالب، ولا يُحسب فيه وقت خروجه من الصفحة. ARAFAT ALRAJHI © 2026 */
let hiddenTotal = 0, hiddenAt = document.visibilityState === 'hidden' ? Date.now() : 0;
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') { if (!hiddenAt) hiddenAt = Date.now(); } else if (hiddenAt) { hiddenTotal += Date.now() - hiddenAt; hiddenAt = 0; }
});
const away = () => hiddenTotal + (hiddenAt ? Date.now() - hiddenAt : 0);
export function qtimer() {
  const t0 = Date.now(), a0 = away();
  return { ms: () => Math.max(0, Date.now() - t0 - (away() - a0)) };
}

/** الزمن المستهدف للسؤال = زمن الاختبار الحقيقي في المنصة: ٢٥ دقيقة لـ٢٤ سؤالاً ≈ ٦٢ ثانية. */
export const TARGET_S = 62;
export const clock = (ms) => { const s = Math.floor(ms / 1000), m = Math.floor(s / 60); return `${m}:${String(s % 60).padStart(2, '0')}`; };
export const paceClass = (secs) => (secs <= TARGET_S ? 'ok' : secs <= TARGET_S * 1.5 ? 'warn' : 'bad');
