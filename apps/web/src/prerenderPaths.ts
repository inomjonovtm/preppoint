/**
 * Build vaqtida HTML'ga chiziladigan ochiq sahifalar. public/pp-boot.js da ham shu ro'yxat bor (CSP inline skriptga
 * ruxsat bermaydi, u alohida fayl) — o'zgartirsangiz, ikkalasini birga o'zgartiring (test/prerender.test.ts tekshiradi).
 *
 * BASE_PATHS — landing va imtihon sahifalari. GUIDE_PREFIXES — qo'llanmalar va kalkulyatorlar: ularning aniq ro'yxati
 * build'da kontent reyestridan olinadi (seoRoutes.ts); bu yerda faqat prefiks — asosiy bundle maqolalarni yuklamasin.
 */
export const BASE_PATHS = ['/', '/ru', '/sat', '/ielts', '/cefr'] as const;
export const GUIDE_PREFIXES = ['/qollanma', '/kalkulyator', '/ru/guide', '/ru/kalkulyator'] as const;

const norm = (pathname: string) => pathname.replace(/\/+$/, '') || '/';

/** Qo'llanma yoki kalkulyator manzilimi (kirgan foydalanuvchiga ham ochiq sahifa bo'lib ko'rinadi). */
export function isGuidePath(pathname: string): boolean {
  const p = norm(pathname);
  return GUIDE_PREFIXES.some((x) => p === x || p.startsWith(`${x}/`));
}

/** Joriy manzil (oxirgi «/» siz), agar u tayyor HTML'li bo'lishi mumkin bo'lgan sahifa bo'lsa. */
export function prerenderPathOf(pathname: string): string | null {
  const p = norm(pathname);
  if ((BASE_PATHS as readonly string[]).includes(p) || isGuidePath(p)) return p;
  return null;
}
