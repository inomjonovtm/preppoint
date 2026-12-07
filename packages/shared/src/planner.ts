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

export type PlanItemKind = 'diagnostic' | 'mock' | 'practice' | 'review' | 'vocab' | 'speaking';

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
  /**
   * Kechki qayta tuzish oynasi (kun): berilsa faqat `today .. today+windowDays-1` qaytariladi va mock, daraja testi,
   * arafa takrorlashi qo'yilmaydi (ular bazada himoyalangan).
   */
  windowDays?: number;
  /** Yuklama ko'paytiruvchisi: kunlik daqiqa = min(minutesPerDay × loadBoost, 120). */
  loadBoost?: number;
  /** Himoyalangan elementlar (bajarilgan, o'tkazilgan nusxa, surilgan, mock) band qilgan daqiqa — kun bo'yicha. */
  reserved?: { date: string; minutes: number }[];
  /** Xatolar daftari: shu kuni takrorlash elementi («due»). */
  dueReview?: { date: string; minutes: number } | null;
  /** Bahosi yo'q (Writing / Speaking) mavzular: vaznli tanlovdan tashqari, har 7 kunda bir marta («quota»). */
  quotaTopics?: string[];
  /** Lug'at: har o'qish kuni bitta element (mock / daraja testi / arafa kunida — 5 daqiqa). */
  vocab?: { minutes: number };
  /** AI Speaking: har 7 kunda `perWeek` ta (mock kuni va arafada yo'q). Faqat AI Speaking ishlay olsa beriladi. */
  speaking?: { perWeek: number; minutes: number };
  /** Oyna rejimi: bazada mock / daraja testi / arafa bor kunlar — yangi mashq va speaking qo'yilmaydi, lug'at qisqa. */
  shortDays?: string[];
  /** Qiyinlik zinapoyasi boshlanadigan kun (reja boshlangan / Pro ochilgan kun); berilmasa — `today`. */
  rampFrom?: string;
}

/** Nega shu vazifa (o'quvchiga ko'rsatiladi). `pct` — mavzu o'zlashtirishi foizda. */
export interface PlanReason {
  code: 'weak' | 'due' | 'stretch' | 'keep' | 'mock' | 'diag' | 'eve' | 'quota' | 'vocab' | 'speaking';
  pct?: number;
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
  reason?: PlanReason;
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
/** Kunlik daqiqa va mashqlar chegarasi (yuklama oshganda ham). */
const MINUTES_CAP_DAY = 120;
const PERDAY_MAX = 4;
const VOCAB_SHORT_MINUTES = 5;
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
  for (const f of fixed.values()) f.reason = { code: f.kind === 'mock' ? 'mock' : f.kind === 'diagnostic' ? 'diag' : 'eve' };

  // oyna rejimi: mock, daraja testi va arafa bazada himoyalangan — qayta qo'yilmaydi
  const windowEnd = input.windowDays ? addDaysStr(today, input.windowDays) : null;
  if (windowEnd) fixed.clear();

  const dayMinutes = Math.min(MINUTES_CAP_DAY, Math.round(input.minutesPerDay * (input.loadBoost ?? 1)));
  const reserved = new Map<string, number>();
  for (const r of input.reserved ?? []) reserved.set(r.date, (reserved.get(r.date) ?? 0) + r.minutes);
  if (input.dueReview) reserved.set(input.dueReview.date, (reserved.get(input.dueReview.date) ?? 0) + input.dueReview.minutes);
  // oyna rejimida mock / daraja testi / arafa kunlari (bazada himoyalangan): faqat qisqa lug'at
  const shortSet = new Set(input.shortDays ?? []);
  const isShort = (d: string) => fixed.has(d) || shortSet.has(d);
  const perDayOn = (d: string) => {
    if (shortSet.has(d)) return 0;
    const busy = reserved.get(d) ?? 0;
    const free = dayMinutes - busy;
    if (busy > 0 && free < 15) return 0;
    return Math.min(PERDAY_MAX, Math.max(1, Math.floor(free / 15)));
  };

  // mavzular (birinchi uchragan tartibda) va har birining testlari; kvota mavzulari vaznli tanlovga kirmaydi
  const quota = new Set(input.quotaTopics ?? []);
  const byTopic = new Map<string, PlanPractice[]>();
  for (const p of input.practice) byTopic.set(p.topicId, [...(byTopic.get(p.topicId) ?? []), p]);
  const topics = [...byTopic.keys()].filter((t) => !quota.has(t)).map((topicId) => ({ topicId }));
  const quotaTopics = [...quota].filter((t) => byTopic.has(t));
  const pick = topics.length ? weightedPicker(topics, input.weakness) : null;
  const rampFrom = input.rampFrom && input.rampFrom < today ? input.rampFrom : today;
  const hardFrom = hardPhaseStart(rampFrom, examDate);
  const used = new Map<string, number>();
  const addBusy = (d: string, minutes: number) => reserved.set(d, (reserved.get(d) ?? 0) + minutes);

  // speaking (AI imtihonchi): har 7 kunlik bo'lakda `perWeek` ta, bo'sh kunlarga teng tarqatiladi; mock va arafada yo'q
  const speakingOn = new Set<string>();
  if (input.speaking && input.speaking.perWeek > 0) {
    const chunks = new Map<number, string[]>();
    for (const d of days) {
      if (isShort(d) || d === eve || perDayOn(d) === 0) continue;
      const c = Math.floor(diffDays(today, d) / 7);
      chunks.set(c, [...(chunks.get(c) ?? []), d]);
    }
    for (const free of chunks.values()) {
      const n = Math.min(input.speaking.perWeek, free.length);
      for (let k = 0; k < n; k++) speakingOn.add(free[Math.floor(((k + 0.5) * free.length) / n)]);
    }
    for (const d of speakingOn) addBusy(d, input.speaking.minutes);
  }
  // lug'at: har o'qish kuni (mock / daraja testi / arafa kunida qisqa — 5 daqiqa)
  const vocabMinutes = (d: string) => (isShort(d) ? VOCAB_SHORT_MINUTES : input.vocab!.minutes);
  if (input.vocab) for (const d of days) if (!isShort(d)) addBusy(d, input.vocab.minutes);

  // kvota: har 7 kunlik bo'lakda j-chi kvota mavzusi bo'lakning (j+1)-chi bo'sh o'qish kunida
  const quotaOn = new Map<string, string[]>();
  const chunkFree = new Map<number, string[]>();
  for (const d of days) {
    if (fixed.has(d) || perDayOn(d) === 0) continue;
    const c = Math.floor(diffDays(today, d) / 7);
    chunkFree.set(c, [...(chunkFree.get(c) ?? []), d]);
  }
  for (const free of chunkFree.values())
    quotaTopics.forEach((t, j) => {
      const d = free[Math.min(j, free.length - 1)];
      quotaOn.set(d, [...(quotaOn.get(d) ?? []), t]);
    });

  const reasonFor = (topicId: string, target: number): PlanReason => {
    if (quota.has(topicId)) return { code: 'quota' };
    const acc = input.accuracy?.[topicId];
    const pct = acc === undefined ? undefined : Math.round(acc * 100);
    if ((input.weakness[topicId] ?? 0.5) > 0.5) return pct === undefined ? { code: 'weak' } : { code: 'weak', pct };
    if (acc !== undefined && acc >= 0.75 && target > startDifficulty(acc) + 1e-9) return { code: 'stretch', pct };
    return pct === undefined ? { code: 'keep' } : { code: 'keep', pct };
  };
  const practiceItem = (d: string, topicId: string): PlanItemDraft => {
    const target = targetDifficulty(startDifficulty(input.accuracy?.[topicId]), rampFrom, hardFrom, d);
    const p = pickByDifficulty(byTopic.get(topicId)!, target, used);
    return { date: d, kind: 'practice', testId: p.testId, topicId, minutes: p.minutes, targetDifficulty: Math.round(target * 100) / 100, reason: reasonFor(topicId, target) };
  };

  const out: PlanItemDraft[] = [];
  for (const d of days) {
    if (windowEnd && d >= windowEnd) break;
    const f = fixed.get(d);
    if (input.vocab) out.push({ date: d, kind: 'vocab', testId: null, topicId: null, minutes: vocabMinutes(d), reason: { code: 'vocab' } });
    if (f) {
      out.push(f);
      continue;
    }
    if (speakingOn.has(d)) out.push({ date: d, kind: 'speaking', testId: null, topicId: null, minutes: input.speaking!.minutes, reason: { code: 'speaking' } });
    if (input.dueReview?.date === d) out.push({ date: d, kind: 'review', testId: null, topicId: null, minutes: input.dueReview.minutes, reason: { code: 'due' } });
    const n = perDayOn(d);
    const q = (quotaOn.get(d) ?? []).slice(0, n);
    for (const t of q) out.push(practiceItem(d, t));
    if (!pick) continue;
    for (let i = q.length; i < n; i++) out.push(practiceItem(d, pick().topicId));
  }
  return out;
}

/**
 * Reja o'zgarishlari jurnali: eski va yangi oynadagi mavzu takrorlanishi farqi |Δ| > 1 bo'lganlar, eng katta farq
 * birinchi, ko'pi bilan 3 ta. `pct` — mavzuning hozirgi o'zlashtirishi.
 */
export function planChanges(before: { topicId: string | null }[], after: { topicId: string | null }[], mastery: Record<string, { m: number }>): { code: 'less' | 'more'; topicId: string; pct: number }[] {
  const count = (xs: { topicId: string | null }[]) => {
    const m = new Map<string, number>();
    for (const x of xs) if (x.topicId) m.set(x.topicId, (m.get(x.topicId) ?? 0) + 1);
    return m;
  };
  const a = count(before);
  const b = count(after);
  return [...new Set([...a.keys(), ...b.keys()])]
    .map((topicId) => ({ topicId, delta: (b.get(topicId) ?? 0) - (a.get(topicId) ?? 0) }))
    .filter((x) => Math.abs(x.delta) > 1)
    .sort((x, y) => Math.abs(y.delta) - Math.abs(x.delta))
    .slice(0, 3)
    .map((x) => ({ code: x.delta > 0 ? ('more' as const) : ('less' as const), topicId: x.topicId, pct: Math.round((mastery[x.topicId]?.m ?? 0) * 100) }));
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
  // takrorlash, lug'at va speaking ko'chirilmaydi (kunlik; ertaga o'zi yangisi bor)
  const newly = out.filter((i, idx) => i.status === 'missed' && items[idx].status === 'todo' && i.kind !== 'review' && i.kind !== 'vocab' && i.kind !== 'speaking');
  for (const m of newly) {
    const day = days.find((d) => !used.has(d) && !(m.kind !== 'practice' && mockOn.has(d)));
    if (!day) continue;
    used.add(day);
    if (m.kind !== 'practice') mockOn.add(day);
    out.push({ ...m, id: '', date: day, status: 'todo' });
  }
  return out;
}
