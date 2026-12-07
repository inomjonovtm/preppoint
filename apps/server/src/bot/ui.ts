import { InlineKeyboard, Keyboard } from 'grammy';
import { prisma } from '../db';
import { botText, fillText } from '../services/botContent';
import { safeGrantWelcomePro } from '../services/welcome';
import { track } from '../services/events';
import { hasAnyPro } from '../services/subscription';
import { encodeCb } from '../services/botQuiz';
import { appLink, siteUrl } from './common';
import { botTexts, type BotTextKey } from './texts';

/** Bot UI yordamchilari: matn, ilova tugmalari, asosiy menyu, foydalanuvchini topish. */

export const t = (key: BotTextKey, params?: Record<string, string | number>): string => fillText(botText('uz', key), params);

/**
 * Ilovani ochadigan inline tugma: HTTPS sayt bo'lsa — web_app (Mini App to'g'ridan-to'g'ri `path` da ochiladi),
 * aks holda — havola (`startParam` bilan).
 */
export function addAppButton(kb: InlineKeyboard, label: string, path = '/', startParam?: string): InlineKeyboard {
  const site = siteUrl();
  return site ? kb.webApp(label, site + path) : kb.url(label, appLink(startParam));
}

export function openAppKeyboard(path = '/', label: BotTextKey = 'btn_open', startParam?: string): InlineKeyboard {
  return addAppButton(new InlineKeyboard(), t(label), path, startParam);
}

/**
 * Doimiy pastki menyu (tartib barqaror). Pro (biror imtihon):
 *   📚 Test ishlash | 🔁 Takrorlash
 *   📅 Bugungi reja | 🤖 Ustoz Nur
 *   📊 Natijalar | 💎 Pro | 📞 Bog'lanish
 * Tekin (qattiq paywall: reja, takrorlash va natijalar Pro devoriga olib borardi):
 *   📚 Bepul daraja testi | 📱 Ilovani ochish
 *   💎 Pro | 📞 Bog'lanish | ❓ Yordam
 * «❓ Yordam» Pro menyusida yo'q — /yordam buyrug'i qoladi.
 * «Ilovani ochish» va «Ustoz Nur» — ODDIY matn tugmalari: pastki klaviaturadagi web_app tugma Mini App'ni initData'siz
 * ochadi (Telegram qoidasi) va ilova foydalanuvchini tanimaydi. Bot javobida inline web_app tugma yuboriladi.
 */
export function menuKeyboard(pro = false): Keyboard {
  if (!pro) {
    return new Keyboard().text(t('btn_menu_free_test')).text(t('btn_menu_app')).row().text(t('btn_menu_pro')).text(t('btn_menu_support')).text(t('btn_menu_help')).resized().persistent();
  }
  return new Keyboard()
    .text(t('btn_menu_test'))
    .text(t('btn_menu_review'))
    .row()
    .text(t('btn_menu_plan'))
    .text(t('btn_menu_ustoz'))
    .row()
    .text(t('btn_menu_results'))
    .text(t('btn_menu_pro'))
    .text(t('btn_menu_support'))
    .resized()
    .persistent();
}

/** Telefon raqamini so'rash: o'z kontaktini yuborish yoki «Keyinroq». */
export function phoneKeyboard(): Keyboard {
  return new Keyboard().requestContact(t('btn_send_phone')).row().text(t('btn_later')).resized().oneTime();
}

/** Foydalanuvchiga mos pastki menyu (Pro yoki tekin). */
export async function menuFor(user: Parameters<typeof hasAnyPro>[0]): Promise<Keyboard> {
  return menuKeyboard(await hasAnyPro(user).catch(() => false));
}

export type MenuItem = 'test' | 'review' | 'plan' | 'results' | 'help' | 'pro' | 'support' | 'app' | 'ustoz';

const MENU_KEYS: [MenuItem, BotTextKey][] = [
  ['test', 'btn_menu_test'],
  ['test', 'btn_menu_free_test'],
  ['review', 'btn_menu_review'],
  ['plan', 'btn_menu_plan'],
  ['results', 'btn_menu_results'],
  ['help', 'btn_menu_help'],
  ['pro', 'btn_menu_pro'],
  ['support', 'btn_menu_support'],
  ['app', 'btn_menu_app'],
  ['ustoz', 'btn_menu_ustoz'],
];

/**
 * Foydalanuvchilarning eski klaviaturalaridagi yozuvlar (emoji'siz, 2026-12 gacha). Pastki klaviatura faqat /start
 * yoki menyu qayta yuborilganda yangilanadi — eski tugmalar ham ishlashda davom etadi.
 */
const LEGACY_LABELS: Partial<Record<MenuItem, string[]>> = {
  test: ['Test ishlash'],
  review: ['Takrorlash'],
  plan: ['Bugungi reja'],
  results: ['Natijalar'],
  help: ['Yordam'],
};

/** Boshidagi emoji (va o'zgartiruvchi belgilar) olib tashlanadi: «📚 Test ishlash» → «Test ishlash». */
const LEAD_EMOJI = /^(?:\p{Extended_Pictographic}|\p{Regional_Indicator}|️|‍|⃣|[\u{1F3FB}-\u{1F3FF}])+\s*/u;
export const stripEmoji = (s: string): string => s.trim().replace(LEAD_EMOJI, '').trim();
/** Tugma yozuvini solishtirish uchun: emoji'siz, «Takrorlash (3)» → «Takrorlash», katta-kichik harf farqsiz. */
const norm = (s: string): string => stripEmoji(s).replace(/\s*\(\d+\)$/, '').toLowerCase();

/** Pastki menyu tugmasi: yangi (emoji'li), admin o'zgartirgan, standart yoki eski emoji'siz yozuv. */
export function menuItemOf(text: string): MenuItem | null {
  const s = norm(text);
  if (!s) return null;
  for (const [item, key] of MENU_KEYS) {
    if (s === norm(t(key)) || s === norm(botTexts.uz[key])) return item;
    if (LEGACY_LABELS[item]?.some((l) => norm(l) === s)) return item;
  }
  return null;
}

/** Matn shu tugma yozuviga mos keladimi (emoji'li yoki emoji'siz; admin matni yoki standart). */
export function isLabel(text: string, key: BotTextKey): boolean {
  const s = norm(text);
  return !!s && (s === norm(t(key)) || s === norm(botTexts.uz[key]));
}

/** «🏠 Menyu» inline tugmasi — asosiy menyuga qaytish (har ekranda). */
export function addHomeButton(kb: InlineKeyboard): InlineKeyboard {
  return kb.text(t('btn_home'), encodeCb({ op: 'mn' }));
}

/** Asosiy menyu xabari: pastki klaviatura qayta yuboriladi (yopilgan yoki eski bo'lsa ham tiklanadi). */
export async function sendMainMenu(ctx: { reply: (text: string, other?: object) => Promise<unknown> }, user: Parameters<typeof hasAnyPro>[0]): Promise<void> {
  await ctx.reply(t('menu_text'), { parse_mode: 'HTML', reply_markup: await menuFor(user) });
}

type From = { id: number; first_name?: string; last_name?: string; username?: string };

/** `lastSeenAt` har xabarda yozilmaydi — faol foydalanuvchi uchun shu oraliqda bir marta (bazaga yozish kamayadi). */
const SEEN_EVERY_MS = 5 * 60_000;

/**
 * Bot orqali ro'yxatdan o'tgan yoki qaytgan foydalanuvchi (`created` — shu chaqiruvda yaratildi).
 * Yangi bo'lsa — sovg'a Pro (Mini App bilan bir xil qoida).
 */
export async function upsertFromChatEx(from: From) {
  const telegramId = BigInt(from.id);
  const existing = await prisma.user.findUnique({ where: { telegramId } });
  if (existing) {
    const firstName = from.first_name ?? existing.firstName;
    const fresh = existing.botStarted && !existing.botBlocked && firstName === existing.firstName && !!existing.lastSeenAt && Date.now() - existing.lastSeenAt.getTime() < SEEN_EVERY_MS;
    if (fresh) return { user: existing, created: false };
    const user = await prisma.user.update({ where: { id: existing.id }, data: { botStarted: true, botBlocked: false, firstName, lastSeenAt: new Date() } });
    return { user, created: false };
  }
  try {
    const user = await prisma.user.create({ data: { telegramId, firstName: from.first_name ?? null, lastName: from.last_name ?? null, username: from.username ?? null, botStarted: true, language: 'uz', settings: {}, lastSeenAt: new Date() } });
    track(user.id, 'signup', { from: 'bot' });
    await safeGrantWelcomePro(user);
    return { user, created: true };
  } catch {
    return { user: await prisma.user.findUniqueOrThrow({ where: { telegramId } }), created: false };
  }
}

export async function upsertFromChat(from: From) {
  return (await upsertFromChatEx(from)).user;
}

/** Tugma bosilganda: yozuvsiz o'qish (har bosishda yozmaslik uchun); yangi bo'lsa — ro'yxatdan o'tkaziladi. */
export async function userOf(from: From) {
  return (await prisma.user.findUnique({ where: { telegramId: BigInt(from.id) } })) ?? upsertFromChat(from);
}

/** Toshkent vaqti bo'yicha «05.12.2026». */
export function shortDate(d: Date): string {
  const x = new Date(d.getTime() + 5 * 3600_000);
  return `${String(x.getUTCDate()).padStart(2, '0')}.${String(x.getUTCMonth() + 1).padStart(2, '0')}.${x.getUTCFullYear()}`;
}

/** Tugma yozuvi Telegram uchun qisqa bo'lsin. */
export const clip = (s: string, max = 48): string => (s.length > max ? `${s.slice(0, max - 1)}…` : s);
