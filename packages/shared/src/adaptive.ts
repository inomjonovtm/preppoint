/**
 * Moslashuvchan mashq («smart mashq») — sof mantiq. Tayyor uzun test o'rniga savollar bazadan bittalab tanlanadi:
 *  - mavzu: o'quvchining zaif joylari (o'zlashtirish past bo'lsa — vazn katta);
 *  - qiyinlik: 1..3 oralig'idagi uzluksiz daraja; har javobdan keyin ko'tariladi yoki tushadi;
 *  - yangilik: hali ko'rilmagan savol birinchi, oldin xato qilingani — keyin, to'g'ri yechilgani — eng oxirida;
 *  - matnli (Reading / Listening) savollar bitta matn atrofida ketma-ket beriladi.
 * Hammasi tasodifiy son manbasini tashqaridan oladi — testlarda natija takrorlanadi.
 */

export const DRILL_MIN = 5;
export const DRILL_MAX = 12;
export const DRILL_DEFAULT = 8;
/** Bitta savolga o'rtacha vaqt (daqiqa) — sessiya hajmi va «≈ N daq» yozuvi uchun. */
export const DRILL_MIN_PER_QUESTION = 1.5;
/** Sessiya oxirida qayta so'raladigan xato savollar (ko'pi bilan). */
export const DRILL_RETRY_MAX = 2;
/** Bitta matn / audio atrofida ketma-ket savollar (ko'pi bilan). */
export const DRILL_UNIT_RUN = 4;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Rejadagi daqiqadan savollar soni: 5..12 (berilmasa — 8). */
export function drillSize(minutes?: number | null): number {
  if (!minutes || !Number.isFinite(minutes)) return DRILL_DEFAULT;
  return clamp(Math.round(minutes / DRILL_MIN_PER_QUESTION), DRILL_MIN, DRILL_MAX);
}

export const drillMinutes = (size: number): number => Math.max(3, Math.round(size * DRILL_MIN_PER_QUESTION));

/**
 * Boshlang'ich daraja (1..3) o'zlashtirishdan: ~35% → 1 (oson), ~60% → 2 (o'rta), ~85% → 3 (qiyin).
 * Baho yo'q (yangi mavzu) — 1.5: osonroqdan boshlab, tez ko'tariladi.
 */
export function startLevel(m?: { m: number; n: number } | null): number {
  if (!m || !(m.n > 0)) return 1.5;
  return clamp(1 + (m.m - 0.35) / 0.25, 1, 3);
}

/**
 * Javobdan keyingi daraja. To'g'ri: +0.25 (ketma-ket 3-chi va undan keyingi to'g'ri javobda +0.35 — tez ko'tarilish);
 * xato: −0.5. Shu bilan aniqlik ~65–70% atrofida tebranadi (qiyin, lekin uddalasa bo'ladigan zona).
 * `run` — shu javobni ham hisobga olgan ketma-ket to'g'ri javoblar soni.
 */
export function nextLevel(level: number, correct: boolean, run: number): number {
  const step = correct ? (run >= 3 ? 0.35 : 0.25) : -0.5;
  return Math.round(clamp(level + step, 1, 3) * 100) / 100;
}

/** Uzluksiz daraja → savol qiyinligi (1 | 2 | 3). */
export const levelBand = (level: number): 1 | 2 | 3 => (level < 1.67 ? 1 : level < 2.34 ? 2 : 3);

/** Savol uchun XP: qiyinlikka qarab 10 / 15 / 20, ketma-ket to'g'ri javoblar uchun bonus (ko'pi bilan +10). */
export function drillXp(difficulty: number, correct: boolean, run: number): number {
  if (!correct) return 0;
  return 10 + 5 * (clamp(Math.round(difficulty), 1, 3) - 1) + clamp((run - 2) * 2, 0, 10);
}
/** Sessiyani tugatgani uchun bonus; xatosiz bo'lsa — qo'shimcha. */
export const drillFinishXp = (correct: number, total: number): number => (total > 0 ? 20 + (correct === total ? 15 : 0) : 0);

/** Kunlik XP maqsadi: kuniga ajratilgan daqiqadan (20 daq → 80 XP). */
export const dailyXpGoal = (minutesPerDay: number): number => clamp(Math.round((minutesPerDay * 4) / 10) * 10, 40, 240);

/** Havzadagi savol: [id, mavzu, qiyinlik, birlik (matn/audio bo'limi) yoki null, yangilik, tartib]. */
export interface DrillCandidate {
  id: string;
  topicId: string;
  difficulty: number;
  /** Bir matn / audio atrofidagi savollar bitta birlik (bo'lim id si); mustaqil savol — null. */
  unit: string | null;
  /** 0 — hali ko'rilmagan, 1 — oldin xato qilingan, 2 — oldin to'g'ri yechilgan. */
  seen: 0 | 1 | 2;
  /** Birlik ichidagi tartib. */
  sort: number;
}

export interface DrillPick {
  candidates: DrillCandidate[];
  /** Shu sessiyada berilgan savollar. */
  used: ReadonlySet<string>;
  level: number;
  /** Mavzu vazni (zaiflik): katta bo'lsa — ko'proq tushadi. Yo'q mavzu — 1. */
  weights: Record<string, number>;
  /** Oxirgi berilgan savol (birlikni davom ettirish va mavzularni almashtirish uchun). */
  last?: { topicId: string; unit: string | null; unitRun: number } | null;
  rnd?: () => number;
}

const SEEN_FACTOR = [1, 0.45, 0.08] as const;

/**
 * Keyingi savol. Avval: joriy matn / audio birligida savol qolgan bo'lsa (va ketma-ket chegaradan oshmagan) — o'sha.
 * Aks holda har nomzodga ball: mavzu vazni × yangilik × qiyinlik mosligi; oxirgi mavzu biroz pasaytiriladi
 * (mavzular aralashib keladi). Eng yuqori balli nomzodlar ichidan vaznli tasodifiy tanlov.
 */
export function pickDrillQuestion(p: DrillPick): DrillCandidate | null {
  const rnd = p.rnd ?? Math.random;
  const all = p.candidates.filter((c) => !p.used.has(c.id));
  if (!all.length) return null;
  // to'g'ri yechilgan savol qayta berilmaydi — hali ko'rilmagan yoki xato qilingan savol qolgan ekan
  const fresh = all.filter((c) => c.seen !== 2);
  const free = fresh.length ? fresh : all;
  const last = p.last ?? null;
  if (last?.unit && last.unitRun < DRILL_UNIT_RUN) {
    const same = free.filter((c) => c.unit === last.unit).sort((a, b) => a.sort - b.sort);
    if (same.length) return same[0];
  }
  const score = (c: DrillCandidate) => {
    const w = Math.max(0.05, p.weights[c.topicId] ?? 1);
    const fit = 1 / (1 + 2.2 * Math.abs(c.difficulty - p.level) ** 2);
    const vary = last && last.topicId === c.topicId && Object.keys(p.weights).length > 1 ? 0.6 : 1;
    return w * SEEN_FACTOR[c.seen] * fit * vary;
  };
  const ranked = free.map((c) => ({ c, s: score(c) })).sort((a, b) => b.s - a.s || (a.c.id < b.c.id ? -1 : 1));
  // matnli birlik boshidan boshlanadi: birlikning eng kichik tartibli bo'sh savoli
  const top = ranked.slice(0, 6);
  const total = top.reduce((s, x) => s + x.s, 0);
  let r = rnd() * total;
  let chosen = top[0].c;
  for (const x of top) {
    r -= x.s;
    if (r <= 0) {
      chosen = x.c;
      break;
    }
  }
  if (chosen.unit) {
    const first = free.filter((c) => c.unit === chosen.unit).sort((a, b) => a.sort - b.sort)[0];
    if (first) chosen = first;
  }
  return chosen;
}

/**
 * Aralash («zaif joylar») sessiya uchun mavzular: bahosi bor eng zaif mavzular birinchi, keyin hali bahosizlar.
 * Vazn = zaiflik (1 − m), kamida 0.15. `available` — savoli yetarli mavzular.
 */
export function focusTopics(mastery: Record<string, { m: number; n: number }>, available: readonly string[], max = 3): { topicId: string; weight: number }[] {
  const rows = available.map((id) => {
    const t = mastery[id];
    const known = !!t && t.n > 0;
    return { topicId: id, weight: Math.max(0.15, 1 - (t?.m ?? 0.5)), known };
  });
  rows.sort((a, b) => b.weight - a.weight || (a.topicId < b.topicId ? -1 : 1));
  // ma'lum zaif mavzular → hali bahosizlar → kuchli mavzular (boshqa hech narsa qolmasa)
  const weak = rows.filter((r) => r.known && r.weight >= 0.25);
  const unknown = rows.filter((r) => !r.known);
  const strong = rows.filter((r) => r.known && r.weight < 0.25);
  return [...weak, ...unknown, ...strong].slice(0, max).map(({ topicId, weight }) => ({ topicId, weight }));
}

/** Sessiyadagi javob (saqlanadigan shakl). */
export interface DrillItem {
  q: string;
  topicId: string | null;
  d: number;
  kind: 'new' | 'review' | 'retry';
  unit?: string | null;
  given?: unknown;
  correct?: boolean;
  ms?: number;
  at?: string;
}

/**
 * O'zlashtirish uchun dalil. Moslashuvchan sessiyada aniqlik hammada ~70% atrofida tebranadi (qiyinlik shunga
 * sozlanadi), shuning uchun xom foiz darajani ko'rsatmaydi — javob qiyinlikka qarab baholanadi:
 * to'g'ri javob oson / o'rta / qiyin savolda 0.6 / 0.8 / 1.0, xato javob 0 / 0.2 / 0.35 «kredit» beradi.
 * Natija `computeMastery` kutadigan shaklda (`correct` kasr bo'lishi mumkin).
 */
export function drillTopicEvidence(items: readonly DrillItem[]): { topicId: string; correct: number; total: number }[] {
  const RIGHT = [0.6, 0.8, 1];
  const WRONG = [0, 0.2, 0.35];
  const agg = new Map<string, { correct: number; total: number }>();
  for (const it of items) {
    if (it.kind === 'retry' || it.correct === undefined || !it.topicId) continue;
    const d = clamp(Math.round(it.d), 1, 3) - 1;
    const cur = agg.get(it.topicId) ?? { correct: 0, total: 0 };
    agg.set(it.topicId, { correct: cur.correct + (it.correct ? RIGHT[d] : WRONG[d]), total: cur.total + 1 });
  }
  return [...agg.entries()].map(([topicId, v]) => ({ topicId, correct: Math.round(v.correct * 100) / 100, total: v.total }));
}

/** Mavzular bo'yicha natija (qayta urinishlar kirmaydi — o'zlashtirish ikki marta sanalmasin). */
export function drillTopicTotals(items: readonly DrillItem[]): { topicId: string; correct: number; total: number }[] {
  const agg = new Map<string, { correct: number; total: number }>();
  for (const it of items) {
    if (it.kind === 'retry' || it.correct === undefined || !it.topicId) continue;
    const cur = agg.get(it.topicId) ?? { correct: 0, total: 0 };
    agg.set(it.topicId, { correct: cur.correct + (it.correct ? 1 : 0), total: cur.total + 1 });
  }
  return [...agg.entries()].map(([topicId, v]) => ({ topicId, ...v }));
}
