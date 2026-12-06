import type { Skill, SpeakingOptions, TestFormat, WritingOptions } from '@marra/shared';

/**
 * Boshlang'ich test kontenti formati. Barcha savollar original (Marra uchun yozilgan / generatsiya qilingan);
 * rasmiy SAT, IELTS yoki DTM materiallaridan ko'chirilmagan.
 *
 * Savol turlari va to'g'ri javob:
 *  single   — options: string[] (2–10 ta), correct: 'a' | 'b' | … (variant harfi). Moslash topshiriqlari (CEFR
 *             Listening 3/4, Reading 2/3) — har band alohida `single` savol, umumiy variantlar ro'yxati bilan
 *  multi    — options: string[], correct: ['a','c']
 *  tfng     — correct: 'true' | 'false' | 'not_given'
 *  ynng     — correct: 'yes' | 'no' | 'not_given'
 *  short    — correct: '12' yoki ['colour','color'] (son javoblarda 0.5 = 1/2 = .5 teng)
 *  matching — options: { left: string[], right: string[] }, correct: { '1': 'B', '2': 'A' } (bitta savol — butun juftliklar)
 *  writing  — options: WritingOptions { task: '1' | '1.1' | '1.2' | '2', minWords?, maxWords? } (eski: { task: 1 | 2 }); correct yo'q
 *  speaking — options: SpeakingOptions { part, prepSec, speakSec, images?, table?: { for, against }, cue? }; correct yo'q
 * Matn: **qalin**, *kursiv*, formula $x^2$ yoki $$\frac{a}{b}$$ (KaTeX). `topic` — prisma/catalog.ts dagi mavzu nomi aynan.
 *
 * Imtihon formatlari (docs/EXAM_FORMATS.md, «Implementation notes»; tekshiruv — prisma/content/blueprints.ts):
 *  - `format: 'standard'` — bitta taymer (Milliy; eski «(qisqa)» mocklar);
 *  - `format: 'sequential'` — bosqichlar ketma-ket: bir xil `stage` raqamli bo'limlar bitta taymer ostida
 *    (bosqich vaqti — bo'limlar `minutes` yig'indisi), `breakAfter` — keyingi tanaffus (daqiqa);
 *  - `format: 'sat_adaptive'` — sequential + 2-modul: bir `stage` da `variant: 'easy'` va `variant: 'hard'` bo'limlari.
 *    Marshrut chegarasi: `meta.routing` ({ math: 15, rw: 18 } standart). Pretest savollari — `scored: false`.
 */
export interface SeedQuestion {
  type: 'single' | 'multi' | 'tfng' | 'ynng' | 'short' | 'matching' | 'writing' | 'speaking';
  prompt: string;
  options?: string[] | { left: string[]; right: string[] } | { task: 1 | 2 } | WritingOptions | SpeakingOptions;
  correct?: string | string[] | Record<string, string>;
  explanation: string;
  topic?: string;
  points?: number;
  /** false — sinov (pretest) savoli: ballga kirmaydi, o'quvchiga belgilanmaydi (SAT: har modulda 2 ta). */
  scored?: boolean;
  /** Domen yorlig'i. SAT RW: craft_structure | information_ideas | standard_conventions | expression_ideas;
   *  SAT Math: algebra | advanced_math | problem_solving | geometry_trig. */
  domain?: string;
  /** Faqat seed (bazaga yozilmaydi): Milliy ochiq topshirig'ining a) / b) qismi — tekshiruvchi topshiriqlarni sanaydi. */
  sub?: 'a' | 'b';
  /**
   * Qiyinlik: 1 oson, 2 o'rta (standart), 3 qiyin. Test qiyinligi — savollar o'rtachasi; shaxsiy reja mavzu mashqlarini
   * shu bo'yicha tanlaydi (boshida osonroq, imtihonga yaqin — qiyin).
   */
  difficulty?: 1 | 2 | 3;
}
export interface SeedSection {
  title: string;
  minutes?: number;
  /** SAT: 'math' | 'rw'; IELTS: 'listening' | 'reading' | 'writing' | 'speaking'; Milliy/CEFR: yo'q (CEFR — `skill`) */
  scoreKey?: string;
  scoreTable?: { raw: number; scaled: number }[];
  passage?: { title: string; body: string };
  /** Listening transkripti («A: …», «B: …», «NARRATOR: …» qatorlari): o'quvchiga berilmaydi; admin TTS shundan audio yasaydi. */
  transcript?: string;
  /** Bosqich raqami: bir xil raqamli bo'limlar bitta taymer ostida. */
  stage?: number;
  /** sat_adaptive: 2-modul varianti. */
  variant?: 'easy' | 'hard';
  skill?: Skill;
  /** Audio necha marta (IELTS 1, CEFR 2). */
  audioPlays?: number;
  /** Shu bo'limdan keyin tanaffus (daqiqa). */
  breakAfter?: number;
  questions: SeedQuestion[];
}
export interface SeedTest {
  exam: 'sat' | 'ielts' | 'milliy' | 'cefr';
  /** prisma/catalog.ts dagi fan/bo'lim slug'i */
  subject: string;
  kind: 'diagnostic' | 'mock' | 'practice';
  title: string;
  minutes: number;
  pro?: boolean;
  variant?: 'academic' | 'general';
  /** practice uchun majburiy: mavzu nomi */
  topic?: string;
  scoreTable?: { raw: number; scaled: number }[];
  /** standart: 'standard' */
  format?: TestFormat;
  /** { routing?: { math?, rw? }, delivery?: 'paper' | 'computer', stageTitles?: { "<stage>": title } } */
  meta?: Record<string, unknown>;
  /** true — nashr qilinmaydi (masalan Listening audiosiz) */
  draft?: boolean;
  sections: SeedSection[];
}
