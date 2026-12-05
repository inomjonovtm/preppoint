/**
 * Boshlang'ich test kontenti formati. Barcha savollar original (Marra uchun yozilgan / generatsiya qilingan);
 * rasmiy SAT, IELTS yoki DTM materiallaridan ko'chirilmagan.
 *
 * Savol turlari va to'g'ri javob:
 *  single   — options: string[] (2–6 ta), correct: 'a' | 'b' | … (variant harfi)
 *  multi    — options: string[], correct: ['a','c']
 *  tfng     — correct: 'true' | 'false' | 'not_given'
 *  ynng     — correct: 'yes' | 'no' | 'not_given'
 *  short    — correct: '12' yoki ['colour','color'] (son javoblarda 0.5 = 1/2 = .5 teng)
 *  matching — options: { left: string[], right: string[] }, correct: { '1': 'B', '2': 'A' }
 *  writing  — options: { task: 1 | 2 }, correct yo'q
 *  speaking — correct yo'q
 * Matn: **qalin**, *kursiv*, formula $x^2$ yoki $$\frac{a}{b}$$ (KaTeX). `topic` — prisma/catalog.ts dagi mavzu nomi aynan.
 */
export interface SeedQuestion {
  type: 'single' | 'multi' | 'tfng' | 'ynng' | 'short' | 'matching' | 'writing' | 'speaking';
  prompt: string;
  options?: string[] | { left: string[]; right: string[] } | { task: 1 | 2 };
  correct?: string | string[] | Record<string, string>;
  explanation: string;
  topic?: string;
  points?: number;
}
export interface SeedSection {
  title: string;
  minutes?: number;
  /** SAT: 'math' | 'rw'; IELTS: 'listening' | 'reading' | 'writing' | 'speaking'; Milliy: yo'q */
  scoreKey?: string;
  scoreTable?: { raw: number; scaled: number }[];
  passage?: { title: string; body: string };
  questions: SeedQuestion[];
}
export interface SeedTest {
  exam: 'sat' | 'ielts' | 'milliy';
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
  /** true — nashr qilinmaydi (masalan Listening audiosiz) */
  draft?: boolean;
  sections: SeedSection[];
}
