/**
 * «Bog'lanish» — foydalanuvchi murojaatlari. Bot va ilova shu funksiyalardan foydalanadi.
 * Admin javobi foydalanuvchiga bot orqali yetkaziladi (supportReply).
 *
 * Holatlar: open (foydalanuvchi yozgan, javob kutilmoqda) → answered (admin javob bergan) → closed.
 * Foydalanuvchi ochiq yoki javob berilgan murojaatga yozsa — o'sha murojaatga qo'shiladi va holat yana `open`;
 * yopilgan bo'lsa — yangi murojaat ochiladi.
 */
import { InlineKeyboard } from 'grammy';
import { isLang, pickLang, type SupportStatus, type SupportThread, type SupportTopic } from '@marra/shared';
import { prisma } from '../db';
import { log } from '../lib/log';
import { escapeHtml } from '../lib/util';
import { notFound } from '../lib/errors';
import { appLink, isGone } from '../bot/common';

export type { SupportTopic } from '@marra/shared';

export const SUPPORT_TOPICS = ['general', 'payment', 'bug', 'content', 'suggestion'] as const satisfies readonly SupportTopic[];
/** Saqlanadigan matnning yuqori chegarasi (botdan uzun xabar kelishi mumkin; ilova 2000 bilan cheklaydi). */
export const SUPPORT_TEXT_MAX = 4000;
/** Ilovadagi murojaatlar ekrani: bot tugmasi shu parametr bilan ochadi. */
export const SUPPORT_START_PARAM = 'support';

const OPEN_STATES = ['open', 'answered'];

const clip = (s: string) => [...s.trim()].slice(0, SUPPORT_TEXT_MAX).join('');

/** Foydalanuvchining ochiq murojaatiga xabar qo'shadi yoki yangisini ochadi. */
export async function supportWrite(userId: string, text: string, opts: { topic?: SupportTopic; mediaId?: string | null } = {}): Promise<{ ticketId: string; isNew: boolean }> {
  const body = clip(text ?? '');
  if (!body && !opts.mediaId) throw new Error('supportWrite: empty message');
  const topic = opts.topic && SUPPORT_TOPICS.includes(opts.topic) ? opts.topic : 'general';
  return prisma.$transaction(async (tx) => {
    // foydalanuvchi qatori qulflanadi: bot va ilovadan bir vaqtda yozilsa ikkita murojaat ochilib qolmasin
    await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`;
    const now = new Date();
    const cur = await tx.supportTicket.findFirst({ where: { userId, status: { in: OPEN_STATES } }, orderBy: { lastMessageAt: 'desc' }, select: { id: true } });
    const ticket = cur
      ? await tx.supportTicket.update({ where: { id: cur.id }, data: { status: 'open', lastMessageAt: now }, select: { id: true } })
      : await tx.supportTicket.create({ data: { userId, topic, status: 'open', lastMessageAt: now }, select: { id: true } });
    await tx.supportMessage.create({ data: { ticketId: ticket.id, author: 'user', text: body, mediaId: opts.mediaId ?? null, createdAt: now } });
    return { ticketId: ticket.id, isNew: !cur };
  });
}

/** Foydalanuvchining so'nggi 10 murojaati (bot va ilovada ko'rsatish uchun), eng yangisi birinchi. */
export async function supportThreads(userId: string): Promise<SupportThread[]> {
  const rows = await prisma.supportTicket.findMany({
    where: { userId },
    orderBy: { lastMessageAt: 'desc' },
    take: 10,
    include: { messages: { orderBy: { createdAt: 'asc' }, take: 200, select: { author: true, text: true, createdAt: true } } },
  });
  return rows.map((t) => ({
    id: t.id,
    status: t.status as SupportStatus,
    topic: (SUPPORT_TOPICS.includes(t.topic as SupportTopic) ? t.topic : 'general') as SupportTopic,
    lastMessageAt: t.lastMessageAt.toISOString(),
    messages: t.messages.map((m) => ({ author: m.author === 'admin' ? ('admin' as const) : ('user' as const), text: m.text, at: m.createdAt.toISOString() })),
  }));
}

/** Murojaatni yopish (foydalanuvchi «hal bo'ldi» desa). Boshqaning murojaati — 404. */
export async function supportClose(userId: string, ticketId: string): Promise<void> {
  const r = await prisma.supportTicket.updateMany({ where: { id: ticketId, userId }, data: { status: 'closed' } });
  if (!r.count) throw notFound('Murojaat topilmadi');
}

/** Bot xabari: «Admin javobi» sarlavhasi, ekranlangan matn va ilovadagi murojaatlar ekraniga tugma. */
export function supportReplyMessage(lang: string | null | undefined, text: string): { text: string; keyboard: InlineKeyboard } {
  const l = isLang(lang) ? lang : 'uz';
  const head = pickLang(l, 'Admin javobi', 'Ответ администратора', 'Admin reply');
  const btn = pickLang(l, 'Murojaatni ochish', 'Открыть обращение', 'Open conversation');
  return { text: `<b>${head}</b>\n\n${escapeHtml(text)}`, keyboard: new InlineKeyboard().url(btn, appLink(SUPPORT_START_PARAM)) };
}

/**
 * Admin javobi: xabar saqlanadi, holat `answered`, foydalanuvchiga bot orqali yuboriladi.
 * Bot 403 qaytarsa (bloklagan, chat yo'q) — `botBlocked`. Boshqa yuborish xatolari jurnalga yoziladi —
 * javob baribir saqlangan, foydalanuvchi uni ilovada ko'radi.
 */
export async function supportReply(ticketId: string, text: string, adminId: string | null): Promise<void> {
  const body = clip(text ?? '');
  if (!body) throw new Error('supportReply: empty text');
  const ticket = await prisma.supportTicket.findUnique({ where: { id: ticketId }, select: { id: true, userId: true } });
  if (!ticket) throw notFound('Murojaat topilmadi');
  const now = new Date();
  await prisma.$transaction([
    prisma.supportMessage.create({ data: { ticketId, author: 'admin', adminId, text: body, createdAt: now } }),
    prisma.supportTicket.update({ where: { id: ticketId }, data: { status: 'answered', lastMessageAt: now } }),
  ]);

  const user = await prisma.user.findUnique({ where: { id: ticket.userId }, select: { id: true, telegramId: true, language: true } });
  // bot/bot.ts → bot/support.ts → shu fayl: aylanma importdan qochish uchun bot chaqiruv paytida yuklanadi
  // xabar ko'rinishi bitta — bot/support.ts formatSupportReply (admin panel va guruhdagi «Reply» javobi bir xil)
  const [{ getBot }, { formatSupportReply }] = await Promise.all([import('../bot/bot'), import('../bot/support')]);
  const bot = getBot();
  if (!user || !bot) {
    if (!bot) log.warn({ ticketId }, 'support reply saved, but bot is not configured');
    return;
  }
  const msg = formatSupportReply(ticketId, body);
  try {
    await bot.api.sendMessage(user.telegramId.toString(), msg.text, { parse_mode: 'HTML', reply_markup: msg.keyboard, link_preview_options: { is_disabled: true } });
  } catch (err) {
    if (isGone(err)) {
      await prisma.user.update({ where: { id: user.id }, data: { botBlocked: true } });
      return;
    }
    log.warn({ err, ticketId }, 'support reply delivery failed');
  }
}
