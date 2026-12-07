/**
 * Ochiq sahifalar sarlavhasi va tavsifi — yagona manba. Sahifalar (Landing, ExamPage) ishlatadi; build vaqtida
 * vite.config.ts har yo'l uchun dist/<yo'l>/index.html yozadi: ijtimoiy tarmoqlar va Telegram havola ko'rinishi
 * JS'siz HTML'ni o'qiydi.
 */
export interface RouteMeta {
  title: string;
  description: string;
  lang: 'uz' | 'ru';
  /** Bosh sahifaning til versiyalari (hreflang). */
  home?: boolean;
}

export const ORIGIN = 'https://preppoint.uz';

export const ROUTE_META: Record<string, RouteMeta> = {
  '/': {
    title: "PrepPoint — SAT, IELTS va CEFR'ga AI reja bilan tayyorlan",
    description: "PrepPoint — SAT, IELTS va CEFR Multilevel'ga AI reja bilan tayyorlan: bepul daraja testi, imtihon sanasigacha har kecha yangilanadigan reja, kunlik topshiriqlar, mock testlar va Ustoz Nur.",
    lang: 'uz',
    home: true,
  },
  '/ru': {
    title: 'PrepPoint — подготовка к SAT, IELTS и CEFR по AI-плану',
    description: 'Подготовка к SAT, IELTS и CEFR Multilevel по AI-плану: бесплатный тест уровня, план до даты экзамена, который обновляется каждую ночь, ежедневные задания, пробные тесты и Устоз Нур.',
    lang: 'ru',
    home: true,
  },
  '/sat': {
    title: "SAT'ga tayyorgarlik — AI reja va mock testlar | PrepPoint",
    description: "Digital SAT'ga AI reja bilan tayyorlan: bepul daraja testi, 400–1600 shkalada bashorat, Reading & Writing va Math bo'yicha kunlik topshiriq, rasmiy formatdagi mock testlar.",
    lang: 'uz',
  },
  '/ielts': {
    title: "IELTS'ga tayyorgarlik — AI reja, Speaking va Writing AI | PrepPoint",
    description: "IELTS Academic va General Training'ga AI reja bilan: bepul daraja testi, band bashorati, 4 ko'nikma bo'yicha kunlik topshiriq, AI Speaking imtihonchi va Writing tekshiruvi.",
    lang: 'uz',
  },
  '/cefr': {
    title: "CEFR Multilevel'ga tayyorgarlik — milliy sertifikat, AI reja | PrepPoint",
    description: "Ingliz tili CEFR Multilevel (milliy sertifikat)ga AI reja bilan: bepul daraja testi, B1 / B2 / C1 bashorati, 4 bo'lim bo'yicha kunlik topshiriq va AI Speaking imtihonchi.",
    lang: 'uz',
  },
  '/legal/offer': { title: 'Ommaviy oferta — PrepPoint', description: "PrepPoint xizmatidan foydalanish, Pro obuna, to'lov va pulni qaytarish shartlari.", lang: 'uz' },
  '/legal/privacy': { title: 'Maxfiylik siyosati — PrepPoint', description: "PrepPoint qanday ma'lumot oladi, nima uchun ishlatadi va qanday saqlaydi.", lang: 'uz' },
};
