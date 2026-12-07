/**
 * Build vaqtida HTML'ga chiziladigan ochiq sahifalar. public/pp-boot.js da ham shu ro'yxat bor (CSP inline skriptga
 * ruxsat bermaydi, u alohida fayl) — o'zgartirsangiz, ikkalasini birga o'zgartiring.
 */
export const PRERENDER_PATHS = ['/', '/ru', '/sat', '/ielts', '/cefr'] as const;
export type PrerenderPath = (typeof PRERENDER_PATHS)[number];

/** Joriy manzil (oxirgi «/» siz) tayyor HTML'li sahifami. */
export function prerenderPathOf(pathname: string): PrerenderPath | null {
  const p = pathname.replace(/\/+$/, '') || '/';
  return (PRERENDER_PATHS as readonly string[]).includes(p) ? (p as PrerenderPath) : null;
}
