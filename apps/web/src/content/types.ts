/**
 * Ochiq kontent (SEO): qo'llanma maqolalari va bepul kalkulyatorlar. Faqat ma'lumot — React yoki CSS import
 * qilmang: vite.config.ts (seo.ts orqali) build vaqtida shu fayllarni Node'da o'qiydi.
 *
 * Matnda **qalin** ishlatish mumkin (GuidePage `**…**` ni <b> qiladi). Faktlar — docs/EXAM_FORMATS.md (manbali);
 * narx va sanalar yozilmaydi (tez eskiradi), «taxminiy» bo'lgan raqamlar shunday deb ataladi.
 */
export type GuideLang = 'uz' | 'ru';
export type GuideExam = 'sat' | 'ielts' | 'cefr' | null;

export type GuideBlock =
  | { t: 'h2'; text: string }
  | { t: 'h3'; text: string }
  | { t: 'p'; text: string }
  | { t: 'ul'; items: string[] }
  | { t: 'ol'; items: string[] }
  | { t: 'table'; head: string[]; rows: string[][] }
  /** Ajratilgan maslahat qutisi. */
  | { t: 'tip'; text: string }
  /** «Bepul daraja testi» chaqirig'i (maqola o'rtasida bir marta). */
  | { t: 'cta' };

export interface Guide {
  /** URL qismi: /qollanma/<slug> (uz) yoki /ru/guide/<slug> (ru). Lotin, kichik harf, «-». */
  slug: string;
  lang: GuideLang;
  exam: GuideExam;
  /** <title> — 50–65 belgi, asosiy kalit so'z boshida. */
  title: string;
  /** meta description — 140–160 belgi. */
  description: string;
  h1: string;
  /** Kirish (1–2 gap): savolga darhol javob. */
  lead: string;
  /** Oxirgi yangilanish, YYYY-MM-DD. */
  updated: string;
  blocks: GuideBlock[];
  /** Savol-javoblar (FAQPage schema): 3–6 ta. */
  faq: [string, string][];
  /** Shu tildagi boshqa maqolalar slug'lari (2–4). */
  related: string[];
  /** Boshqa tildagi tarjimasining slug'i (hreflang). */
  alt?: string;
}

/** Bepul kalkulyator (meta; komponent — screens/tools). */
export interface ToolMeta {
  id: 'ielts-band' | 'sat-ball' | 'cefr-ball';
  lang: GuideLang;
  exam: Exclude<GuideExam, null>;
  title: string;
  description: string;
  h1: string;
  lead: string;
}
