import { Prisma } from '@prisma/client';
import { EXAMS, addDaysStr, tashkentClock, tashkentToday } from '@marra/shared';
import { prisma } from '../db';
import { redis } from '../redis';
import { log } from '../lib/log';
import { settings, botUsername } from './settings';
import { LETTERS } from './botQuiz';
import { getBot, botStatus } from '../bot/bot';
import { sendDailyPost, type DailyQuestion } from '../bot/daily';

/**
 * Kanalga «Kunlik savol» (worker har daqiqada `dailyTick` ni chaqiradi).
 *  - `bot.dailyChannel` bo'sh — o'chiq; `bot.dailyTime` (HH:MM, Toshkent) dan keyin kuniga bir marta.
 *  - Savol: nashr qilingan, Pro bo'lmagan testdagi bitta javobli savol (2–5 variant, rasm/matn/audio bog'lanmagan),
 *    so'nggi bir yilda kanalga chiqmagan; tasodifiy.
 *  - `DailyPost.date` noyob — bir nechta worker bo'lsa ham kuniga bitta post (yozuv avval «band qilinadi»).
 *  - Kanal yo'q / botda ruxsat yo'q — log va 30 daqiqa kutish; ishchi qulamaydi.
 */

export type DailyResult = 'off' | 'not_yet' | 'exists' | 'backoff' | 'empty' | 'posted' | 'failed';

const RECENT_DAYS = 365;
const BACKOFF_SEC = 30 * 60;
const WINDOW = 25;
const failKey = (date: string) => `daily:fail:${date}`;

const isValidTime = (s: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s);

function toDaily(q: { id: string; prompt: string; options: unknown; correct: unknown; explanation: string; section: { test: { subject: { examCode: string; title: string } } } }): DailyQuestion | null {
  const options = Array.isArray(q.options) ? q.options.map((o) => String(o ?? '')) : [];
  const correct = typeof q.correct === 'string' ? q.correct.toLowerCase() : '';
  if (options.length < 2 || options.length > 5 || options.some((o) => !o.trim())) return null;
  const k = LETTERS.indexOf(correct);
  if (k < 0 || k >= options.length) return null;
  if (q.prompt.length > 900 || /\]\(media:/.test(q.prompt) || options.some((o) => /\]\(media:/.test(o))) return null;
  const s = q.section.test.subject;
  const exam = EXAMS.find((e) => e.code === s.examCode)?.title ?? s.examCode;
  return { id: q.id, prompt: q.prompt, options, correct, explanation: q.explanation, label: s.examCode === 'milliy' ? `${exam} · ${s.title}` : exam };
}

/** Bugungi savolni tanlaydi (yaqinda ishlatilmagan). Mos savol bo'lmasa — null. */
export async function pickDailyQuestion(today: string): Promise<DailyQuestion | null> {
  const recent = await prisma.dailyPost.findMany({ where: { date: { gte: addDaysStr(today, -RECENT_DAYS) } }, select: { questionId: true } });
  const where: Prisma.QuestionWhereInput = {
    type: 'single',
    mediaId: null,
    id: { notIn: recent.map((r) => r.questionId) },
    section: { passageId: null, audioMediaId: null, test: { status: 'published', pro: false } },
  };
  const total = await prisma.question.count({ where });
  if (!total) return null;
  const select = { id: true, prompt: true, options: true, correct: true, explanation: true, section: { select: { test: { select: { subject: { select: { examCode: true, title: true } } } } } } } as const;
  const start = Math.floor(Math.random() * total);
  // tasodifiy joydan bir oyna; yaroqsizlari (variantlar soni, rasm) o'tkaziladi, oxiriga yetsa boshidan
  const windows = [start, 0];
  for (const skip of windows) {
    const rows = await prisma.question.findMany({ where, orderBy: { id: 'asc' }, skip, take: WINDOW, select });
    for (const r of rows) {
      const d = toDaily(r);
      if (d) return d;
    }
  }
  return null;
}

/** Bugungi postni yuboradi (bo'lmasa). */
export async function postDailyQuestion(now: Date, channel: string): Promise<DailyResult> {
  const today = tashkentToday(now);
  if (await prisma.dailyPost.findUnique({ where: { date: today }, select: { id: true } })) return 'exists';
  if (await redis().exists(failKey(today))) return 'backoff';
  const q = await pickDailyQuestion(today);
  if (!q) {
    log.warn({ date: today }, 'daily question: mos savol topilmadi');
    await redis().set(failKey(today), 'empty', 'EX', BACKOFF_SEC);
    return 'empty';
  }
  let postId: string;
  try {
    postId = (await prisma.dailyPost.create({ data: { date: today, questionId: q.id, chatId: channel }, select: { id: true } })).id;
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') return 'exists'; // boshqa worker band qildi
    throw err;
  }
  try {
    const api = getBot()?.api;
    if (!api) throw new Error('bot sozlanmagan');
    const username = botUsername() || (await botStatus()).username;
    if (!username) throw new Error('bot username noma\'lum');
    const messageId = await sendDailyPost(api, channel, postId, q, username);
    await prisma.dailyPost.update({ where: { id: postId }, data: { messageId } });
    log.info({ channel, post: postId }, 'daily question posted');
    return 'posted';
  } catch (err) {
    // kanal topilmadi, bot admin emas, yozish huquqi yo'q va h.k. — post bekor, birozdan keyin qayta urinish
    log.warn({ err: (err as Error).message, channel }, 'daily question post failed');
    await prisma.dailyPost.delete({ where: { id: postId } }).catch(() => undefined);
    await redis().set(failKey(today), '1', 'EX', BACKOFF_SEC).catch(() => undefined);
    return 'failed';
  }
}

/** Worker ishi (har daqiqada). */
export async function dailyTick(now = new Date()): Promise<DailyResult> {
  const channel = settings.str('bot.dailyChannel').trim();
  if (!channel) return 'off';
  const time = settings.str('bot.dailyTime').trim();
  if (tashkentClock(now) < (isValidTime(time) ? time : '09:00')) return 'not_yet';
  return postDailyQuestion(now, channel);
}
