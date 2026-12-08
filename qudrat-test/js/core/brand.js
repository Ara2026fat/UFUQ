// Single source for rights/attribution text.
import { getPart } from '../store/part.js';
/** مشرف كل قسم (شراكة تعليمية: الكمي مع الأستاذ إبراهيم، واللفظي مع الأستاذ أحمد). */
export const SUPERVISORS = { quant: 'الأستاذ إبراهيم البربري', verbal: 'الأستاذ أحمد عبدالله' };
export const supervisor = (part = getPart()) => SUPERVISORS[part === 'verbal' ? 'verbal' : 'quant'];
export const supervisedBy = (part = getPart()) => 'بإشراف ' + supervisor(part);
export const firstName = (part = getPart()) => (part === 'verbal' ? 'الأستاذ أحمد' : 'الأستاذ إبراهيم');
export const copyright = (part = getPart()) => '© ٢٠٢٦ أفق — جميع الحقوق محفوظة\nثمرة شراكة تعليمية بين عرفات الراجحي و' + supervisor(part);
export const COPYRIGHT = copyright('quant');
// آخر تحديث للنسخة (٢٤ ساعة، توقيت الرياض) — يُحدَّث تلقائياً عبر tools/stamp.py
export const BUILD = '١٥ نوفمبر ٢٠٢٦ — ٢١:٥٧';
// رقم واتساب لاستقبال بلاغات الأخطاء بصيغة دولية بلا + (مثال: 9665XXXXXXXX). اتركه فارغاً لإخفاء زر البلاغ.
export const REPORT_WHATSAPP = '966597423466';
