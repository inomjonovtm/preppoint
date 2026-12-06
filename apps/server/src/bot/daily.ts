import { InlineKeyboard, type Context } from 'grammy';
import type { User } from '@prisma/client';
import { prisma } from '../db';
import { track } from '../services/events';
import { LETTERS, encodeCb } from '../services/botQuiz';
import { truncateHtml } from './html';
import { escapeHtml, needsRender, parseRich, richToHtml } from './rich';
import { HTML, MAX_CAPTION, MAX_TEXT, cardSpec, optionsOf, promptView, sendCard, sendPrompt, type Api } from './send';
import { addAppButton, addHomeButton, t } from './ui';

/**
 * Kanaldagi «Kunlik savol» — Telegram tomoni.
 * Post: savol (formula bo'lsa rasm-karta) va A/B/C/D tugmalari — botga chuqur havola `?start=dq_<post>_<harf>`
 * (kanal a'zosi bo'lmaganlar callback'ni toza olmaydi; havola har doim ishlaydi va foydalanuvchini botga olib keladi).
 * Botda `/start dq_…` — to'g'ri/noto'g'ri, to'g'ri javob, izoh va keyingi qadam.
 */

export interface DailyQuestion {
  id: string;
  prompt: string;
  options: string[];
  correct: string;
  explanation: string;
  /** «SAT», «Milliy sertifikat · Matematika». */
  label: string;
}

/** Kanalga post yuboradi; xabar id sini qaytaradi. Xato (kanal yo'q, ruxsat yo'q) — tashqariga chiqadi. */
export async function sendDailyPost(api: Api, chat: string, postId: string, q: DailyQuestion, botUsername: string): Promise<number> {
  const header = `<b>${t('daily_head')}</b> · ${escapeHtml(q.label)}`;
  const v = promptView(header, q.prompt, 'single', q.options);
  const kb = new InlineKeyboard();
  q.options.forEach((_o, k) => kb.url(LETTERS[k].toUpperCase(), `https://t.me/${botUsername}?start=dq_${postId}_${LETTERS[k]}`));
  const sent = await sendPrompt(api, chat, v, `\n\n<i>${t('daily_hint')}</i>`, kb, { images: false });
  return sent.msg;
}

/** `/start dq_<post>_<harf>`: natija, izoh (hammaga — bu ochiq post) va botda/ilovada davom etish. */
export async function handleDailyAnswer(ctx: Context, user: User, postId: string, letter: string): Promise<void> {
  const post = await prisma.dailyPost.findUnique({ where: { id: postId }, select: { questionId: true, date: true } });
  const q = post ? await prisma.question.findUnique({ where: { id: post.questionId }, select: { type: true, options: true, correct: true, explanation: true } }) : null;
  const kb = new InlineKeyboard().text(t('btn_daily_more'), encodeCb({ op: 'tm' })).row();
  addAppButton(kb, t('btn_open'), '/').row();
  addHomeButton(kb);
  const opts = q ? optionsOf(q) : [];
  if (!q || q.type !== 'single' || LETTERS.indexOf(letter) >= opts.length) {
    await ctx.reply(t('daily_not_found'), { ...HTML, reply_markup: kb });
    return;
  }
  const right = String(q.correct ?? '').toLowerCase();
  const ok = letter === right;
  track(user.id, 'daily_answer', { post: postId, correct: ok });
  const lines = [`<b>${t('daily_head')}</b>`, t(ok ? 'daily_right' : 'daily_wrong', { answer: `<b>${letter.toUpperCase()}</b>` })];
  if (!ok && right) lines.push(t('quiz_review_right', { answer: `<b>${escapeHtml(right.toUpperCase())}</b>` }));
  const head = lines.join('\n');
  const expl = q.explanation.trim();
  const tail = `\n\n<i>${t('daily_more')}</i>`;
  if (expl && needsRender(parseRich(expl))) {
    const sent = await sendCard(ctx.api, ctx.chat!.id, cardSpec([{ text: expl }]), { caption: truncateHtml(`${head}\n\n${t('quiz_review_expl')}${tail}`, MAX_CAPTION), parse_mode: 'HTML', reply_markup: kb });
    if (sent) return;
  }
  const body = `${head}${expl ? `\n\n${t('quiz_review_expl')}\n${richToHtml(expl)}` : ''}${tail}`;
  await ctx.reply(truncateHtml(body, MAX_TEXT), { ...HTML, reply_markup: kb });
}
