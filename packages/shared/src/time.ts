/**
 * Kun hisoblari — Asia/Tashkent (UTC+5, yozgi vaqt yo'q). Sanalar `YYYY-MM-DD` satr ko'rinishida yuradi:
 * bazada ham, klientda ham, reja tuzuvchida ham bir xil — vaqt mintaqasi chalkashligi bo'lmaydi.
 */

export const TASHKENT_OFFSET_MS = 5 * 3600_000;
export const DAY_MS = 24 * 3600_000;

const pad = (n: number) => String(n).padStart(2, '0');

/** UTC yarim tundagi Date → `YYYY-MM-DD`. */
function fmt(d: Date): string {
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

/** `YYYY-MM-DD` → shu kunning UTC yarim tuni (hisob uchun). */
function parse(day: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!m) throw new Error(`sana noto'g'ri: ${day}`);
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
}

export function isDayStr(v: unknown): v is string {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  return fmt(parse(v)) === v;
}

/** Toshkentdagi bugungi sana. */
export function tashkentToday(now: Date = new Date()): string {
  return fmt(new Date(now.getTime() + TASHKENT_OFFSET_MS));
}

/** Toshkent vaqti bo'yicha `HH:MM`. */
export function tashkentClock(now: Date = new Date()): string {
  const t = new Date(now.getTime() + TASHKENT_OFFSET_MS);
  return `${pad(t.getUTCHours())}:${pad(t.getUTCMinutes())}`;
}

/** Toshkent sanasining boshlanishi (UTC Date). */
export function tashkentDayStartOf(day: string): Date {
  return new Date(parse(day).getTime() - TASHKENT_OFFSET_MS);
}

export function addDaysStr(day: string, n: number): string {
  return fmt(new Date(parse(day).getTime() + n * DAY_MS));
}

/** b − a kunlarda. */
export function diffDays(a: string, b: string): number {
  return Math.round((parse(b).getTime() - parse(a).getTime()) / DAY_MS);
}

/** ISO hafta kuni: 1 = dushanba … 7 = yakshanba. */
export function isoWeekday(day: string): 1 | 2 | 3 | 4 | 5 | 6 | 7 {
  const w = parse(day).getUTCDay();
  return (w === 0 ? 7 : w) as 1 | 2 | 3 | 4 | 5 | 6 | 7;
}

/** Toshkent oyining kaliti `YYYY-MM`. */
export function tashkentMonth(now: Date = new Date()): string {
  return tashkentToday(now).slice(0, 7);
}
