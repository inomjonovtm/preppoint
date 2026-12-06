import { InlineKeyboard } from 'grammy';
import { isoWeekday, tashkentClock, tashkentToday } from '@marra/shared';
import { prisma } from '../db';
import { keys, redis } from '../redis';
import { log } from '../lib/log';
import { settings } from './settings';
import { readSettings } from './users';
import { track } from './events';
import { activeExamPasses, examProOf } from './subscription';
import { encodeCb } from './botQuiz';
import { getBot } from '../bot/bot';
import { isGone } from '../bot/common';
import { escapeHtml } from '../bot/rich';
import { reviewDue } from '../bot/reviewState';
import { addAppButton, addHomeButton, t } from '../bot/ui';

/**
 * Haftalik hisobot: yakshanba, 18:00 dan (Toshkent), `bot.weeklyReport` yoqilgan bo'lsa.
 * Kimga: so'nggi 14 kunda faol (ilova/botga kirgan yoki test yakunlagan), /start bosgan, botni bloklamagan,
 * eslatmalarni o'chirmagan. Har foydalanuvchiga haftada bir marta (Redis kaliti, bir nechta worker bo'lsa ham).
 * Yuborish sekinlashtirilgan (~20 xabar/soniya) — Telegram umumiy limitidan past; 429 — transformer kutadi.
 * Tekin foydalanuvchida daraja testi (diagnostic) natijasi Pro'da yopiq: u «yechilgan testlar» soniga kiradi, lekin
 * o'rtacha natija, uning o'zgarishi va eng zaif mavzu undan hisoblanmaydi.
 */

const DAY = 86400_000;
const PAGE = 200;
const GAP_MS = 50;
/** Hisobot vaqti boshlanishi (Toshkent). */
export const WEEKLY_AT = '18:00';

export interface WeeklyStats {
  activeDays: number;
  tests: number;
  /** O'rtacha to'g'ri javoblar ulushi (%), bu va o'tgan hafta; test bo'lmasa — null. */
  avg: number | null;
  prevAvg: number | null;
  weakest: { title: string; correct: number; total: number } | null;
  due: number;
}

type Stored = { correctCount?: number; questionCount?: number; topics?: { title: string; correct: number; total: number }[] };

const mean = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null);

export async function weeklyStats(userId: string, now = new Date()): Promise<WeeklyStats> {
  const weekStart = new Date(now.getTime() - 7 * DAY);
  const [attempts, reviews, due, user] = await Promise.all([
    prisma.attempt.findMany({ where: { userId, status: 'submitted', submittedAt: { gte: new Date(now.getTime() - 14 * DAY), lte: now } }, select: { submittedAt: true, result: true, kind: true, test: { select: { subject: { select: { examCode: true } } } } } }),
    prisma.reviewCard.findMany({ where: { userId, lastAt: { gte: weekStart, lte: now } }, select: { lastAt: true } }),
    reviewDue(userId),
    prisma.user.findUnique({ where: { id: userId }, select: { premiumUntil: true, proUntil: true } }),
  ]);
  const passes = await activeExamPasses(userId, now);
  // daraja testi natijasi — faqat o'sha imtihon uchun Pro bo'lsa
  const proFor = (a: (typeof attempts)[number]) => !!user && examProOf(user, passes, a.test.subject.examCode, now);
  const acc = (r: Stored | null) => (r && r.questionCount ? (100 * (r.correctCount ?? 0)) / r.questionCount : null);
  const thisWeek = attempts.filter((a) => a.submittedAt! >= weekStart);
  // tekin: daraja testi natijasi yopiq — aniqlik va mavzular faqat qolgan testlardan
  const scored = (xs: typeof attempts) => xs.filter((a) => a.kind !== 'diagnostic' || proFor(a));
  const prevWeek = scored(attempts.filter((a) => a.submittedAt! < weekStart));
  const days = new Set([...thisWeek.map((a) => tashkentToday(a.submittedAt!)), ...reviews.map((r) => tashkentToday(r.lastAt!))]);
  const topics = new Map<string, { correct: number; total: number }>();
  for (const a of scored(thisWeek)) {
    for (const tp of (a.result as Stored | null)?.topics ?? []) {
      const cur = topics.get(tp.title) ?? { correct: 0, total: 0 };
      topics.set(tp.title, { correct: cur.correct + tp.correct, total: cur.total + tp.total });
    }
  }
  const weakest =
    [...topics.entries()]
      .filter(([, v]) => v.total >= 2 && v.correct < v.total)
      .map(([title, v]) => ({ title, ...v }))
      .sort((a, b) => a.correct / a.total - b.correct / b.total || b.total - a.total)[0] ?? null;
  return {
    activeDays: days.size,
    tests: thisWeek.length,
    avg: mean(scored(thisWeek).map((a) => acc(a.result as Stored)).filter((x): x is number => x !== null)),
    prevAvg: mean(prevWeek.map((a) => acc(a.result as Stored)).filter((x): x is number => x !== null)),
    weakest,
    due,
  };
}

export function weeklyText(s: WeeklyStats): string {
  const lines = [t('weekly_head'), '', t('weekly_days', { days: s.activeDays }), t('weekly_tests', { tests: s.tests })];
  if (s.avg !== null) {
    const avg = Math.round(s.avg);
    const delta = s.prevAvg !== null ? Math.round(s.avg - s.prevAvg) : null;
    lines.push(t('weekly_avg', { avg }) + (delta !== null ? ` ${t('weekly_avg_delta', { delta: delta > 0 ? `+${delta}` : String(delta) })}` : ''));
  }
  if (s.weakest) lines.push(t('weekly_weak', { topic: escapeHtml(s.weakest.title), correct: s.weakest.correct, total: s.weakest.total }));
  if (s.due > 0) lines.push(t('weekly_due', { due: s.due }));
  lines.push('', t(s.tests ? 'weekly_tail' : 'weekly_tail_idle'));
  return lines.join('\n');
}

export function weeklyKeyboard(due: number): InlineKeyboard {
  const kb = addAppButton(new InlineKeyboard(), t('btn_open'), '/stats', 'stats');
  kb.text(due > 0 ? t('btn_review_due', { n: due }) : t('btn_menu_review'), encodeCb({ op: 'rv' })).row();
  return addHomeButton(kb);
}

export type WeeklySender = (chatId: string, text: string, kb: InlineKeyboard) => Promise<void>;

const defaultSender: WeeklySender = async (chatId, text, kb) => {
  const api = getBot()?.api;
  if (!api) throw new Error('bot sozlanmagan');
  await api.sendMessage(chatId, text, { parse_mode: 'HTML', link_preview_options: { is_disabled: true }, reply_markup: kb });
};

/** Barcha faol foydalanuvchilarga (hali olmaganlarga) hisobot. Yuborilganlar soni. */
export async function sendWeeklyReports(now = new Date(), opts: { send?: WeeklySender; gapMs?: number } = {}): Promise<number> {
  return (await runWeekly(now, opts)).sent;
}

async function runWeekly(now: Date, opts: { send?: WeeklySender; gapMs?: number }): Promise<{ sent: number; retry: number }> {
  const send = opts.send ?? defaultSender;
  const gap = opts.gapMs ?? GAP_MS;
  const week = tashkentToday(now);
  const since = new Date(now.getTime() - 14 * DAY);
  let cursor = '';
  let sent = 0;
  let retry = 0;
  for (;;) {
    const users = await prisma.user.findMany({
      where: {
        id: { gt: cursor },
        botStarted: true,
        botBlocked: false,
        isBanned: false,
        OR: [{ lastSeenAt: { gte: since } }, { attempts: { some: { submittedAt: { gte: since } } } }],
      },
      orderBy: { id: 'asc' },
      take: PAGE,
      select: { id: true, telegramId: true, settings: true },
    });
    if (!users.length) break;
    cursor = users[users.length - 1].id;
    for (const u of users) {
      if (!readSettings(u.settings).notifications.reminders) continue;
      const key = keys.remind('weekly', `${u.id}:${week}`);
      if ((await redis().set(key, '1', 'EX', 8 * 86400, 'NX')) !== 'OK') continue;
      try {
        const stats = await weeklyStats(u.id, now);
        await send(String(u.telegramId), weeklyText(stats), weeklyKeyboard(stats.due));
        track(u.id, 'weekly_report_sent', { tests: stats.tests });
        sent++;
      } catch (err) {
        if (isGone(err)) {
          await prisma.user.update({ where: { id: u.id }, data: { botBlocked: true } }).catch(() => undefined);
        } else {
          // keyingi tick qayta urinadi
          retry++;
          await redis().del(key).catch(() => undefined);
          log.warn({ err, user: u.id }, 'weekly report failed');
        }
      }
      if (gap) await new Promise((r) => setTimeout(r, gap));
    }
    if (users.length < PAGE) break;
  }
  return { sent, retry };
}

/** Worker ishi (har 5 daqiqada): yakshanba 18:00 dan kun oxirigacha; to'liq o'tilgach o'sha kuni boshqa tekshirilmaydi. */
export async function weeklyTick(now = new Date()): Promise<number> {
  if (!settings.bool('bot.weeklyReport')) return 0;
  const today = tashkentToday(now);
  if (isoWeekday(today) !== 7 || tashkentClock(now) < WEEKLY_AT) return 0;
  const doneKey = keys.remind('weekly-done', today);
  if (await redis().exists(doneKey)) return 0;
  const { sent, retry } = await runWeekly(now, {});
  // hammasi yetib borgan bo'lsa — bugun boshqa ro'yxat aylanilmaydi; xato bo'lganlar keyingi tickda
  if (!retry) await redis().set(doneKey, '1', 'EX', 26 * 3600);
  return sent;
}
