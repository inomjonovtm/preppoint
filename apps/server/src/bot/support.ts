import { InlineKeyboard, type Bot, type Context } from 'grammy';
import type { User } from '@prisma/client';
import type { SupportThread, SupportTopic } from '@marra/shared';
import { prisma } from '../db';
import { redis } from '../redis';
import { log } from '../lib/log';
import { botToken, settings } from '../services/settings';
import { hasAnyPro } from '../services/subscription';
import { IMAGE_MAX, storeMedia } from '../services/media';
import { supportClose, supportReply, supportThreads, supportWrite } from '../services/support';
import { encodeCb, type Cb } from '../services/botQuiz';
import { escapeHtml } from './rich';
import { truncateHtml } from './html';
import { HTML, MAX_CAPTION, MAX_TEXT, quiet, respond, type Api, type Toast } from './send';
import { addHomeButton, clip, shortDate, t } from './ui';
import type { BotTextKey } from './texts';

/**
 * «📞 Bog'lanish» — foydalanuvchi PrepPoint jamoasiga bot orqali yozadi (services/support.ts murojaatlari).
 *
 * Oqim: menyu tugmasi yoki /boglanish → mavzu (inline) → «Xabaringizni yozing» → matn yoki izohli rasm →
 * supportWrite → tasdiq (#qisqa id, javob muddati). /paysupport — to'g'ridan-to'g'ri «To'lov» mavzusi.
 *
 * Suhbat rejimi (Redis `botsupport:mode:<tg>`, 30 daqiqa, har xabarda yangilanadi): rejim yoqilganda keyingi matn
 * yoki rasm murojaatga ketadi. Ustuvorlik (bot.ts, message:text):
 *   1) buyruqlar va pastki menyu tugmalari — har doim o'zi ishlaydi va rejimni o'chiradi;
 *   2) faol bot testi joriy savolga MATNLI (short) javob kutayotgan bo'lsa (yoki takrorlash short savoli) — matn
 *      o'sha javob bo'ladi (rejim o'chmaydi);
 *   3) aks holda, rejim yoqilgan bo'lsa — matn murojaatga;
 *   4) qolgan hollarda — test / takrorlash / «menyudan tanlang».
 * Boshqa (bog'lanishga tegishli bo'lmagan) inline tugma bosilsa ham rejim o'chadi — foydalanuvchi boshqa bo'limga o'tgan.
 *
 * Jamoa tomoni: `bot.supportChatId` (guruh) sozlangan bo'lsa, har yangi xabar sarlavha bilan (ism, @username, Pro yoki
 * tekin, mavzu, #id) o'sha guruhga yuboriladi; Redis'da `botsupport:fwd:<chat>:<xabar>` → murojaat id (90 kun).
 * Guruhda shu xabarga «Reply» qilingan matn — guruh a'zosidan bo'lsa — supportReply(ticketId, matn, null) bilan
 * foydalanuvchiga yetkaziladi. A'zo bo'lmaganlar va boshqa chatlar e'tiborsiz qoldiriladi.
 */

/** Mavzu tugmalari tartibi (barqaror). `st:<k>` — shu ro'yxatdagi o'rin. */
export const TOPICS: readonly SupportTopic[] = ['payment', 'bug', 'content', 'suggestion', 'general'];
const TOPIC_TEXT: Record<SupportTopic, BotTextKey> = {
  payment: 'support_topic_payment',
  bug: 'support_topic_bug',
  content: 'support_topic_content',
  suggestion: 'support_topic_suggestion',
  general: 'support_topic_general',
};
const STATUS_TEXT: Record<string, BotTextKey> = { open: 'support_status_open', answered: 'support_status_answered', closed: 'support_status_closed' };

export const topicLabel = (topic: string): string => t(TOPIC_TEXT[topic as SupportTopic] ?? 'support_topic_general');
/** Foydalanuvchiga ko'rsatiladigan qisqa raqam: murojaat id sining oxirgi 6 belgisi. */
export const shortTicket = (id: string): string => id.slice(-6).toUpperCase();

// ── Suhbat rejimi ──

export const MODE_TTL_SEC = 30 * 60;
const FWD_TTL_SEC = 90 * 86400;
/** Bir foydalanuvchidan soatiga ko'pi bilan shuncha xabar (jamoa guruhi spam bo'lmasin). */
const RATE_PER_HOUR = 30;

interface Mode {
  v: 1;
  topic: SupportTopic;
  /** «Javob yozish» bosilgan murojaat (faqat ko'rsatish uchun; supportWrite ochiq murojaatga o'zi qo'shadi). */
  ticket?: string;
  /** Shu rejimda yuborilgan xabarlar soni. */
  n: number;
}

const modeKey = (tg: number | bigint | string) => `botsupport:mode:${tg}`;
const fwdKey = (chat: number | string, msg: number) => `botsupport:fwd:${chat}:${msg}`;

async function loadMode(tg: number | bigint | string): Promise<Mode | null> {
  try {
    const raw = await redis().get(modeKey(tg));
    const m = raw ? (JSON.parse(raw) as Mode) : null;
    return m?.v === 1 && TOPICS.includes(m.topic) ? m : null;
  } catch {
    return null;
  }
}

async function saveMode(tg: number | bigint | string, m: Mode): Promise<void> {
  await redis().set(modeKey(tg), JSON.stringify(m), 'EX', MODE_TTL_SEC);
}

export async function clearSupportMode(tg: number | bigint | string): Promise<void> {
  await redis().del(modeKey(tg)).catch(() => undefined);
}

export async function supportModeActive(tg: number | bigint | string): Promise<boolean> {
  return (await loadMode(tg)) !== null;
}

/** `bot.supportChatId` (bo'sh — o'chiq). */
export function supportChatId(): string {
  try {
    return settings.str('bot.supportChatId').trim();
  } catch {
    return '';
  }
}

const sameChat = (chat: { id: number; username?: string }, configured: string) =>
  configured === String(chat.id) || (!!chat.username && configured.replace(/^@/, '').toLowerCase() === chat.username.toLowerCase());

// ── Ekranlar ──

function homeKeyboard(): InlineKeyboard {
  const kb = new InlineKeyboard();
  TOPICS.forEach((topic, k) => {
    kb.text(topicLabel(topic), encodeCb({ op: 'st', k }));
    if (k % 2 === 1 || k === TOPICS.length - 1) kb.row();
  });
  kb.text(t('btn_support_mine'), encodeCb({ op: 'sl' })).row();
  return addHomeButton(kb);
}

/** «📞 Bog'lanish» bosh ekrani: mavzular, «Mening murojaatlarim», «Menyu». Yozish rejimi o'chiriladi. */
export async function showSupportHome(ctx: Context, user: User): Promise<void> {
  await clearSupportMode(user.telegramId);
  await respond(ctx, t('support_home'), homeKeyboard());
}

/**
 * Mavzu tanlandi — yozish rejimi yoqiladi va «Xabaringizni yozing». `intro` — tayyor matn (masalan, /paysupport).
 * Test savoli matnli javob kutayotgan bo'lsa — ogohlantirish (ustuvorlik: o'sha javob).
 */
export async function startSupportTopic(ctx: Context, user: User, topic: SupportTopic, opts: { intro?: string; ticket?: string; awaitsAnswer?: boolean } = {}): Promise<void> {
  await saveMode(user.telegramId, { v: 1, topic, ticket: opts.ticket, n: 0 });
  let text = opts.intro ?? (opts.ticket ? t('support_reply_ask', { id: shortTicket(opts.ticket) }) : t('support_ask', { topic: topicLabel(topic) }));
  if (opts.awaitsAnswer) text += `\n\n<i>${t('support_quiz_note')}</i>`;
  const kb = new InlineKeyboard().text(t('btn_cancel'), encodeCb({ op: 'sx' }));
  await respond(ctx, text, addHomeButton(kb));
}

/** «Mening murojaatlarim»: so'nggi 5 ta, har biri — holat, oxirgi xabaringiz va jamoaning oxirgi javobi. */
export async function showThreads(ctx: Context, user: User): Promise<void> {
  const threads = (await supportThreads(user.id)).slice(0, 5);
  const kb = new InlineKeyboard().text(t('btn_support_new'), encodeCb({ op: 'sh' })).row();
  addHomeButton(kb);
  if (!threads.length) return respond(ctx, t('support_threads_empty'), kb);
  const short = (s: string) => escapeHtml(clip(s.replace(/\s+/g, ' ').trim() || '📷', 160));
  const blocks = threads.map((th: SupportThread) => {
    const lines = [t('support_thread_item', { id: shortTicket(th.id), topic: topicLabel(th.topic), status: t(STATUS_TEXT[th.status] ?? 'support_status_open'), date: shortDate(new Date(th.lastMessageAt)) })];
    const mine = [...th.messages].reverse().find((m) => m.author === 'user');
    const team = [...th.messages].reverse().find((m) => m.author === 'admin');
    if (mine) lines.push(t('support_thread_you', { text: short(mine.text) }));
    if (team) lines.push(t('support_thread_team', { text: short(team.text) }));
    return lines.join('\n');
  });
  await respond(ctx, truncateHtml(`${t('support_threads_head')}\n\n${blocks.join('\n\n')}`, MAX_TEXT), kb);
}

/** Admin javobi foydalanuvchiga: «📞 PrepPoint jamoasi javobi», «Javob yozish» va «Murojaatni yopish». */
export function formatSupportReply(ticketId: string, text: string): { text: string; keyboard: InlineKeyboard } {
  const keyboard = new InlineKeyboard().text(t('btn_support_reply'), encodeCb({ op: 'sr', id: ticketId })).text(t('btn_support_close'), encodeCb({ op: 'sc', id: ticketId }));
  return { text: truncateHtml(t('support_reply', { id: shortTicket(ticketId), text: escapeHtml(text) }), MAX_TEXT), keyboard };
}

/**
 * Admin javobini botda yetkazish (services/support.ts → supportReply ishlatishi mumkin).
 * Bot yoki foydalanuvchi yo'q — false; Telegram xatosi tashqariga chiqadi (chaqiruvchi 403 ni botBlocked qiladi).
 */
export async function deliverSupportReply(api: Api, userId: string, ticketId: string, text: string): Promise<boolean> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { telegramId: true } });
  if (!user) return false;
  const msg = formatSupportReply(ticketId, text);
  await api.sendMessage(user.telegramId.toString(), msg.text, { ...HTML, reply_markup: msg.keyboard });
  return true;
}

// ── Foydalanuvchi xabari ──

type From = { id: number; first_name?: string; last_name?: string; username?: string };
export interface SupportInput {
  text: string;
  /** Rasm: Telegram o'lchamlari (eng kattasi oxirida). */
  photo?: { file_id: string; file_size?: number }[];
}

/** Rasmni media xizmatiga saqlaydi (700 KB gacha o'lcham); bo'lmasa — null (xabar baribir yuboriladi). */
async function storePhoto(api: Api, user: User, photo: NonNullable<SupportInput['photo']>): Promise<string | null> {
  const size = [...photo].reverse().find((p) => (p.file_size ?? Infinity) <= IMAGE_MAX);
  const token = botToken();
  if (!size || !token) return null;
  try {
    const file = await api.getFile(size.file_id);
    if (!file || typeof file !== 'object' || !file.file_path) return null;
    const res = await fetch(`https://api.telegram.org/file/bot${token}/${file.file_path}`, { signal: AbortSignal.timeout(15_000) });
    if (!res.ok) return null;
    const bytes = Buffer.from(await res.arrayBuffer());
    return (await storeMedia('image/jpeg', bytes, user.id)).id;
  } catch {
    // manzilda token bor — xato tafsiloti jurnalga yozilmaydi
    log.warn({ user: user.id }, 'support photo store failed');
    return null;
  }
}

/** Rejim yoqilgan bo'lsa — xabar murojaatga yoziladi va tasdiq yuboriladi (true). Rejim yo'q — false. */
export async function handleSupportMessage(ctx: Context, user: User, input: SupportInput): Promise<boolean> {
  const mode = await loadMode(user.telegramId);
  if (!mode) return false;
  const text = input.text.trim();
  if (!text && !input.photo?.length) {
    await ctx.reply(t('support_empty'));
    return true;
  }
  try {
    const rate = await redis().incr(`botsupport:rate:${user.telegramId}`);
    if (rate === 1) await redis().expire(`botsupport:rate:${user.telegramId}`, 3600);
    if (rate > RATE_PER_HOUR) {
      await ctx.reply(t('support_failed'));
      return true;
    }
  } catch {
    /* Redis yo'q — cheklovsiz */
  }
  const mediaId = input.photo?.length ? await storePhoto(ctx.api, user, input.photo) : null;
  let res: { ticketId: string; isNew: boolean };
  try {
    res = await supportWrite(user.id, text || (mediaId ? '' : '📷'), { topic: mode.topic, mediaId });
  } catch (err) {
    log.warn({ err, user: user.id }, 'support write failed');
    await ctx.reply(t('support_failed'));
    return true;
  }
  await saveMode(user.telegramId, { ...mode, n: mode.n + 1 });
  if (ctx.from) await forwardToTeam(ctx.api, user, ctx.from, res, text, input.photo?.at(-1)?.file_id);
  const short = shortTicket(res.ticketId);
  const kb = new InlineKeyboard().text(t('btn_support_done'), encodeCb({ op: 'sx' }));
  addHomeButton(kb);
  await ctx.reply(mode.n === 0 ? t('support_sent', { id: short }) : t('support_added', { id: short }), { ...HTML, reply_markup: kb });
  return true;
}

/**
 * Guruh sozlanmagan: Telegram'i bog'langan egasi va qo'llab-quvvatlash adminlariga shaxsiy xabar (faqat bildirish —
 * javob admin paneldagi «Murojaatlar»da yoziladi). Admin Telegram'ini admin → «Hisob» sahifasida bog'laydi.
 */
async function notifyAdmins(api: Api, head: string, body: string, hasPhoto: boolean, ticketId: string): Promise<void> {
  const admins = await prisma.adminUser.findMany({ where: { isActive: true, telegramId: { not: null }, role: { in: ['owner', 'support'] } }, select: { telegramId: true } });
  const photo = hasPhoto ? `\n\n<i>${t('support_admin_dm_photo')}</i>` : '';
  const msg = truncateHtml(`${head}${body}${photo}\n\n<i>${t('support_admin_dm_hint', { id: shortTicket(ticketId) })}</i>`, MAX_TEXT);
  for (const a of admins) {
    await api.sendMessage(Number(a.telegramId), msg, HTML).catch((err) => log.warn({ err: (err as Error).message, ticket: ticketId }, 'support DM to admin failed'));
  }
}

/** Jamoa guruhiga sarlavhali nusxa; guruh sozlanmagan bo'lsa — adminlarga shaxsiy xabar. Xato foydalanuvchi oqimini to'xtatmaydi. */
async function forwardToTeam(api: Api, user: User, from: From, res: { ticketId: string; isNew: boolean }, text: string, photoId?: string): Promise<void> {
  const chat = supportChatId();
  try {
    const ticket = await prisma.supportTicket.findUnique({ where: { id: res.ticketId }, select: { topic: true } });
    const name = escapeHtml([from.first_name, from.last_name].filter(Boolean).join(' ') || user.firstName || '—');
    const who = `${name}${from.username ? ` (@${escapeHtml(from.username)})` : ''} · id <code>${from.id}</code>`;
    const head = t(res.isNew ? 'support_admin_new' : 'support_admin_more', { id: shortTicket(res.ticketId), user: who, tier: (await hasAnyPro(user)) ? '💎 Pro' : '🆓 Tekin', topic: topicLabel(ticket?.topic ?? 'general') });
    const body = text ? `\n\n${escapeHtml(text)}` : '';
    if (!chat) return await notifyAdmins(api, head, body, !!photoId, res.ticketId);
    const hint = `<i>${t('support_admin_hint')}</i>`;
    const sent = photoId
      ? await api.sendPhoto(chat, photoId, { caption: truncateHtml(`${head}${body}\n\n${hint}`, MAX_CAPTION), parse_mode: 'HTML' })
      : await api.sendMessage(chat, truncateHtml(`${head}${body}\n\n${hint}`, MAX_TEXT), HTML);
    const mid = typeof sent === 'object' && sent ? sent.message_id : undefined;
    if (mid) await redis().set(fwdKey(sent.chat?.id ?? chat, mid), res.ticketId, 'EX', FWD_TTL_SEC);
  } catch (err) {
    // murojaat bazada saqlangan — admin panelda ko'rinadi
    log.warn({ err: (err as Error).message, ticket: res.ticketId }, 'support forward to team chat failed');
  }
}

// ── Tugmalar ──

export async function onSupportCallback(ctx: Context, user: User, cb: Extract<Cb, { op: 'sh' | 'st' | 'sl' | 'sx' | 'sr' | 'sc' }>, toast: Toast, awaitsAnswer: () => Promise<boolean>): Promise<void> {
  switch (cb.op) {
    case 'sh':
      await toast();
      return showSupportHome(ctx, user);
    case 'st': {
      const topic = TOPICS[cb.k];
      if (!topic) return toast(t('quiz_stale'));
      await toast();
      return startSupportTopic(ctx, user, topic, { awaitsAnswer: await awaitsAnswer() });
    }
    case 'sl':
      await toast();
      return showThreads(ctx, user);
    case 'sx': {
      const mode = await loadMode(user.telegramId);
      await clearSupportMode(user.telegramId);
      await toast();
      return respond(ctx, t(mode?.n ? 'support_done' : 'support_cancelled'), addHomeButton(new InlineKeyboard().text(t('btn_menu_support'), encodeCb({ op: 'sh' }))));
    }
    case 'sr': {
      const ticket = await prisma.supportTicket.findFirst({ where: { id: cb.id, userId: user.id }, select: { id: true, topic: true } });
      if (!ticket) return toast(t('quiz_stale'));
      await toast();
      const topic = TOPICS.includes(ticket.topic as SupportTopic) ? (ticket.topic as SupportTopic) : 'general';
      // javob xabari o'zgarmaydi (tarix qolsin) — so'rov alohida xabarda
      await saveMode(user.telegramId, { v: 1, topic, ticket: ticket.id, n: 0 });
      const kb = addHomeButton(new InlineKeyboard().text(t('btn_cancel'), encodeCb({ op: 'sx' })));
      let text = t('support_reply_ask', { id: shortTicket(ticket.id) });
      if (await awaitsAnswer()) text += `\n\n<i>${t('support_quiz_note')}</i>`;
      await ctx.reply(text, { ...HTML, reply_markup: kb });
      return;
    }
    case 'sc': {
      try {
        await supportClose(user.id, cb.id);
      } catch {
        return toast(t('support_close_failed'), true);
      }
      await clearSupportMode(user.telegramId);
      await toast();
      const m = ctx.callbackQuery?.message;
      if (m) await quiet(ctx.api.editMessageReplyMarkup(m.chat.id, m.message_id, { reply_markup: undefined })).catch(() => undefined);
      await ctx.reply(t('support_closed', { id: shortTicket(cb.id) }), { ...HTML, reply_markup: addHomeButton(new InlineKeyboard()) });
      return;
    }
  }
}

// ── Jamoa guruhi: javob «Reply» orqali ──

const MEMBER = new Set(['creator', 'administrator', 'member']);

/** Yozgan odam murojaatlar guruhining a'zosimi (anonim admin — guruhning o'zi nomidan; 10 daqiqa kesh). */
async function isTeamMember(ctx: Context): Promise<boolean> {
  const m = ctx.message;
  if (!m || !ctx.chat) return false;
  if (m.sender_chat) return m.sender_chat.id === ctx.chat.id;
  const from = m.from;
  if (!from || from.is_bot) return false;
  const key = `botsupport:mem:${ctx.chat.id}:${from.id}`;
  const cached = await redis().get(key).catch(() => null);
  if (cached) return cached === '1';
  let ok = false;
  try {
    const cm = await ctx.api.getChatMember(ctx.chat.id, from.id);
    ok = !!cm && typeof cm === 'object' && (MEMBER.has(cm.status) || (cm.status === 'restricted' && cm.is_member === true));
  } catch {
    ok = false;
  }
  await redis().set(key, ok ? '1' : '0', 'EX', 600).catch(() => undefined);
  return ok;
}

export function setupSupportGroup(b: Bot): void {
  b.chatType(['group', 'supergroup']).on('message', async (ctx, next) => {
    const configured = supportChatId();
    if (!configured || !sameChat(ctx.chat, configured)) return next();
    const reply = ctx.message.reply_to_message;
    if (!reply || reply.from?.id !== ctx.me.id) return;
    const ticketId = await redis().get(fwdKey(ctx.chat.id, reply.message_id)).catch(() => null);
    if (!ticketId) return;
    if (!(await isTeamMember(ctx))) return;
    const answer = { reply_parameters: { message_id: ctx.message.message_id, allow_sending_without_reply: true } };
    const text = (ctx.message.text ?? ctx.message.caption ?? '').trim();
    if (!text) return void (await ctx.reply(t('support_admin_text_only'), answer));
    try {
      await supportReply(ticketId, text, null);
    } catch (err) {
      log.warn({ err: (err as Error).message, ticket: ticketId }, 'support reply from team chat failed');
      return void (await ctx.reply(t('support_admin_failed'), answer));
    }
    await ctx.reply(t('support_admin_sent', { id: shortTicket(ticketId) }), { ...HTML, ...answer });
  });
}
