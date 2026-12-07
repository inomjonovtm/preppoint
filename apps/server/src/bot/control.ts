/**
 * Nazorat xabari tugmalari: `ctl:s:<goalId>` — bugun 20 daqiqalik qisqa reja, `ctl:l:<goalId>` — bugungi vazifalar
 * ertaga. Faqat o'z faol maqsadi.
 */
import type { Bot, Context } from 'grammy';
import { prisma } from '../db';
import { postponeToday, shortenToday } from '../services/control';
import { t } from './ui';
import { isStaleEdit } from './common';

const CB = /^ctl:(s|l):([a-z0-9]{1,40})$/;

async function finish(ctx: Context, text: string): Promise<void> {
  try {
    await ctx.editMessageText(text, { parse_mode: 'HTML' });
  } catch (err) {
    if (!isStaleEdit(err)) throw err;
    await ctx.reply(text, { parse_mode: 'HTML' });
  }
}

export function setupControl(b: Bot): void {
  b.chatType('private').callbackQuery(CB, async (ctx) => {
    const [, op, goalId] = CB.exec(ctx.callbackQuery.data)!;
    const goal = await prisma.goal.findFirst({ where: { id: goalId, active: true, user: { telegramId: BigInt(ctx.from.id), isBanned: false } }, select: { id: true } });
    if (!goal) return void (await ctx.answerCallbackQuery({ text: t('ctl_gone'), show_alert: true }));
    await ctx.answerCallbackQuery().catch(() => undefined);
    if (op === 's') return finish(ctx, t('ctl_short_done', { minutes: await shortenToday(goal.id) }));
    await postponeToday(goal.id);
    return finish(ctx, t('ctl_later_done'));
  });
}
