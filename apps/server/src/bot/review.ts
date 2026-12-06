import { InlineKeyboard, type Context } from 'grammy';
import type { ReportReason, ReviewAnswerRes, ReviewItem } from '@marra/shared';
import type { User } from '@prisma/client';
import { answerReview, nextReview } from '../services/review';
import { reportQuestion } from '../services/reports';
import { LETTERS, TRI, answerLabel, encodeCb, isBotType, withLock, type Cb } from '../services/botQuiz';
import { truncateHtml } from './html';
import { escapeHtml, needsRender, parseRich, richToHtml } from './rich';
import {
  HTML,
  MAX_CAPTION,
  MAX_TEXT,
  cardSpec,
  isChoice,
  markPrompt,
  mediaIdOfUrl,
  optionsOf,
  promptView,
  sendAudioCached,
  sendCard,
  sendPrompt,
  stripKeyboard,
  quiet,
  type Api,
  type Toast,
} from './send';
import { clearReviewState, loadReviewState, saveReviewState, type ReviewState } from './reviewState';
import { activeQuiz, hintOf, resumePrompt, sendPassage } from './quiz';
import { addAppButton, addHomeButton, t } from './ui';

/**
 * «Takrorlash» — xatolar daftari botda (services/review.ts: nextReview / answerReview).
 * Test yechish bilan bir xil ko'rinish: har savol alohida xabar, javob tugmalarda (qisqa javob — matn bilan),
 * formula bo'lsa rasm-karta. Javobdan keyin darhol «To'g'ri / Noto'g'ri»; to'g'ri javob va izoh — faqat Pro
 * (answerReview o'zi beradi). Har javob ostida «Savolda xato bor» — shikoyat (services/reports.ts).
 */

type Chat = number;
const REASONS: ReportReason[] = ['wrong_answer', 'typo', 'unclear', 'other'];
const REASON_TEXT = { wrong_answer: 'report_reason_wrong_answer', typo: 'report_reason_typo', unclear: 'report_reason_unclear', other: 'report_reason_other' } as const;

const notFound = (err: unknown) => (err as { status?: number; statusCode?: number })?.status === 404 || (err as { statusCode?: number })?.statusCode === 404;

/** Botda ko'rsatib bo'ladigan karta (test yechishdagi savol turlari). */
const fitsBot = (it: ReviewItem) => isBotType(it.question.type) && (!isChoice(it.question.type) || (optionsOf(it.question).length > 0 && optionsOf(it.question).length <= LETTERS.length));

/** «12.12» (Toshkent sanasi YYYY-MM-DD dan). */
const dayMonth = (d: string) => (/^\d{4}-\d{2}-\d{2}$/.test(d) ? `${d.slice(8, 10)}.${d.slice(5, 7)}` : d);

function endKeyboard(): InlineKeyboard {
  return addHomeButton(addAppButton(new InlineKeyboard().text(t('btn_menu_test'), encodeCb({ op: 'tm' })), t('btn_open'), '/').row());
}

function answerKeyboard(st: ReviewState): InlineKeyboard {
  const kb = new InlineKeyboard();
  const id = st.card;
  if (st.type === 'single' || st.type === 'multi') {
    const perRow = st.nOpts === 4 ? 4 : 5;
    for (let k = 0; k < st.nOpts; k++) {
      const L = LETTERS[k];
      if (st.type === 'single') kb.text(L.toUpperCase(), encodeCb({ op: 'ra', id, k }));
      else kb.text(st.multi.includes(L) ? `✓ ${L.toUpperCase()}` : L.toUpperCase(), encodeCb({ op: 'rm', id, k }));
      if ((k + 1) % perRow === 0 && k < st.nOpts - 1) kb.row();
    }
    kb.row();
    if (st.type === 'multi') kb.text(st.multi.length ? `${t('btn_confirm')} (${st.multi.length})` : t('btn_confirm'), encodeCb({ op: 'rc', id })).row();
  } else if (st.type === 'tfng' || st.type === 'ynng') {
    TRI[st.type].forEach((x, k) => kb.text(x.label, encodeCb({ op: 'ra', id, k })));
    kb.row();
  }
  return kb.text(t('btn_finish'), encodeCb({ op: 'rx' }));
}

/** Navbatdagi savolni yuboradi; savol qolmagan bo'lsa — yakuniy xabar. */
async function sendNext(api: Api, chat: Chat, user: User, carry: { right: number; total: number }): Promise<void> {
  const res = await nextReview(user.id, { limit: 10 });
  const item = res.items.find(fitsBot);
  if (!item) {
    await clearReviewState(user.telegramId);
    if (res.due > 0 && res.items.length) {
      // qolganlari botda ko'rsatib bo'lmaydigan turlar (matching, writing…) — ilovada
      const kb = addHomeButton(addAppButton(new InlineKeyboard(), t('btn_open_in_app'), '/review').row().text(t('btn_menu_test'), encodeCb({ op: 'tm' })));
      await api.sendMessage(chat, t('review_app_only', { left: res.due }), { ...HTML, reply_markup: kb });
      return;
    }
    const text = carry.total ? t('review_done', { right: carry.right, total: carry.total }) : t('review_empty');
    await api.sendMessage(chat, text, { ...HTML, reply_markup: endKeyboard() });
    return;
  }
  const q = item.question;
  if (item.audioUrl) {
    const id = mediaIdOfUrl(item.audioUrl);
    if (id) await sendAudioCached(api, chat, id, item.subjectTitle);
  }
  if (item.passage) await sendPassage(api, chat, item.passage);
  const where = [item.subjectTitle, item.topicTitle].filter(Boolean).map((s) => escapeHtml(String(s))).join(' · ');
  const header = `${t('review_head', { left: res.due })}${where ? `\n${where}` : ''}`;
  const opts = optionsOf(q);
  const v = promptView(header, q.prompt, q.type, opts, mediaIdOfUrl(q.imageUrl));
  const st: ReviewState = { v: 1, card: item.cardId, qid: q.id, type: q.type, nOpts: isChoice(q.type) ? opts.length : 0, multi: [], answered: false, right: carry.right, total: carry.total };
  const sent = await sendPrompt(api, chat, v, `\n\n<i>${hintOf(q.type)}</i>`, answerKeyboard(st));
  await saveReviewState(user.telegramId, { ...st, msg: sent.msg, mk: sent.mk, base: sent.base });
}

/** /takrorlash, menyudagi «Takrorlash», `rv` tugmasi, ?start=review. Davom etayotgan test bo'lsa — avval o'sha. */
export async function showReviewStart(ctx: Context, user: User): Promise<void> {
  const quiz = await activeQuiz(ctx, user);
  if (quiz) return resumePrompt(ctx, quiz);
  const r = await withLock(user.telegramId, async () => {
    const st = await loadReviewState(user.telegramId);
    // javob berilmagan savol bor — uning tugmalari olinadi va savol qayta yuboriladi (ikki faol savol bo'lmaydi)
    if (st && !st.answered) await stripKeyboard(ctx.api, ctx.chat!.id, st.msg);
    await sendNext(ctx.api, ctx.chat!.id, user, { right: st?.right ?? 0, total: st?.total ?? 0 });
  });
  if (!r.ok && !ctx.callbackQuery) await ctx.reply(t('quiz_busy'));
}

/** Javobni tekshiradi, savol xabarini belgilaydi va natija xabarini yuboradi. */
async function submit(ctx: Context, user: User, st: ReviewState, value: unknown, toast: Toast): Promise<void> {
  const api = ctx.api;
  const chat = ctx.chat!.id;
  void toast();
  let res: ReviewAnswerRes;
  try {
    res = await answerReview(user.id, st.card, value);
  } catch (err) {
    if (!notFound(err)) throw err;
    await clearReviewState(user.telegramId);
    await stripKeyboard(api, chat, st.msg);
    await api.sendMessage(chat, t('quiz_stale'), { reply_markup: new InlineKeyboard().text(t('btn_next_review'), encodeCb({ op: 'rv' })) });
    return;
  }
  await saveReviewState(user.telegramId, { ...st, multi: [], answered: true, right: st.right + (res.correct ? 1 : 0), total: st.total + 1 });
  const marking = markPrompt(api, chat, st, t('quiz_your_answer', { answer: `<b>${escapeHtml(answerLabel(st.type, value))}</b>` }));
  await Promise.all([marking, sendFeedback(api, chat, st, res)]);
}

async function sendFeedback(api: Api, chat: Chat, st: ReviewState, res: ReviewAnswerRes): Promise<void> {
  const lines = [t(res.correct ? 'review_right' : 'review_wrong')];
  if (!res.correct && res.right !== null && res.right !== undefined) lines.push(t('quiz_review_right', { answer: `<b>${escapeHtml(answerLabel(st.type, res.right))}</b>` }));
  if (res.mastered) lines.push(t('review_mastered'));
  else if (res.nextDue) lines.push(t('review_next_due', { date: dayMonth(res.nextDue) }));
  if (res.proLocked && !res.correct) lines.push(`<i>${t('review_pro_locked')}</i>`);
  const kb = new InlineKeyboard().text(t('btn_next_review'), encodeCb({ op: 'rv' })).text(t('btn_report'), encodeCb({ op: 'rp', id: st.qid })).row();
  if (res.proLocked && !res.correct) addAppButton(kb, t('btn_premium'), '/pro', 'pro').row();
  kb.text(t('btn_finish'), encodeCb({ op: 'rx' }));
  const head = lines.join('\n');
  const expl = res.explanation?.trim() ?? '';
  if (expl && needsRender(parseRich(expl))) {
    const sent = await sendCard(api, chat, cardSpec([{ text: expl }]), { caption: truncateHtml(`${head}\n\n${t('quiz_review_expl')}`, MAX_CAPTION), parse_mode: 'HTML', reply_markup: kb });
    if (sent) return;
  }
  const body = expl ? `${head}\n\n${t('quiz_review_expl')}\n${richToHtml(expl)}` : head;
  await api.sendMessage(chat, truncateHtml(body, MAX_TEXT), { ...HTML, reply_markup: kb });
}

/** Takrorlashdagi joriy savol matnli javob kutyaptimi («Bog'lanish» rejimidan ustun — bot.ts). */
export async function reviewAwaitsText(user: Pick<User, 'telegramId'>): Promise<boolean> {
  const st = await loadReviewState(user.telegramId);
  return !!st && !st.answered && st.type === 'short';
}

/** Qisqa javob (matn) takrorlashda. Ishlangan bo'lsa true. */
export async function handleReviewText(ctx: Context, user: User, text: string): Promise<boolean> {
  const st0 = await loadReviewState(user.telegramId);
  if (!st0 || st0.answered) return false;
  const r = await withLock(user.telegramId, async () => {
    const st = await loadReviewState(user.telegramId);
    if (!st || st.answered) return false;
    if (st.type !== 'short') {
      await ctx.reply(t('quiz_use_buttons'));
      return true;
    }
    await submit(ctx, user, st, text.trim().slice(0, 200), async () => undefined);
    return true;
  });
  return r.ok ? r.value : true;
}

// ── Shikoyat ──

async function askReason(ctx: Context, qid: string): Promise<void> {
  const kb = new InlineKeyboard();
  REASONS.forEach((r, k) => {
    kb.text(t(REASON_TEXT[r]), encodeCb({ op: 'rr', id: qid, k }));
    if (k % 2 === 1) kb.row();
  });
  kb.text(t('btn_cancel'), encodeCb({ op: 'rq' }));
  await ctx.reply(t('report_ask'), { ...HTML, reply_markup: kb });
}

async function saveReport(ctx: Context, user: User, qid: string, k: number, toast: Toast): Promise<void> {
  const reason = REASONS[k];
  if (!reason) return toast(t('quiz_stale'));
  try {
    await reportQuestion(user.id, qid, { reason });
  } catch (err) {
    if (notFound(err)) return toast(t('report_not_found'));
    throw err;
  }
  await toast(t('report_thanks_toast'));
  const m = ctx.callbackQuery?.message;
  if (m && 'text' in m && m.text !== undefined) {
    const done = await quiet(ctx.api.editMessageText(m.chat.id, m.message_id, t('report_thanks'), { ...HTML, reply_markup: undefined })).then(
      () => true,
      () => false,
    );
    if (done) return;
  }
  await ctx.reply(t('report_thanks'), HTML);
}

// ── Callback'lar ──

export async function onReviewCallback(ctx: Context, user: User, cb: Extract<Cb, { op: 'rv' | 'rx' | 'rq' | 'ra' | 'rm' | 'rr' | 'rc' | 'rp' }>, toast: Toast): Promise<void> {
  const api = ctx.api;
  const chat = ctx.chat!.id;
  switch (cb.op) {
    case 'rv':
      await toast();
      return showReviewStart(ctx, user);
    case 'rp':
      await toast();
      return askReason(ctx, cb.id);
    case 'rr':
      return saveReport(ctx, user, cb.id, cb.k, toast);
    case 'rq': {
      await toast();
      const m = ctx.callbackQuery?.message;
      if (m) await api.deleteMessage(chat, m.message_id).catch(() => quiet(api.editMessageReplyMarkup(chat, m.message_id, { reply_markup: undefined })).catch(() => undefined));
      return;
    }
    case 'rx': {
      const r = await withLock(user.telegramId, async () => {
        const st = await loadReviewState(user.telegramId);
        await clearReviewState(user.telegramId);
        await toast();
        if (st && !st.answered) await stripKeyboard(api, chat, st.msg);
        const text = st?.total ? t('review_done', { right: st.right, total: st.total }) : t('review_stopped');
        await api.sendMessage(chat, text, { ...HTML, reply_markup: endKeyboard() });
      });
      if (!r.ok) await toast(t('quiz_busy'));
      return;
    }
    default: {
      const r = await withLock(user.telegramId, async () => {
        const st = await loadReviewState(user.telegramId);
        if (!st || st.card !== cb.id || st.answered) return toast(t('quiz_stale'));
        if (cb.op === 'ra') {
          const value = st.type === 'tfng' || st.type === 'ynng' ? TRI[st.type][cb.k]?.value : st.type === 'single' && cb.k < st.nOpts ? LETTERS[cb.k] : undefined;
          if (value === undefined) return toast(t('quiz_stale'));
          return submit(ctx, user, st, value, toast);
        }
        if (st.type !== 'multi') return toast(t('quiz_stale'));
        if (cb.op === 'rm') {
          if (cb.k >= st.nOpts) return toast(t('quiz_stale'));
          const L = LETTERS[cb.k];
          const next = { ...st, multi: st.multi.includes(L) ? st.multi.filter((x) => x !== L) : [...st.multi, L].sort() };
          await Promise.all([saveReviewState(user.telegramId, next), toast()]);
          if (st.msg) await quiet(api.editMessageReplyMarkup(chat, st.msg, { reply_markup: answerKeyboard(next) }));
          return;
        }
        // rc — tasdiqlash
        if (!st.multi.length) return toast(t('quiz_pick_one'));
        return submit(ctx, user, st, [...st.multi].sort(), toast);
      });
      if (!r.ok) await toast(t('quiz_busy'));
    }
  }
}

