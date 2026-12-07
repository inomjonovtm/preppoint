/**
 * Mavzular bo'yicha o'zlashtirish (0..1) — kechki AI reja uchun. Har urinish natijasidagi mavzular (`result.topics`)
 * og'irlikli o'rtacha: og'irlik = savollar soni × yangilik (yarim yemirilish 10 kun) × (daraja testi / mock — 1.5).
 * Boshlang'ich qiymat (prior) — onboarding bahosidan, 2 ta «virtual savol» og'irligida. Writing / Speaking kabi
 * avtomatik baholanmaydigan mavzular — AI bahosi bo'lsa shundan (og'irlik 4), aks holda `n = 0` («baho yo'q»).
 */
import { diffDays } from './time';

export interface MasteryEvidence {
  date: string;
  kind: 'diagnostic' | 'mock' | 'practice' | 'review';
  topics: { topicId: string; correct: number; total: number }[];
}
export interface MasteryPrior {
  topicId: string;
  value: number;
}
/** AI bahosi 0..1 ga keltirilgan (IELTS band / 9, CEFR ball / 75). */
export interface AiBand {
  topicId: string;
  date: string;
  value: number;
}
export interface TopicMastery {
  m: number;
  /** Og'irlikli dalil hajmi; 0 — faqat prior (baho yo'q). */
  n: number;
}

export const MASTERY_HALF_LIFE_DAYS = 10;
export const PRIOR_WEIGHT = 2;
export const OFFICIAL_WEIGHT = 1.5;
const BAND_WEIGHT = 4;
const DEFAULT_PRIOR = 0.5;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const decay = (today: string, date: string) => 0.5 ** (Math.max(0, diffDays(date, today)) / MASTERY_HALF_LIFE_DAYS);

/** Onboarding: o'z bahosi 1..5 → 0.3..0.8; «qiyin» ro'yxatidagi ko'nikma −0.15; pastki chegara 0.1. */
export function priorFromProfile(topicIds: string[], skillOf: (topicId: string) => string | null, selfRating?: Record<string, number>, weak?: string[]): MasteryPrior[] {
  const weakSet = new Set(weak ?? []);
  return topicIds.map((topicId) => {
    const skill = skillOf(topicId);
    const r = skill ? selfRating?.[skill] : undefined;
    let value = typeof r === 'number' && r >= 1 && r <= 5 ? 0.3 + (r - 1) * 0.125 : DEFAULT_PRIOR;
    if (skill && weakSet.has(skill)) value -= 0.15;
    return { topicId, value: Math.max(0.1, value) };
  });
}

export function computeMastery(today: string, evidence: MasteryEvidence[], priors: MasteryPrior[], bands: AiBand[] = []): Record<string, TopicMastery> {
  const acc = new Map<string, { sum: number; w: number }>();
  const add = (topicId: string, w: number, value: number) => {
    if (!(w > 0) || !Number.isFinite(value)) return;
    const cur = acc.get(topicId) ?? { sum: 0, w: 0 };
    cur.sum += w * clamp01(value);
    cur.w += w;
    acc.set(topicId, cur);
  };
  for (const e of evidence) {
    const k = (e.kind === 'diagnostic' || e.kind === 'mock' ? OFFICIAL_WEIGHT : 1) * decay(today, e.date);
    for (const t of e.topics) if (t.total > 0) add(t.topicId, t.total * k, t.correct / t.total);
  }
  for (const b of bands) add(b.topicId, BAND_WEIGHT * decay(today, b.date), b.value);

  const prior = new Map(priors.map((p) => [p.topicId, clamp01(p.value)]));
  const out: Record<string, TopicMastery> = {};
  for (const id of new Set([...prior.keys(), ...acc.keys()])) {
    const p = prior.get(id) ?? DEFAULT_PRIOR;
    const a = acc.get(id);
    out[id] = a ? { m: (PRIOR_WEIGHT * p + a.sum) / (PRIOR_WEIGHT + a.w), n: a.w } : { m: p, n: 0 };
  }
  return out;
}
