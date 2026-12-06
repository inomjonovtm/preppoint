/**
 * Reja tuzuvchi — sof funksiyalar (tasodif yo'q: bir xil kirish → bir xil reja). Spetsifikatsiya 7.5.
 *  - 1-o'qish kuni: daraja testi (kerak bo'lsa).
 *  - To'liq mocklar oxiridan boshlab joylanadi: oxirgisi imtihondan 3–4 kun oldin, keyin orqaga qadam —
 *    imtihondan 21 kun oldingacha 10 kun, oxirgi 3 haftada 6 kun; daraja testidan 3 kundan yaqin mock tashlanadi.
 *  - Imtihondan oldingi kun (o'qish kuni bo'lsa) — takrorlash.
 *  - Qolgan o'qish kunlari — kuniga floor(daqiqa / 15) ta (1…3) mavzu mashqi; zaif mavzular ko'proq
 *    (og'irlik 0.2 + zaiflik, «silliq og'irlikli navbat»).
 *  - Qiyinlik (1 oson, 2 o'rta, 3 qiyin) — har mavzu foydalanuvchining shu mavzudagi darajasidan bir pog'ona pastdan
 *    boshlanadi va hafta sayin ko'tariladi; «qiyin bosqich» (imtihondan 3 hafta oldin, qisqa rejada — muddatning
 *    40% idan keyin) — faqat qiyin mashqlar va mocklar. Mavzuning mashqlaridan maqsad qiyinlikka eng yaqini tanlanadi
 *    (teng bo'lsa — kamroq berilgani); kerakli qiyinlikdagi test bo'lmasa eng yaqini olinadi.
 *  - Imtihonga 7 kundan kam: shoshilinch reja — daraja testi, bitta mock, qolgani mashq.
 */
import { addDaysStr, diffDays, isoWeekday } from './time';

export type PlanItemKind = 'diagnostic' | 'mock' | 'practice' | 'review';

export interface PlanInput {
  today: string;
  examDate: string;
  minutesPerDay: number;
  /** ISO hafta kunlari 1 (dushanba) … 7 (yakshanba). */
  studyDays: number[];
  needsDiagnostic: boolean;
  diagnosticTestId: string | null;
  /** Tartibda; yetmasa oxirgisi qayta ishlatiladi. */
  mockTestIds: string[];
  /** Mavzu mashqlari: bir mavzuda bir nechta (har xil qiyinlikdagi) test bo'lishi mumkin; tartib — ustuvorlik. */
  practice: PlanPractice[];
  /** topicId → 0..1 (1 — eng zaif); berilmagani 0.5. */
  weakness: Record<string, number>;
  /**
   * topicId → 0..1: so'nggi daraja testi / mockdagi aniqlik. Mavzuning boshlang'ich qiyinligi shundan
   * (`startDifficulty`); berilmagan mavzu — oson (1) dan boshlanadi.
   */
  accuracy?: Record<string, number>;
}

export interface PlanPractice {
  topicId: string;
  testId: string;
  minutes: number;
  /** Test qiyinligi 1..3 (savollar qiyinligining o'rtachasi); berilmasa — 2 (o'rta). */
  difficulty?: number;
}

export interface PlanItemDraft {
  date: string;
  kind: PlanItemKind;
  testId: string | null;
  topicId: string | null;
  minutes: number;
  /** Mashq: shu kun uchun maqsad qiyinlik (1..3, haftalik zinapoya). Bazaga yozilmaydi. */
  targetDifficulty?: number;
}

export interface PlanItemState extends PlanItemDraft {
  /** Bazadagi id; yangi (ko'chirilgan) nusxada — bo'sh satr. */
  id: string;
  status: 'todo' | 'done' | 'missed';
}

export const DIFFICULTY_EASY = 1;
export const DIFFICULTY_MEDIUM = 2;
export const DIFFICULTY_HARD = 3;
/** Qiyin bosqich imtihondan shuncha kun oldin boshlanadi (qisqa rejada — kechroq, `hardPhaseStart`). */
const HARD_PHASE_DAYS = 21;
/** Qisqa rejada ham qiyin bosqichdan oldin muddatning kamida shuncha ulushi zinapoyaga ketadi. */
const RAMP_MIN_SHARE = 0.4;

/** Mavzu aniqligi (0..1) → foydalanuvchi darajasi: < 50% — 1, < 80% — 2, aks holda 3. */
export function levelFromAccuracy(accuracy: number): 1 | 2 | 3 {
  if (!(accuracy >= 0.5)) return 1;
  return accuracy >= 0.8 ? 3 : 2;
}

/** Mavzuning boshlang'ich qiyinligi: daraja testidagi darajadan bir pog'ona past (ma'lumot yo'q — oson). */
export function startDifficulty(accuracy: number | undefined): number {
  if (accuracy === undefined || !Number.isFinite(accuracy)) return DIFFICULTY_EASY;
  return Math.max(DIFFICULTY_EASY, levelFromAccuracy(accuracy) - 1);
}

/** Qiyin bosqich boshlanadigan kun: imtihondan 21 kun oldin, lekin rejaning 40% idan oldin emas. */
export function hardPhaseStart(today: string, examDate: string): string {
  const span = Math.max(0, diffDays(today, examDate));
  const byShare = addDaysStr(today, Math.ceil(span * RAMP_MIN_SHARE));
  const byExam = addDaysStr(examDate, -HARD_PHASE_DAYS);
  return byShare > byExam ? byShare : byExam;
}

/**
 * Shu kun uchun maqsad qiyinlik: `start` dan hafta sayin teng qadam bilan ko'tariladi (bir hafta ichida o'zgarmaydi),
 * qiyin bosqichda — 3.
 */
export function targetDifficulty(start: number, today: string, hardFrom: string, date: string): number {
  if (date >= hardFrom) return DIFFICULTY_HARD;
  const rampWeeks = Math.max(1, Math.ceil(diffDays(today, hardFrom) / 7));
  const week = Math.max(0, Math.floor(diffDays(today, date) / 7));
  const p = Math.min(1, week / rampWeeks);
  return start + (DIFFICULTY_HARD - start) * p;
}

/** Testlar ro'yxatidan maqsad qiyinlikka eng yaqini; teng bo'lsa — kamroq berilgani, keyin ro'yxatdagi tartib. */
function pickByDifficulty(tests: PlanPractice[], target: number, used: Map<string, number>): PlanPractice {
  let best = tests[0];
  let bestKey: [number, number] = [Infinity, Infinity];
  for (const t of tests) {
    const dist = Math.round(Math.abs((t.difficulty ?? DIFFICULTY_MEDIUM) - target) * 100);
    const n = used.get(t.testId) ?? 0;
    if (dist < bestKey[0] || (dist === bestKey[0] && n < bestKey[1])) {
      best = t;
      bestKey = [dist, n];
    }
  }
  used.set(best.testId, (used.get(best.testId) ?? 0) + 1);
  return best;
}

const MOCK_MINUTES = 120;
const DIAG_MINUTES = 30;
const REVIEW_MINUTES = 20;

function studyDates(from: string, until: string, studyDays: number[]): string[] {
  const out: string[] = [];
  const set = new Set(studyDays);
  for (let d = from; d < until; d = addDaysStr(d, 1)) if (set.has(isoWeekday(d))) out.push(d);
  return out;
}

/** Silliq og'irlikli navbat: har bir tanlovda og'irlikka mutanosib, deterministik. */
function weightedPicker<T extends { topicId: string }>(items: T[], weakness: Record<string, number>): () => T {
  const w = items.map((i) => 0.2 + Math.min(1, Math.max(0, weakness[i.topicId] ?? 0.5)));
  const total = w.reduce((a, b) => a + b, 0);
  const cur = items.map(() => 0);
  return () => {
    let best = 0;
    for (let i = 0; i < items.length; i++) {
      cur[i] += w[i];
      if (cur[i] > cur[best] + 1e-12) best = i;
    }
    cur[best] -= total;
    return items[best];
  };
}

export function buildPlan(input: PlanInput): PlanItemDraft[] {
  const { today, examDate } = input;
  if (diffDays(today, examDate) <= 0) return [];
  const days = studyDates(today, examDate, input.studyDays);
  if (!days.length) return [];

  const fixed = new Map<string, PlanItemDraft>();
  const diagDay = input.needsDiagnostic && input.diagnosticTestId ? days[0] : null;
  if (diagDay) fixed.set(diagDay, { date: diagDay, kind: 'diagnostic', testId: input.diagnosticTestId, topicId: null, minutes: DIAG_MINUTES });

  const mockDays: string[] = [];
  const latestOnOrBefore = (limit: string) => [...days].reverse().find((d) => d <= limit);
  if (diffDays(today, examDate) < 7) {
    const d = latestOnOrBefore(addDaysStr(examDate, -3));
    if (d && d !== diagDay && (!diagDay || d > diagDay)) mockDays.push(d);
  } else {
    let last = days.filter((d) => d >= addDaysStr(examDate, -4) && d <= addDaysStr(examDate, -3)).at(-1) ?? latestOnOrBefore(addDaysStr(examDate, -4));
    const cut = addDaysStr(examDate, -21);
    const tooClose = (d: string) => !!diagDay && diffDays(diagDay, d) < 3;
    while (last && !tooClose(last)) {
      mockDays.unshift(last);
      const target = addDaysStr(last, last > cut ? -6 : -10);
      // qadamdan uzoqlashmaslik uchun: maqsad sanadan keyingi eng yaqin o'qish kuni (bo'shliq qadamdan oshmaydi)
      last = days.find((d) => d >= target && d < last!);
      if (last && last < today) last = undefined;
    }
  }
  if (input.mockTestIds.length) {
    mockDays.forEach((d, i) => fixed.set(d, { date: d, kind: 'mock', testId: input.mockTestIds[Math.min(i, input.mockTestIds.length - 1)], topicId: null, minutes: MOCK_MINUTES }));
  }

  const eve = addDaysStr(examDate, -1);
  if (days.includes(eve) && !fixed.has(eve)) fixed.set(eve, { date: eve, kind: 'review', testId: null, topicId: null, minutes: REVIEW_MINUTES });

  const perDay = Math.min(3, Math.max(1, Math.floor(input.minutesPerDay / 15)));
  // mavzular (birinchi uchragan tartibda) va har birining testlari
  const byTopic = new Map<string, PlanPractice[]>();
  for (const p of input.practice) byTopic.set(p.topicId, [...(byTopic.get(p.topicId) ?? []), p]);
  const topics = [...byTopic.keys()].map((topicId) => ({ topicId }));
  const pick = topics.length ? weightedPicker(topics, input.weakness) : null;
  const hardFrom = hardPhaseStart(today, examDate);
  const used = new Map<string, number>();
  const out: PlanItemDraft[] = [];
  for (const d of days) {
    const f = fixed.get(d);
    if (f) {
      out.push(f);
      continue;
    }
    if (!pick) continue;
    for (let i = 0; i < perDay; i++) {
      const { topicId } = pick();
      const target = targetDifficulty(startDifficulty(input.accuracy?.[topicId]), today, hardFrom, d);
      const p = pickByDifficulty(byTopic.get(topicId)!, target, used);
      out.push({ date: d, kind: 'practice', testId: p.testId, topicId, minutes: p.minutes, targetDifficulty: Math.round(target * 100) / 100 });
    }
  }
  return out;
}

/**
 * O'tib ketgan bajarilmagan elementlar → `missed`; mashq, mock va daraja testi uchun bugundan keyingi birinchi
 * o'qish kuniga yangi `todo` nusxa (id = ''). Bir kunga bittadan ortiq ko'chmaydi, imtihon kunidan keyinga emas.
 */
export function shiftMissed(items: PlanItemState[], today: string, studyDays: number[], examDate: string): PlanItemState[] {
  const out = items.map((i) => (i.date < today && i.status === 'todo' ? { ...i, status: 'missed' as const } : { ...i }));
  const days = studyDates(today, examDate, studyDays);
  const used = new Set<string>();
  const mockOn = new Set(out.filter((i) => i.kind === 'mock' && i.status !== 'missed').map((i) => i.date));
  const newly = out.filter((i, idx) => i.status === 'missed' && items[idx].status === 'todo' && i.kind !== 'review');
  for (const m of newly) {
    const day = days.find((d) => !used.has(d) && !(m.kind !== 'practice' && mockOn.has(d)));
    if (!day) continue;
    used.add(day);
    if (m.kind !== 'practice') mockOn.add(day);
    out.push({ ...m, id: '', date: day, status: 'todo' });
  }
  return out;
}
