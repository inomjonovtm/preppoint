import { InlineKeyboard, type Context } from 'grammy';
import type { User } from '@prisma/client';
import { log } from '../lib/log';
import { track } from '../services/events';
import { attachReferrer, referralInfo } from '../services/referral';
import { escapeHtml } from './rich';
import { HTML } from './send';
import { addAppButton, addHomeButton, t } from './ui';

/** Taklif: `/start ref_<kod>` (faqat yangi foydalanuvchi) va /taklif — havola, ulashish tugmasi, hisoblagichlar. */

export const REF_PAYLOAD = /^ref_([A-Za-z0-9_-]{1,40})$/;

/** Yangi foydalanuvchini taklif qiluvchiga bog'laydi. Xato start oqimini to'xtatmaydi. */
export async function attachFromStart(userId: string, code: string): Promise<void> {
  try {
    // hodisa (referral_attached) services/referral.ts o'zi yozadi
    await attachReferrer(userId, code);
  } catch (err) {
    log.warn({ err, code }, 'referral attach failed');
  }
}

export async function showReferral(ctx: Context, user: User): Promise<void> {
  const info = await referralInfo(user.id);
  if (!info.enabled) {
    await ctx.reply(t('referral_off'), { ...HTML, reply_markup: addHomeButton(addAppButton(new InlineKeyboard(), t('btn_open'), '/').row()) });
    return;
  }
  const share = `https://t.me/share/url?url=${encodeURIComponent(info.link)}&text=${encodeURIComponent(t('referral_share_text', { days: info.rewardDays }))}`;
  const kb = new InlineKeyboard().url(t('btn_share'), share).row();
  addAppButton(kb, t('btn_open'), '/').row();
  addHomeButton(kb);
  const text = t('referral_info', { days: info.rewardDays, link: escapeHtml(info.link), invited: info.invited, rewarded: info.rewarded });
  await ctx.reply(text, { ...HTML, reply_markup: kb });
  track(user.id, 'referral_viewed', { from: 'bot' });
}
