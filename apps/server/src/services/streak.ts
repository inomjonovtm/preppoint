import { addDaysStr, isoWeekday } from '@marra/shared';

/** ISO hafta kaliti — shu haftaning dushanbasi (`YYYY-MM-DD`). */
export const isoWeekKey = (day: string): string => addDaysStr(day, 1 - isoWeekday(day));

export interface StreakInfo {
  /** Ketma-ket faol kunlar (muzlatilgan kunlar sanalmaydi, lekin zanjirni uzmaydi). */
  streak: number;
  /** Joriy ISO haftada ishlatilmagan muzlatish: 0 yoki 1. */
  freezesLeft: number;
  /** Muzlatish bilan qoplangan kunlar (o'sish tartibida). */
  frozenDays: string[];
}

/**
 * Ketma-ketlik + avtomatik «muzlatish»: o'tkazib yuborilgan kun haftasida (ISO) muzlatish ishlatilmagan bo'lsa,
 * zanjir uzilmaydi. Bo'shliq (ketma-ket o'tkazilgan kunlar) faqat har bir kuni o'z haftasining muzlatishi bilan
 * qoplana olsa saqlanadi — aks holda zanjir uziladi va muzlatish sarflanmaydi.
 * Bugun hali faol bo'lmasa — kun tugamagan, zanjir kechagi kundan hisoblanadi.
 */
export function computeStreak(activeDays: Iterable<string>, today: string): StreakInfo {
  const active = new Set([...activeDays].filter((d) => d <= today));
  const days = [...active].sort();
  const usedWeeks = new Set<string>();
  const frozen: string[] = [];
  let streak = 0;

  /** [from, to] oralig'idagi o'tkazilgan kunlarni muzlatishga urinadi. */
  const cover = (from: string, to: string): boolean => {
    const gap: string[] = [];
    for (let d = from; d <= to; d = addDaysStr(d, 1)) gap.push(d);
    if (!gap.length) return true;
    const weeks = gap.map(isoWeekKey);
    if (streak === 0 || new Set(weeks).size !== weeks.length || weeks.some((w) => usedWeeks.has(w))) return false;
    weeks.forEach((w) => usedWeeks.add(w));
    frozen.push(...gap);
    return true;
  };

  let prev: string | null = null;
  for (const d of days) {
    if (prev && !cover(addDaysStr(prev, 1), addDaysStr(d, -1))) streak = 0;
    streak++;
    prev = d;
  }
  // oxirgi faollikdan keyingi kunlar: kechagacha (bugun hali tugamagan)
  if (prev && prev < today && !cover(addDaysStr(prev, 1), addDaysStr(today, -1))) streak = 0;

  return { streak, freezesLeft: usedWeeks.has(isoWeekKey(today)) ? 0 : 1, frozenDays: frozen };
}
