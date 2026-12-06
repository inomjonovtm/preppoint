import { InlineKeyboard, type Bot, type Context } from 'grammy';
import type { User } from '@prisma/client';
import { prisma } from '../db';
import { log } from '../lib/log';
import { hit } from '../lib/rateLimit';
import { decideWebLogin, describeUa, openWebLogin, tashkentTime } from '../services/webLogin';
import { isStaleEdit } from './common';
import { t, userOf } from './ui';

/**
 * Brauzerda kirish — bot tomoni (services/webLogin.ts):
 *  `/start login_<token>` → qurilma va vaqt, «✅ Tasdiqlash» / «❌ Bekor qilish» (callback: `wl:y|n:<id>`, id — token xeshi).
 *  Tasdiqlashni faqat havolani ochgan Telegram foydalanuvchisi bosa oladi; qaror bir marta. Tasdiqlash `events`
 *  jadvaliga `web_login_confirmed` sifatida yoziladi. Token va id loglanmaydi.
 */

const CB = /^wl:([yn]):([A-Za-z0-9_-]{43})$/;

/** /start login_<token> (bot.ts chaqiradi; foydalanuvchi allaqachon yaratilgan va bloklanmagan). */
export async function showWebLogin(ctx: Context, user: User, token: string): Promise<void> {
  const tg = String(user.telegramId);
  if (!(await hit(`wlb:${tg}`, 'webLoginBot'))) return void (await ctx.reply(t('weblogin_expired')));
  const r = await openWebLogin(token, tg);
  if (r.kind === 'expired') return void (await ctx.reply(t('weblogin_expired')));
  if (r.kind === 'used') return void (await ctx.reply(t('weblogin_used')));
  const kb = new InlineKeyboard().text(t('btn_weblogin_confirm'), `wl:y:${r.id}`).row().text(t('btn_weblogin_cancel'), `wl:n:${r.id}`);
  await ctx.reply(t('weblogin_prompt', { device: describeUa(r.ua), time: tashkentTime(r.at) }), { parse_mode: 'HTML', reply_markup: kb });
}

async function finish(ctx: Context, text: string): Promise<void> {
  try {
    await ctx.editMessageText(text, { parse_mode: 'HTML' });
  } catch (err) {
    if (!isStaleEdit(err)) throw err;
    await ctx.reply(text, { parse_mode: 'HTML' });
  }
}

export function setupWebLogin(b: Bot): void {
  b.chatType('private').callbackQuery(CB, async (ctx) => {
    const [, op, id] = CB.exec(ctx.callbackQuery.data)!;
    const tg = String(ctx.from.id);
    if (!(await hit(`wlb:${tg}`, 'webLoginBot'))) return void (await ctx.answerCallbackQuery({ text: t('weblogin_expired'), show_alert: true }));
    const user = await userOf(ctx.from);
    if (user.isBanned) return void (await ctx.answerCallbackQuery({ text: t('banned'), show_alert: true }));
    const { status: r, ua } = await decideWebLogin(id, tg, op === 'y' ? { confirm: true, userId: user.id } : { confirm: false });
    if (r === 'forbidden') return void (await ctx.answerCallbackQuery({ text: t('weblogin_not_yours'), show_alert: true }));
    await ctx.answerCallbackQuery().catch(() => undefined);
    if (r === 'expired') return finish(ctx, t('weblogin_expired'));
    if (r === 'used') return finish(ctx, t('weblogin_used'));
    if (r === 'cancelled') return finish(ctx, t('weblogin_cancelled'));
    await prisma.event.create({ data: { userId: user.id, name: 'web_login_confirmed', props: { browser: describeUa(ua ?? '') } } }).catch((err) => log.warn({ err }, 'web login audit failed'));
    await finish(ctx, t('weblogin_done'));
  });
}
