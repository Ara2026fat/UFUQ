/**
 * Feature flags: how new capabilities are added later without rebuilding.
 * A feature ships dark (false), gets a route + nav entry, then flips to true.
 */
export const FEATURES = [
  { key: 'core.practice',   on: true,  title: 'التدريب السريع والتدريب حسب الموضوع' },
  { key: 'core.mistakes',   on: true,  title: 'التعلم من الخطأ (شرح بديل + سؤال مشابه)' },
  { key: 'core.approval',   on: true,  title: 'دورة اعتماد المحتوى من الأستاذ' },
  { key: 'next.diagnostic', on: true, title: 'ماذا أفعل الآن؟ (تشخيص + أضعف موضوع)' },
  { key: 'next.exam',       on: true,  title: 'محاكاة اختبار بزمن حقيقي' },
  { key: 'next.review',     on: false, title: 'المراجعة الذكية المتباعدة' },
  { key: 'next.challenges', on: false, title: 'التحديات والمنافسة' },
  { key: 'next.ai',         on: false, title: 'المساعد الذكي (بعد اعتماد قواعده)' },
  { key: 'next.backend',    on: true,  title: 'تسجيل الطلاب بالاسم والجوال في قاعدة بيانات مركزية' },
  { key: 'core.ustaz',      on: true,  title: 'دروس الأستاذ المسجّلة (٣٦ فيديو) مع الحذف لجميع الطلاب' },
  { key: 'core.free',       on: true,  title: 'الفترة المجانية: كل أقسام التطبيق مفتوحة للطالب' },
];
export const isOn = (key) => !!FEATURES.find((f) => f.key === key)?.on;
