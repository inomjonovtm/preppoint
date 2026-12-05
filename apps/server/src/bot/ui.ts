import { InlineKeyboard, Keyboard } from 'grammy';
import { prisma } from '../db';
import { botText, fillText } from '../services/botContent';
import { safeGrantWelcomePro } from '../services/welcome';
import { track } from '../services/events';
import { appLink, siteUrl } from './common';
import type { BotTextKey } from './texts';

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

/** Doimiy pastki menyu. */
export function menuKeyboard(): Keyboard {
  return new Keyboard().text(t('btn_menu_test')).text(t('btn_menu_plan')).row().text(t('btn_menu_results')).text(t('btn_menu_help')).resized().persistent();
}

export type MenuItem = 'test' | 'plan' | 'results' | 'help';
export function menuItemOf(text: string): MenuItem | null {
  const s = text.trim();
  if (s === t('btn_menu_test')) return 'test';
  if (s === t('btn_menu_plan')) return 'plan';
  if (s === t('btn_menu_results')) return 'results';
  if (s === t('btn_menu_help')) return 'help';
  return null;
}

type From = { id: number; first_name?: string; last_name?: string; username?: string };

/** Bot orqali ro'yxatdan o'tgan yoki qaytgan foydalanuvchi. Yangi bo'lsa — sovg'a Pro (Mini App bilan bir xil qoida). */
export async function upsertFromChat(from: From) {
  const telegramId = BigInt(from.id);
  const existing = await prisma.user.findUnique({ where: { telegramId } });
  if (existing) {
    return prisma.user.update({ where: { id: existing.id }, data: { botStarted: true, botBlocked: false, firstName: from.first_name ?? existing.firstName, lastSeenAt: new Date() } });
  }
  try {
    const user = await prisma.user.create({ data: { telegramId, firstName: from.first_name ?? null, lastName: from.last_name ?? null, username: from.username ?? null, botStarted: true, language: 'uz', settings: {} } });
    track(user.id, 'signup', { from: 'bot' });
    await safeGrantWelcomePro(user);
    return user;
  } catch {
    return prisma.user.findUniqueOrThrow({ where: { telegramId } });
  }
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
