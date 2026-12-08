/**
 * Qo'llanmalar reyestri. Yangi maqola: guides/<til>/<fayl>.ts da `export const guide: Guide`, keyin shu ro'yxatga
 * qo'shing. Faqat lazy bo'lak (screens/guides) va build (seoRoutes.ts) import qiladi — asosiy bundle emas.
 */
import type { Guide, GuideLang } from '../types';
import { guide as uzIelts } from './uz/ielts-tayyorgarlik';
import { guide as uzIeltsBand } from './uz/ielts-band';
import { guide as uzIeltsWriting } from './uz/ielts-writing-task-2';
import { guide as uzIeltsSpeaking } from './uz/ielts-speaking';
import { guide as uzIeltsRL } from './uz/ielts-reading-listening';
import { guide as uzSat } from './uz/sat-tayyorgarlik';
import { guide as uzSatBall } from './uz/sat-ball';
import { guide as uzSatMath } from './uz/sat-math';
import { guide as uzCefr } from './uz/cefr-multilevel';
import { guide as uzCefrBall } from './uz/cefr-ball';
import { guide as uzIeltsCefr } from './uz/ielts-yoki-cefr';
import { guide as uzLevels } from './uz/ingliz-tili-darajalari';
import { guide as ruIelts } from './ru/ielts-podgotovka';
import { guide as ruIeltsBall } from './ru/ielts-ball';
import { guide as ruSat } from './ru/sat-podgotovka';
import { guide as ruSatBall } from './ru/sat-ball';
import { guide as ruCefr } from './ru/cefr-multilevel';
import { guide as ruIeltsCefr } from './ru/ielts-ili-cefr';
import { guide as ruLevels } from './ru/urovni-angliyskogo';

/** Tartib — ro'yxat sahifasidagi tartib (imtihon guruhi ichida). */
export const GUIDES: Guide[] = [
  uzIelts, uzIeltsBand, uzIeltsWriting, uzIeltsSpeaking, uzIeltsRL,
  uzSat, uzSatBall, uzSatMath,
  uzCefr, uzCefrBall,
  uzIeltsCefr, uzLevels,
  ruIelts, ruIeltsBall, ruSat, ruSatBall, ruCefr, ruIeltsCefr, ruLevels,
];

export const hubPath = (lang: GuideLang) => (lang === 'ru' ? '/ru/guide' : '/qollanma');
export const guidePath = (g: Pick<Guide, 'lang' | 'slug'>) => `${hubPath(g.lang)}/${g.slug}`;
export const getGuide = (lang: GuideLang, slug: string) => GUIDES.find((g) => g.lang === lang && g.slug === slug);
export const guidesOf = (lang: GuideLang) => GUIDES.filter((g) => g.lang === lang);

/** Qo'llanmalar ro'yxati sahifasining sarlavhasi va tavsifi. */
export const HUB_META: Record<GuideLang, { title: string; description: string }> = {
  uz: {
    title: "SAT, IELTS va CEFR qo'llanmalari — format, ball, reja | PrepPoint",
    description: "SAT, IELTS va CEFR Multilevel bo'yicha bepul qo'llanmalar: imtihon formati, ball qanday hisoblanadi, tayyorgarlik rejasi va bepul ball kalkulyatorlari — o'zbek tilida.",
  },
  ru: {
    title: 'Гайды по SAT, IELTS и CEFR — формат, баллы, план | PrepPoint',
    description: 'Бесплатные гайды по SAT, IELTS и CEFR Multilevel: формат экзамена, как считаются баллы, план подготовки и бесплатные калькуляторы баллов — на русском языке.',
  },
};
