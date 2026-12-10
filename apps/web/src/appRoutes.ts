/**
 * Ilova (kirgan foydalanuvchi) manzillarining birinchi bo'laklari — AppAuthed.tsx dagi Route'lar. Kirmagan foydalanuvchi
 * shu manzilga kelsa — landing + «Kirish» oynasi (kirgach shu yerga qaytadi); boshqa noma'lum manzil — «Sahifa
 * topilmadi». infra/nginx.conf dagi `map $uri $pp_spa` ham shu ro'yxat bilan (test/prerender.test.ts tekshiradi):
 * qolgan manzillarga nginx 404 qaytaradi (qidiruv tizimlari uchun haqiqiy 404, «soft-404» emas).
 */
export const APP_SEGMENTS = [
  'plan', 'tests', 'result', 'stats', 'day', 'ustoz', 'progress', 'profile', 'pro', 'review', 'vocab', 'support',
  'devices', 'speaking', 'onboarding', 'add-exam', 'unlock', 'play', 'drill', 'legal',
] as const;

export const APP_ROUTE_RE = new RegExp(`^/(${APP_SEGMENTS.join('|')})(/|$)`);

export const isAppRoute = (pathname: string): boolean => APP_ROUTE_RE.test(pathname);
