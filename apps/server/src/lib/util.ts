
/** Asia/Tashkent (UTC+5, yozgi vaqt yo'q) bo'yicha sana YYYY-MM-DD. */
export function tashkentDate(d: Date = new Date()): string {
  const t = new Date(d.getTime() + 5 * 3600_000);
  return t.toISOString().slice(0, 10);
}

export function tashkentHour(d: Date = new Date()): number {
  return new Date(d.getTime() + 5 * 3600_000).getUTCHours();
}

export function addDaysToDateStr(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** ISO hafta, masalan 2026-W47 (Toshkent vaqti bo'yicha). */
export function isoWeek(d: Date = new Date()): string {
  const t = new Date(d.getTime() + 5 * 3600_000);
  const date = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()));
  const day = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((date.getTime() - yearStart.getTime()) / 86400_000 + 1) / 7);
  return `${date.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}


export const DAY_MS = 86400_000;

export function addDays(d: Date, days: number): Date {
  return new Date(d.getTime() + days * DAY_MS);
}

/** mulberry32 — saqlanadigan holatli deterministik RNG (o'yin holati bilan birga saqlanadi). */


/** Nik: 3–20 belgi, harf/raqam/probel/_-. Lotin va kirill harflari. */
export function sanitizeNickname(raw: string): string | null {
  const s = raw.normalize('NFC').replace(/\s+/g, ' ').trim();
  if (s.length < 3 || s.length > 20) return null;
  if (!/^[\p{L}\p{N} _.\-']+$/u.test(s)) return null;
  return s;
}

/** Telegram HTML rejimi uchun: bitta `<` yoki `&` butun xabarni yuborilmaydigan qiladi. */
export function escapeHtml(s: string): string {
  return s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!);
}


export function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n));
}

export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
