/**
 * Reja sur'ati (kechki AI reja va nazorat uchun): bajarilish foizi, ketma-ket o'tkazilgan o'qish kunlari, holat
 * (oldinda / rejada / orqada) va yuklama ko'paytiruvchisi. Hammasi sof funksiyalar.
 */
import { addDaysStr, isoWeekday } from './time';

export interface PaceItem {
  date: string;
  status: 'todo' | 'done' | 'missed';
  source?: string;
}

export type PaceStatus = 'ahead' | 'on_track' | 'behind';

export const PERDAY_CAP = 4;
export const MINUTES_CAP = 120;
export const BOOST_CAP = 1.5;
/** `from` berilmagan holatda orqaga qarash chegarasi (kun). */
const LOOKBACK_DAYS = 120;

/** Bajarilgan / (bajarilgan + o'tkazilgan) × 100, `from` (bo'lsa) dan kechagacha; element yo'q — 100. */
export function planDonePct(items: PaceItem[], from: string | null, today: string): number {
  let done = 0;
  let missed = 0;
  for (const i of items) {
    if (i.date >= today || (from && i.date < from)) continue;
    if (i.status === 'done') done++;
    else if (i.status === 'missed') missed++;
  }
  return done + missed === 0 ? 100 : Math.round((done / (done + missed)) * 100);
}

/**
 * Kechadan orqaga ketma-ket o'tkazilgan o'qish kunlari. Kunda biror vazifa bajarilsa — zanjir to'xtaydi (bugun bajarilgan
 * bo'lsa — 0). Vazifasi yo'q (hammasi surilgan) o'qish kuni — o'tkazilgan. Dam olish kunlari sanalmaydi.
 * `from` (Pro boshlangan kun) dan oldingi kunlar sanalmaydi; `from` yo'q — 0.
 */
export function missedStreak(items: PaceItem[], studyDays: number[], today: string, from: string | null): number {
  if (!from) return 0;
  const doneDays = new Set(items.filter((i) => i.status === 'done').map((i) => i.date));
  if (doneDays.has(today)) return 0;
  const study = new Set(studyDays);
  let n = 0;
  for (let d = addDaysStr(today, -1), k = 0; d >= from && k < LOOKBACK_DAYS; d = addDaysStr(d, -1), k++) {
    if (!study.has(isoWeekday(d))) continue;
    if (doneDays.has(d)) break;
    n++;
  }
  return n;
}

/** `scaleSpan` — imtihon shkalasi kengligi (SAT 1200, IELTS 9, CEFR 75). */
export function paceStatus(i: { donePct: number; streak: number; predicted: number | null; target: number; scaleSpan: number }): PaceStatus {
  const farBelow = i.predicted !== null && i.target - i.predicted > 0.1 * i.scaleSpan;
  if (i.donePct < 70 || i.streak >= 2 || farBelow) return 'behind';
  if (i.predicted !== null && i.predicted >= i.target) return 'ahead';
  return 'on_track';
}

/**
 * Yuklama: 3+ kun o'tkazilsa — `1 + o'tkazilgan daqiqa / qolgan daqiqa` (kamaymaydi, ≤ 1.5); har 7 kun rejada — 0.1 ga
 * kamayadi (≥ 1); aks holda o'zgarmaydi.
 */
export function nextLoadBoost(i: { current: number; streak: number; missedMinutes: number; remainingMinutes: number; onTrackDays: number }): number {
  if (i.streak >= 3) {
    const want = i.remainingMinutes > 0 ? 1 + i.missedMinutes / i.remainingMinutes : BOOST_CAP;
    return Math.min(BOOST_CAP, Math.max(i.current, Math.round(want * 100) / 100));
  }
  // har 7 kun ketma-ket rejada — bir marta (7, 14, 21…-kunlarda)
  if (i.onTrackDays > 0 && i.onTrackDays % 7 === 0) return Math.max(1, Math.round((i.current - 0.1) * 100) / 100);
  return i.current;
}
