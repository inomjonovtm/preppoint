import { GrammyError, InlineKeyboard, InputFile, type Bot, type Context } from 'grammy';
import { EXAMS, isExamCode, type AttemptView, type ResultView } from '@marra/shared';
import type { User } from '@prisma/client';
import { prisma } from '../db';
import { log } from '../lib/log';
import { HttpError } from '../lib/errors';
import { GRACE_MS, getAttempt, onAttemptSubmitted, saveAnswers, startAttempt, submitAttempt } from '../services/attempts';
import { testScope, todayView } from '../services/plans';
import { subjectTitleOf } from '../services/goalSummary';
import { isProUser } from '../services/subscription';
import {
  LETTERS,
  PAGE_SIZE,
  TRI,
  answerLabel,
  cachedTest,
  claimResultDelivery,
  clearState,
  decodeCb,
  encodeCb,
  flatQuestions,
  formatDuration,
  getFileId,
  hasAnswer,
  initialState,
  isBotTest,
  listBotTests,
  loadState,
  reduce,
  saveState,
  setFileId,
  weakTopics,
  withLock,
  type Cb,
  type FlatQuestion,
  type QuizEffect,
  type QuizState,
} from '../services/botQuiz';
import { renderCard, renderQuestionCard, type CardImage, type CardPart } from '../services/mathImage';
import { blocksToHtml, escapeHtml, mediaIdsOf, needsRender, parseRich, richToHtml } from './rich';
import { isStaleEdit } from './common';
import { addAppButton, clip, openAppKeyboard, shortDate, t, userOf } from './ui';

/**
 * Botda test yechish («Xabar + tugmalar»): har savol — alohida xabar, javoblar inline tugmalarda.
 *  Kirish: /test, «Test ishlash» menyusi, /reja dagi «Botda yechish», ?start=test_<id>.
 *  Urinish, muddat, javoblarni saqlash va natija — services/attempts.ts (ilova bilan bir xil: statistika, reja, limitlar).
 *  To'g'ri javob va izoh faqat yakunlangandan keyin, izoh — faqat Pro (ResultView shuni o'zi ta'minlaydi).
 */

type Api = Bot['api'];
type Chat = number;
type FullTest = NonNullable<Awaited<ReturnType<typeof cachedTest>>>;

const HTML = { parse_mode: 'HTML' as const, link_preview_options: { is_disabled: true } };
const MAX_TEXT = 3800;
const MAX_CAPTION = 1000;

/** Bot o'zi yakunlayotgan urinishlar — onAttemptSubmitted hook'i natijani ikkinchi marta yubormasin. */
const submittingFromBot = new Set<string>();

// ── Yordamchilar ──

const optionsOf = (q: { options: unknown }): string[] => (Array.isArray(q.options) ? q.options.map((o) => String(o ?? '')) : []);
const isChoice = (type: string) => type === 'single' || type === 'multi';
const testMinutes = (test: FullTest) => (test.sections.length > 0 && test.sections.every((s) => s.minutes) ? test.sections.reduce((s, x) => s + (x.minutes ?? 0), 0) : test.minutes);
const kindLabel = (kind: string) => t(kind === 'diagnostic' ? 'kind_diagnostic' : kind === 'mock' ? 'kind_mock' : 'kind_practice');
const expired = (deadlineAt: Date, now = Date.now()) => deadlineAt.getTime() + GRACE_MS < now;

function splitText(html: string, max = MAX_TEXT): string[] {
  if (html.length <= max) return [html];
  const out: string[] = [];
  let rest = html;
  while (rest.length > max) {
    let cut = rest.lastIndexOf('\n\n', max);
    if (cut < max / 2) cut = rest.lastIndexOf('\n', max);
    if (cut < max / 2) cut = rest.lastIndexOf(' ', max);
    if (cut < max / 2) cut = max;
    out.push(rest.slice(0, cut));
    rest = rest.slice(cut).trimStart();
  }
  if (rest) out.push(rest);
  return out;
}

/** Callback javobi bir marta (Telegram «soat» belgisini o'chiradi). */
function toaster(ctx: Context) {
  let done = false;
  return async (text?: string, alert = false) => {
    if (done || !ctx.callbackQuery) return;
    done = true;
    await ctx.answerCallbackQuery(text ? { text, show_alert: alert } : undefined).catch(() => undefined);
  };
}

async function quiet<T>(p: Promise<T>): Promise<T | undefined> {
  try {
    return await p;
  } catch (err) {
    if (!isStaleEdit(err)) throw err;
    return undefined;
  }
}

/** Rasm: avval keshdagi Telegram file_id, bo'lmasa yuklanadi va file_id saqlanadi. */
async function sendPhotoCached(api: Api, chat: Chat, key: string, bytes: () => Promise<Buffer | null>, other: Parameters<Api['sendPhoto']>[2] = {}) {
  const fid = await getFileId(key);
  if (fid) {
    try {
      return await api.sendPhoto(chat, fid, other);
    } catch (err) {
      if (!(err instanceof GrammyError && err.error_code === 400)) throw err;
    }
  }
  const data = await bytes();
  if (!data) return null;
  const msg = await api.sendPhoto(chat, new InputFile(data, 'marra.png'), other);
  const big = msg.photo?.at(-1)?.file_id;
  if (big) await setFileId(key, big);
  return msg;
}

const mediaBytes = async (id: string, kind: 'image' | 'audio') => {
  const m = await prisma.media.findUnique({ where: { id }, select: { bytes: true, kind: true, ownerId: true } });
  return m && m.kind === kind && !m.ownerId ? Buffer.from(m.bytes) : null;
};

async function sendImages(api: Api, chat: Chat, ids: string[]): Promise<void> {
  for (const id of [...new Set(ids)].slice(0, 5)) {
    await sendPhotoCached(api, chat, `m:${id}`, () => mediaBytes(id, 'image')).catch((err) => log.warn({ err, media: id }, 'bot quiz image send failed'));
  }
}

/** Bo'lim matni (passage) va audiosi — bo'limning birinchi savolidan oldin bir marta. */
async function sendSectionMaterial(api: Api, chat: Chat, st: QuizState, s: FlatQuestion['section']): Promise<QuizState> {
  if (st.sent.includes(s.id) || (!s.passage && !s.audioMediaId)) return st;
  if (s.audioMediaId) {
    const id = s.audioMediaId;
    const fid = await getFileId(`a:${id}`);
    try {
      const msg = fid ? await api.sendAudio(chat, fid, { title: s.title }) : await (async () => {
        const data = await mediaBytes(id, 'audio');
        return data ? api.sendAudio(chat, new InputFile(data, 'audio.mp3'), { title: s.title }) : null;
      })();
      if (msg?.audio?.file_id && !fid) await setFileId(`a:${id}`, msg.audio.file_id);
    } catch (err) {
      log.warn({ err, media: id }, 'bot quiz audio send failed');
    }
  }
  if (s.passage) {
    const blocks = parseRich(s.passage.body);
    // uzun matn rasm bo'lmaydi (o'qish qiyin) — formulalar Unicode ko'rinishida matnda qoladi
    const card = needsRender(blocks) && s.passage.body.length <= 1500 ? renderCard([{ text: `**${s.passage.title.replace(/\*/g, '')}**` }, { text: s.passage.body }]) : null;
    if (card) await sendPhotoCached(api, chat, `c:${card.key}`, async () => card.png, { caption: `<b>${escapeHtml(s.passage.title)}</b>`, parse_mode: 'HTML' });
    else for (const part of splitText(`<b>${escapeHtml(s.passage.title)}</b>\n\n${blocksToHtml(blocks)}`)) await api.sendMessage(chat, part, HTML);
    await sendImages(api, chat, mediaIdsOf(blocks));
  }
  return { ...st, sent: [...st.sent, s.id] };
}

// ── Savol xabari ──

function questionKeyboard(st: QuizState, q: FlatQuestion): InlineKeyboard {
  const kb = new InlineKeyboard();
  const att = st.att;
  const i = st.idx;
  const opts = optionsOf(q);
  if (q.type === 'single' || q.type === 'multi') {
    const perRow = opts.length === 4 ? 4 : 5;
    opts.forEach((_o, k) => {
      const L = LETTERS[k];
      if (q.type === 'single') kb.text(L.toUpperCase(), encodeCb({ op: 'qa', att, i, k }));
      else kb.text(st.multi.includes(L) ? `✓ ${L.toUpperCase()}` : L.toUpperCase(), encodeCb({ op: 'qm', att, i, k }));
      if ((k + 1) % perRow === 0 && k < opts.length - 1) kb.row();
    });
    kb.row();
    if (q.type === 'multi') kb.text(st.multi.length ? `${t('btn_confirm')} (${st.multi.length})` : t('btn_confirm'), encodeCb({ op: 'qc', att, i })).row();
  } else if (q.type === 'tfng' || q.type === 'ynng') {
    TRI[q.type].forEach((x, k) => kb.text(x.label, encodeCb({ op: 'qa', att, i, k })));
    kb.row();
  }
  return kb.text(t('btn_skip'), encodeCb({ op: 'qs', att, i })).text(t('btn_finish'), encodeCb({ op: 'qf', att }));
}

function headerOf(test: FullTest, q: FlatQuestion, i: number, n: number): string {
  const label = q.topic?.title || (test.sections.length > 1 ? q.section.title : test.title);
  return `<b>${i + 1} / ${n}</b> · ${escapeHtml(label)}`;
}

const hintOf = (type: string) => t(type === 'multi' ? 'quiz_hint_multi' : type === 'short' ? 'quiz_hint_short' : 'quiz_hint_single');

/** Savol ko'rinishi: matn (HTML) yoki rasm-karta (formula/jadval bo'lsa) + savoldagi rasmlar. */
export function questionContent(test: FullTest, q: FlatQuestion, i: number, n: number): { base: string; prompt: string | null; card: CardImage | null; media: string[] } {
  const blocks = parseRich(q.prompt);
  const opts = isChoice(q.type) ? optionsOf(q) : [];
  const media = [...(q.mediaId ? [q.mediaId] : []), ...mediaIdsOf(blocks)];
  const header = headerOf(test, q, i, n);
  const visual = needsRender(blocks) || opts.some((o) => needsRender(parseRich(o)));
  const card = visual ? renderQuestionCard(q.prompt, opts) : null;
  if (card) return { base: header, prompt: null, card, media };
  const promptHtml = blocksToHtml(blocks);
  const optsHtml = opts.map((o, k) => `<b>${LETTERS[k].toUpperCase()}.</b> ${richToHtml(o)}`).join('\n');
  const full = `${header}\n\n${promptHtml}${optsHtml ? `\n\n${optsHtml}` : ''}`;
  // juda uzun savol: matni alohida xabar(lar)da, tugmali xabarda — sarlavha va variantlar
  if (full.length > MAX_TEXT - 300) return { base: `${header}${optsHtml ? `\n\n${optsHtml}` : ''}`, prompt: promptHtml, card: null, media };
  return { base: full, prompt: null, card: null, media };
}

function timeNote(st: QuizState): string {
  if (!st.dl) return '';
  const min = Math.ceil((st.dl - Date.now()) / 60_000);
  return min > 0 && min <= 3 ? `\n<i>${t('quiz_time_left', { minutes: min })}</i>` : '';
}

async function sendQuestion(api: Api, chat: Chat, st0: QuizState): Promise<QuizState> {
  const test = await cachedTest(st0.test);
  if (!test) throw new Error('test not found');
  const qs = flatQuestions(test);
  const q = qs[st0.idx];
  let st = await sendSectionMaterial(api, chat, st0, q.section);
  const c = questionContent(test, q, st.idx, qs.length);
  await sendImages(api, chat, c.media);
  if (c.prompt) for (const part of splitText(c.prompt)) await api.sendMessage(chat, part, HTML);
  const kb = questionKeyboard(st, q);
  const tail = `\n\n<i>${hintOf(q.type)}</i>${timeNote(st)}`;
  if (c.card) {
    const card = c.card;
    const caption = (c.base + tail).slice(0, MAX_CAPTION);
    const msg = await sendPhotoCached(api, chat, `c:${card.key}`, async () => card.png, { caption, parse_mode: 'HTML', reply_markup: kb });
    if (msg) return { ...st, msg: msg.message_id, mk: 'p', base: c.base };
  }
  const msg = await api.sendMessage(chat, c.base + tail, { ...HTML, reply_markup: kb });
  st = { ...st, msg: msg.message_id, mk: 't', base: c.base };
  return st;
}

/** Javobdan keyin savol xabari: tugmalar olinadi, tanlangan javob ko'rsatiladi (to'g'ri-noto'g'riligi emas). */
async function markQuestion(api: Api, chat: Chat, st: QuizState, mark: string): Promise<void> {
  if (!st.msg || !st.base) return;
  const text = `${st.base}\n\n${mark}`;
  try {
    if (st.mk === 'p') await api.editMessageCaption(chat, st.msg, { caption: text.slice(0, MAX_CAPTION), parse_mode: 'HTML' });
    else await api.editMessageText(chat, st.msg, text, HTML);
  } catch (err) {
    if (!isStaleEdit(err)) log.warn({ err }, 'bot quiz mark failed');
  }
}

async function stripKeyboard(api: Api, chat: Chat, msg: number | undefined): Promise<void> {
  if (!msg) return;
  await api.editMessageReplyMarkup(chat, msg, { reply_markup: undefined }).catch(() => undefined);
}

// ── Natija ──

function scoreText(view: ResultView): string {
  if (view.kind === 'practice' && view.score.total !== null) return `${Math.round(view.score.total)}%`;
  return view.score.display;
}

export async function sendResult(api: Api, chat: Chat, view: ResultView, opts: { timedOut?: boolean } = {}): Promise<void> {
  const a = await prisma.attempt.findUnique({ where: { id: view.attemptId }, select: { startedAt: true, submittedAt: true, deadlineAt: true } });
  const end = a ? Math.min((a.submittedAt ?? new Date()).getTime(), a.deadlineAt.getTime() + GRACE_MS) : 0;
  const lines: string[] = [];
  if (opts.timedOut) lines.push(`<i>${t('quiz_time_up')}</i>\n`);
  lines.push(t('quiz_result', { title: escapeHtml(view.title), score: escapeHtml(scoreText(view)), correct: view.correctCount, count: view.questionCount, time: a ? formatDuration(end - a.startedAt.getTime()) : '—' }));
  if (view.grade) lines.push(t('quiz_grade', { grade: escapeHtml(view.grade) }));
  if (view.score.sections.length > 1) lines.push(view.score.sections.map((s) => `• ${escapeHtml(s.title)} — ${escapeHtml(s.display)}`).join('\n'));
  if (view.topics.length) {
    const weak = weakTopics(view.topics);
    lines.push(weak.length ? `\n${t('quiz_weak_head')}\n${weak.map((w) => t('quiz_weak_item', { topic: escapeHtml(w.title), correct: w.correct, total: w.total })).join('\n')}` : `\n${t('quiz_all_good')}`);
  }
  const wrong = view.questions.filter((q) => q.correct === false);
  if (wrong.length && view.proLocked) lines.push(`\n${t('quiz_wrong_list', { list: wrong.map((q) => q.n).join(', ') })}\n${t('quiz_pro_explain')}`);
  const kb = new InlineKeyboard();
  if (wrong.length) kb.text(`${t(view.proLocked ? 'btn_review_pro' : 'btn_review')}${view.proLocked ? '' : ` (${wrong.length})`}`, encodeCb({ op: 'qe', att: view.attemptId, p: 0 })).row();
  addAppButton(kb, t('btn_open_result'), `/result/${view.attemptId}`, `result_${view.attemptId}`).row();
  kb.text(t('btn_more'), encodeCb({ op: 'tm' }));
  await api.sendMessage(chat, lines.join('\n'), { ...HTML, reply_markup: kb });
}

/** Yakunlaydi va natija kartasini (bir marta) yuboradi. */
async function finishAndDeliver(api: Api, chat: Chat, user: User, att: string, opts: { timedOut?: boolean } = {}): Promise<void> {
  submittingFromBot.add(att);
  let view: ResultView;
  try {
    view = await submitAttempt(att, user.id);
  } catch (err) {
    // vaqti o'tgan, birorta javob berilmagan — natija yo'q; holatni tozalab, qisqa xabar
    if (err instanceof HttpError && err.code === 'abandoned') {
      await clearState(user.telegramId, att);
      await api.sendMessage(chat, t('quiz_abandoned'), { reply_markup: new InlineKeyboard().text(t('btn_more'), encodeCb({ op: 'tm' })) });
      return;
    }
    throw err;
  } finally {
    submittingFromBot.delete(att);
  }
  await clearState(user.telegramId, att);
  if (await claimResultDelivery(att)) await sendResult(api, chat, view, opts);
}

/** Pro kerak bo'lganda — qisqa taklif va tugma. */
async function sendProPitch(api: Api, chat: Chat, key: 'quiz_pro_required' | 'quiz_plan_locked' | 'quiz_pro_explain' = 'quiz_pro_required'): Promise<void> {
  const kb = addAppButton(new InlineKeyboard(), t('btn_premium'), '/pro', 'pro').row().text(t('btn_more'), encodeCb({ op: 'tm' }));
  await api.sendMessage(chat, key === 'quiz_pro_explain' ? `<b>${t('quiz_pro_explain')}</b>` : t(key), { ...HTML, reply_markup: kb });
}

// ── Xatolar tahlili (faqat Pro: ResultView'da right/explanation bor) ──

type Content = { kind: 't'; html: string; kb: InlineKeyboard } | { kind: 'p'; card: CardImage; caption: string; kb: InlineKeyboard };

const plainSafe = (s: string) => s.replace(/[$*|]/g, ' ');

export function reviewContent(view: ResultView, page: number): Content | null {
  const wrong = view.questions.filter((q) => q.correct === false);
  if (!wrong.length || view.proLocked) return null;
  const p = Math.max(0, Math.min(page, wrong.length - 1));
  const q = wrong[p];
  const opts = isChoice(q.type) ? optionsOf(q) : [];
  const given = answerLabel(q.type, q.given) || t('quiz_review_none');
  const right = answerLabel(q.type, q.right);
  const expl = q.explanation?.trim() ?? '';
  const head = t('quiz_review_head', { page: p + 1, pages: wrong.length, n: q.n });
  const kb = new InlineKeyboard();
  if (p > 0) kb.text(t('btn_prev'), encodeCb({ op: 'qe', att: view.attemptId, p: p - 1 }));
  if (p < wrong.length - 1) kb.text(t('btn_next'), encodeCb({ op: 'qe', att: view.attemptId, p: p + 1 }));
  kb.row().text(t('btn_to_result'), encodeCb({ op: 'qr', att: view.attemptId }));
  const visual = [q.prompt, expl, ...opts].some((s) => needsRender(parseRich(s)));
  if (visual) {
    const parts: CardPart[] = [
      { text: q.prompt },
      ...opts.map((o, k) => ({ text: o, label: String.fromCharCode(65 + k) })),
      { text: `${plainSafe(t('quiz_review_given', { answer: given }))}\n**${plainSafe(t('quiz_review_right', { answer: right }))}**`, rule: true },
      ...(expl ? [{ text: expl }] : []),
    ];
    const card = renderCard(parts);
    if (card) return { kind: 'p', card, caption: head, kb };
  }
  const optsHtml = opts.map((o, k) => `<b>${LETTERS[k].toUpperCase()}.</b> ${richToHtml(o)}`).join('\n');
  const body = [
    head,
    richToHtml(q.prompt) + (optsHtml ? `\n\n${optsHtml}` : ''),
    `${t('quiz_review_given', { answer: escapeHtml(given) })}\n<b>${t('quiz_review_right', { answer: escapeHtml(right) })}</b>`,
    `${t('quiz_review_expl')}\n${expl ? richToHtml(expl) : t('quiz_review_noexpl')}`,
  ].join('\n\n');
  return { kind: 't', html: body.length > MAX_TEXT ? `${body.slice(0, MAX_TEXT - 1)}…` : body, kb };
}

/** Joriy xabarni almashtiradi (matn↔matn, rasm↔rasm tahrir; aks holda o'chirib yangisini yuboradi). */
async function replaceOrSend(api: Api, chat: Chat, oldMsg: { message_id: number; text?: string; photo?: unknown[] } | undefined, c: Content): Promise<void> {
  if (oldMsg && c.kind === 't' && oldMsg.text !== undefined) {
    try {
      await api.editMessageText(chat, oldMsg.message_id, c.html, { ...HTML, reply_markup: c.kb });
      return;
    } catch (err) {
      if (err instanceof GrammyError && /not modified/i.test(err.description)) return;
      if (!isStaleEdit(err)) throw err;
    }
  }
  if (oldMsg && c.kind === 'p' && oldMsg.photo) {
    try {
      const fid = await getFileId(`c:${c.card.key}`);
      const res = await api.editMessageMedia(chat, oldMsg.message_id, { type: 'photo', media: fid ?? new InputFile(c.card.png, 'marra.png'), caption: c.caption, parse_mode: 'HTML' }, { reply_markup: c.kb });
      const big = typeof res === 'object' ? res.photo?.at(-1)?.file_id : undefined;
      if (big && !fid) await setFileId(`c:${c.card.key}`, big);
      return;
    } catch (err) {
      if (err instanceof GrammyError && /not modified/i.test(err.description)) return;
      if (!isStaleEdit(err) && !(err instanceof GrammyError && err.error_code === 400)) throw err;
    }
  }
  if (oldMsg) await api.deleteMessage(chat, oldMsg.message_id).catch(() => undefined);
  if (c.kind === 't') await api.sendMessage(chat, c.html, { ...HTML, reply_markup: c.kb });
  else await sendPhotoCached(api, chat, `c:${c.card.key}`, async () => c.card.png, { caption: c.caption, parse_mode: 'HTML', reply_markup: c.kb });
}

/** Tahlil sahifasi xabari (unda «Natijaga qaytish» — qr: tugmasi bor). */
function isReviewMessage(m: object | undefined): boolean {
  const kb = m && 'reply_markup' in m ? (m.reply_markup as { inline_keyboard?: object[][] } | undefined) : undefined;
  return !!kb?.inline_keyboard?.flat().some((b) => 'callback_data' in b && String(b.callback_data).startsWith('qr:'));
}

// ── Menyular ──

/** Callback'dan kelgan bo'lsa — shu xabarni tahrirlaydi, aks holda yangi xabar. */
async function respond(ctx: Context, html: string, kb?: InlineKeyboard): Promise<void> {
  const m = ctx.callbackQuery?.message;
  if (m && 'text' in m && m.text !== undefined) {
    try {
      await ctx.api.editMessageText(m.chat.id, m.message_id, html, { ...HTML, reply_markup: kb });
      return;
    } catch (err) {
      if (err instanceof GrammyError && /not modified/i.test(err.description)) return;
      if (!isStaleEdit(err)) throw err;
    }
  }
  await ctx.reply(html, { ...HTML, reply_markup: kb });
}

async function resumePrompt(ctx: Context, st: QuizState): Promise<void> {
  const test = await cachedTest(st.test);
  const kb = new InlineKeyboard().text(t('btn_continue'), encodeCb({ op: 'qn', att: st.att })).text(t('btn_finish'), encodeCb({ op: 'qf', att: st.att }));
  await respond(ctx, t('quiz_resume', { title: escapeHtml(test?.title ?? ''), done: st.done.length, count: st.n }), kb);
}

/** Davom etayotgan bot testi bo'lsa — o'sha (muddati o'tgan bo'lsa yakunlab natija yuboriladi). */
async function activeQuiz(ctx: Context, user: User): Promise<QuizState | null> {
  const st = await loadState(user.telegramId);
  if (!st) return null;
  const a = await prisma.attempt.findFirst({ where: { id: st.att, userId: user.id }, select: { status: true, deadlineAt: true } });
  if (!a) {
    await clearState(user.telegramId, st.att);
    return null;
  }
  if (a.status !== 'in_progress' || expired(a.deadlineAt)) {
    await finishAndDeliver(ctx.api, ctx.chat!.id, user, st.att, { timedOut: a.status === 'in_progress' });
    return null;
  }
  return st;
}

/** Test menyusi: maqsad bitta bo'lsa — darhol uning testlari, bir nechta — fan tanlash, yo'q — imtihon tanlash. */
export async function showTestMenu(ctx: Context, user: User): Promise<void> {
  const st = await activeQuiz(ctx, user);
  if (st) return resumePrompt(ctx, st);
  const goals = await prisma.goal.findMany({ where: { userId: user.id, active: true }, orderBy: { createdAt: 'asc' } });
  if (goals.length === 1) return showTests(ctx, user, { op: 'tg', id: goals[0].id, p: 0 });
  if (!goals.length) return showExams(ctx);
  const kb = new InlineKeyboard();
  for (const g of goals) kb.text(clip(await subjectTitleOf(g)), encodeCb({ op: 'tg', id: g.id, p: 0 })).row();
  kb.text(t('btn_other_subjects'), encodeCb({ op: 'tx', id: 'all', p: 0 }));
  await respond(ctx, t('quiz_pick_subject'), kb);
}

async function showExams(ctx: Context): Promise<void> {
  const kb = new InlineKeyboard();
  EXAMS.forEach((e, k) => (k ? kb.row() : kb).text(e.title, encodeCb({ op: 'tx', id: e.code, p: 0 })));
  await respond(ctx, t('quiz_pick_exam'), kb);
}

async function showTests(ctx: Context, user: User, cb: Extract<Cb, { op: 'tg' | 'tx' | 'tb' }>): Promise<void> {
  let scope: Parameters<typeof listBotTests>[0];
  let title: string;
  if (cb.op === 'tg') {
    const goal = await prisma.goal.findFirst({ where: { id: cb.id, userId: user.id } });
    if (!goal) return showTestMenu(ctx, user);
    scope = testScope(goal);
    title = await subjectTitleOf(goal);
  } else if (cb.op === 'tx') {
    if (!isExamCode(cb.id)) return showExams(ctx);
    const exam = EXAMS.find((e) => e.code === cb.id)!;
    if (cb.id === 'milliy') {
      const subjects = await prisma.subject.findMany({ where: { examCode: 'milliy', active: true }, orderBy: [{ sort: 'asc' }, { title: 'asc' }] });
      const kb = new InlineKeyboard();
      subjects.forEach((s, k) => {
        kb.text(clip(s.title, 30), encodeCb({ op: 'tb', id: s.id, p: 0 }));
        if (k % 2 === 1 && k < subjects.length - 1) kb.row();
      });
      kb.row().text(t('btn_back'), encodeCb({ op: 'tx', id: 'all', p: 0 }));
      return respond(ctx, `<b>${escapeHtml(exam.title)}</b>\n\n${t('quiz_pick_subject').split('\n').pop()}`, kb);
    }
    scope = { subject: { examCode: cb.id } };
    title = exam.title;
  } else {
    const s = await prisma.subject.findUnique({ where: { id: cb.id }, select: { id: true, title: true } });
    if (!s) return showExams(ctx);
    scope = { subjectId: s.id };
    title = `Milliy sertifikat · ${s.title}`;
  }
  const { items, total } = await listBotTests(scope, cb.p);
  const kb = new InlineKeyboard();
  const pro = isProUser(user);
  for (const it of items) kb.text(clip(`${it.pro && !pro ? 'Pro · ' : ''}${it.title} · ${it.questions} savol`, 56), encodeCb({ op: 'ti', id: it.id })).row();
  const pages = Math.ceil(total / PAGE_SIZE);
  if (pages > 1) {
    if (cb.p > 0) kb.text(t('btn_prev'), encodeCb({ ...cb, p: cb.p - 1 }));
    if (cb.p < pages - 1) kb.text(t('btn_next'), encodeCb({ ...cb, p: cb.p + 1 }));
    kb.row();
  }
  kb.text(t('btn_other_subjects'), encodeCb({ op: 'tx', id: 'all', p: 0 }));
  addAppButton(kb, t('btn_open_in_app'), '/tests');
  await respond(ctx, t(total ? 'quiz_pick_test' : 'quiz_no_tests', { subject: escapeHtml(title) }), kb);
}

async function showIntro(ctx: Context, testId: string, item?: string): Promise<void> {
  const test = await cachedTest(testId);
  if (!test || test.status !== 'published') return respond(ctx, t('quiz_not_found'), new InlineKeyboard().text(t('btn_more'), encodeCb({ op: 'tm' })));
  if (!isBotTest(test)) {
    const kb = addAppButton(new InlineKeyboard(), t('btn_open_in_app'), '/tests').row().text(t('btn_back'), encodeCb({ op: 'tm' }));
    return respond(ctx, t('quiz_not_in_bot', { title: escapeHtml(test.title) }), kb);
  }
  const n = flatQuestions(test).length;
  const kb = new InlineKeyboard().text(t('btn_start_test'), encodeCb({ op: 'ts', id: testId, item })).text(t('btn_back'), encodeCb({ op: 'tm' }));
  await respond(ctx, t('quiz_intro', { title: escapeHtml(test.title), kind: kindLabel(test.kind), count: n, minutes: testMinutes(test) }), kb);
}

// ── Urinish ──

async function startQuiz(ctx: Context, user: User, testId: string, item?: string): Promise<void> {
  const chat = ctx.chat!.id;
  const cur = await activeQuiz(ctx, user);
  if (cur) return resumePrompt(ctx, cur);
  const test = await cachedTest(testId);
  if (!test || !isBotTest(test)) return showIntro(ctx, testId, item);
  let view: AttemptView;
  try {
    view = await startAttempt(user.id, testId, item);
  } catch (err) {
    if (err instanceof HttpError && err.status === 402) return sendProPitch(ctx.api, chat, item ? 'quiz_plan_locked' : 'quiz_pro_required');
    if (err instanceof HttpError && err.status === 404) return respond(ctx, t('quiz_not_found'), new InlineKeyboard().text(t('btn_more'), encodeCb({ op: 'tm' })));
    throw err;
  }
  const order = view.sections.flatMap((s) => s.questions.map((q) => q.id));
  const answered = order.flatMap((id, i) => (hasAnswer(view.answers[id]) ? [i] : []));
  let st: QuizState = { ...initialState(view.id, testId, order.length, answered), dl: Date.parse(view.deadlineAt) };
  // tanishtiruv xabari «boshlandi»ga aylanadi (ikkinchi bosish yangi urinish ochmaydi)
  const started = t('quiz_started', { title: escapeHtml(test.title), count: order.length, minutes: Math.max(1, Math.round((st.dl! - Date.now()) / 60_000)) });
  await respond(ctx, started);
  if (st.phase === 'end') return finishAndDeliver(ctx.api, chat, user, st.att);
  await saveState(user.telegramId, st);
  st = await sendQuestion(ctx.api, chat, st);
  await saveState(user.telegramId, st);
}

/** Holat mashinasi natijasini bajaradi. */
async function applyEffect(ctx: Context, user: User, st: QuizState, effect: QuizEffect, toast: (s?: string) => Promise<void>): Promise<void> {
  const api = ctx.api;
  const chat = ctx.chat!.id;
  switch (effect.t) {
    case 'show': {
      await saveState(user.telegramId, st);
      await toast();
      await saveState(user.telegramId, await sendQuestion(api, chat, st));
      return;
    }
    case 'resume': {
      await toast(t('quiz_continue_toast'));
      const m = ctx.callbackQuery?.message;
      if (m && m.message_id !== st.msg) await api.deleteMessage(chat, m.message_id).catch(() => undefined);
      await stripKeyboard(api, chat, st.msg);
      await saveState(user.telegramId, await sendQuestion(api, chat, st));
      return;
    }
    case 'redraw': {
      await saveState(user.telegramId, st);
      await toast();
      const test = await cachedTest(st.test);
      if (test && st.msg) await quiet(api.editMessageReplyMarkup(chat, st.msg, { reply_markup: questionKeyboard(st, flatQuestions(test)[st.idx]) }));
      return;
    }
    case 'end':
    case 'confirm': {
      await saveState(user.telegramId, st);
      await toast();
      const kb =
        effect.t === 'end'
          ? new InlineKeyboard().text(t('btn_revisit'), encodeCb({ op: 'qn', att: st.att })).text(t('btn_finish'), encodeCb({ op: 'qy', att: st.att }))
          : new InlineKeyboard().text(t('btn_finish_yes'), encodeCb({ op: 'qy', att: st.att })).text(t('btn_continue'), encodeCb({ op: 'qn', att: st.att }));
      await api.sendMessage(chat, t(effect.t === 'end' ? 'quiz_end' : 'quiz_confirm', { left: effect.left }), { ...HTML, reply_markup: kb });
      return;
    }
    case 'submit': {
      await toast();
      const m = ctx.callbackQuery?.message;
      if (m && m.message_id !== st.msg) await api.deleteMessage(chat, m.message_id).catch(() => undefined);
      if (st.msg && !st.done.includes(st.idx)) await stripKeyboard(api, chat, st.msg);
      await finishAndDeliver(api, chat, user, st.att);
      return;
    }
    case 'stale':
      await toast(t('quiz_stale'));
  }
}

/** Javobni saqlaydi; muddat o'tgan bo'lsa — yakunlab natija. Saqlangan bo'lsa true. */
async function save(ctx: Context, user: User, st: QuizState, q: FlatQuestion, value: unknown): Promise<boolean> {
  try {
    await saveAnswers(st.att, user.id, { [q.id]: value });
    return true;
  } catch (err) {
    if (err instanceof HttpError && err.status === 409) {
      await finishAndDeliver(ctx.api, ctx.chat!.id, user, st.att, { timedOut: true });
      return false;
    }
    throw err;
  }
}

async function onQuizAction(ctx: Context, user: User, cb: Extract<Cb, { att: string }>, toast: (s?: string, alert?: boolean) => Promise<void>): Promise<void> {
  const chat = ctx.chat!.id;
  let st = await loadState(user.telegramId);
  const a = await prisma.attempt.findFirst({ where: { id: cb.att, userId: user.id }, select: { id: true, testId: true, status: true, deadlineAt: true, answers: true } });
  if (!a) return toast(t('quiz_stale'));
  if (a.status !== 'in_progress' || expired(a.deadlineAt)) {
    await toast(t('quiz_finished_toast'));
    if (st?.att === a.id) await finishAndDeliver(ctx.api, chat, user, a.id, { timedOut: a.status === 'in_progress' });
    return;
  }
  if (!st || st.att !== a.id) {
    // eski testning tugmasi, yangi test boshlangan — eskirgan
    if (st) return toast(t('quiz_stale'));
    // holat yo'qolgan (TTL) — urinishdan tiklanadi
    const test = await cachedTest(a.testId);
    if (!test || !isBotTest(test)) return toast(t('quiz_stale'));
    const qs = flatQuestions(test);
    const answers = (a.answers ?? {}) as Record<string, unknown>;
    // bosilgan xabar «joriy savol» deb olinadi: tugmalari olinib, joriy savol qayta yuboriladi
    st = { ...initialState(a.id, a.testId, qs.length, qs.flatMap((q, i) => (hasAnswer(answers[q.id]) ? [i] : []))), dl: a.deadlineAt.getTime(), msg: ctx.callbackQuery?.message?.message_id };
    await saveState(user.telegramId, st);
    if (cb.op !== 'qf' && cb.op !== 'qy') {
      const r = reduce(st, { type: 'continue' });
      return applyEffect(ctx, user, r.state, r.effect, toast);
    }
  }
  const test = await cachedTest(st.test);
  if (!test) return toast(t('quiz_stale'));
  const qs = flatQuestions(test);

  switch (cb.op) {
    case 'qa': {
      const q = qs[cb.i];
      if (!q || cb.i !== st.idx) return toast(t('quiz_stale'));
      const value = q.type === 'tfng' || q.type === 'ynng' ? TRI[q.type][cb.k]?.value : q.type === 'single' && cb.k < optionsOf(q).length ? LETTERS[cb.k] : undefined;
      if (value === undefined) return toast(t('quiz_stale'));
      const r = reduce(st, { type: 'answer', i: cb.i });
      if (r.effect.t === 'stale') return toast(t('quiz_stale'));
      if (!(await save(ctx, user, st, q, value))) return toast();
      await markQuestion(ctx.api, chat, st, t('quiz_your_answer', { answer: `<b>${escapeHtml(answerLabel(q.type, value))}</b>` }));
      return applyEffect(ctx, user, r.state, r.effect, toast);
    }
    case 'qm': {
      const q = qs[cb.i];
      if (!q || q.type !== 'multi' || cb.k >= optionsOf(q).length) return toast(t('quiz_stale'));
      const r = reduce(st, { type: 'toggle', i: cb.i, letter: LETTERS[cb.k] });
      return applyEffect(ctx, user, r.state, r.effect, toast);
    }
    case 'qc': {
      const q = qs[cb.i];
      if (!q || q.type !== 'multi') return toast(t('quiz_stale'));
      const r = reduce(st, { type: 'answer', i: cb.i });
      if (r.effect.t === 'stale') return toast(t('quiz_stale'));
      if (!st.multi.length) return toast(t('quiz_pick_one'));
      const value = [...st.multi].sort();
      if (!(await save(ctx, user, st, q, value))) return toast();
      await markQuestion(ctx.api, chat, st, t('quiz_your_answer', { answer: `<b>${escapeHtml(answerLabel('multi', value))}</b>` }));
      return applyEffect(ctx, user, r.state, r.effect, toast);
    }
    case 'qs': {
      const r = reduce(st, { type: 'skip', i: cb.i });
      if (r.effect.t === 'stale') return toast(t('quiz_stale'));
      await markQuestion(ctx.api, chat, st, `<i>${t('quiz_skipped')}</i>`);
      return applyEffect(ctx, user, r.state, r.effect, toast);
    }
    case 'qf': {
      const r = reduce(st, { type: 'finish' });
      return applyEffect(ctx, user, r.state, r.effect, toast);
    }
    case 'qy': {
      const r = reduce(st, { type: 'confirmFinish' });
      return applyEffect(ctx, user, r.state, r.effect, toast);
    }
    case 'qn': {
      const r = reduce(st, { type: 'continue' });
      return applyEffect(ctx, user, r.state, r.effect, toast);
    }
  }
}

/** Qisqa javob (matn). Joriy savol `short` bo'lsa — true (xabar ishlandi). */
export async function handleQuizText(ctx: Context, user: User, text: string): Promise<boolean> {
  const st0 = await loadState(user.telegramId);
  if (!st0 || st0.phase === 'end') return false;
  const res = await withLock(user.telegramId, async () => {
    const st = await activeQuiz(ctx, user);
    if (!st) return true;
    const test = await cachedTest(st.test);
    const q = test ? flatQuestions(test)[st.idx] : undefined;
    if (!q || st.done.includes(st.idx)) return false;
    if (q.type !== 'short') {
      await ctx.reply(t('quiz_use_buttons'));
      return true;
    }
    const value = text.trim().slice(0, 200);
    const r = reduce(st, { type: 'answer', i: st.idx });
    if (r.effect.t === 'stale') return false;
    if (!(await save(ctx, user, st, q, value))) return true;
    await markQuestion(ctx.api, ctx.chat!.id, st, t('quiz_your_answer', { answer: `<b>${escapeHtml(value)}</b>` }));
    await applyEffect(ctx, user, r.state, r.effect, async () => undefined);
    return true;
  });
  if (!res.ok) return true; // parallel ishlov — takror xabar
  return res.value;
}

// ── Natijalar, reja ──

async function showResult(ctx: Context, user: User, att: string, toast: (s?: string) => Promise<void>): Promise<void> {
  let view: Awaited<ReturnType<typeof getAttempt>>;
  try {
    view = await getAttempt(att, user.id);
  } catch (err) {
    if (err instanceof HttpError && err.status === 404) return toast(t('quiz_stale'));
    if (err instanceof HttpError && err.code === 'abandoned') return toast(t('quiz_abandoned'));
    throw err;
  }
  await toast();
  if (view.status === 'in_progress') {
    const st = await activeQuiz(ctx, user);
    if (st?.att === att) return resumePrompt(ctx, st);
    const kb = addAppButton(new InlineKeyboard(), t('btn_open_in_app'), `/play/${att}`);
    return void (await ctx.reply(t('quiz_finished_toast'), { reply_markup: kb }));
  }
  const m = ctx.callbackQuery?.message;
  if (m && isReviewMessage(m)) await ctx.api.deleteMessage(m.chat.id, m.message_id).catch(() => undefined);
  await sendResult(ctx.api, ctx.chat!.id, view);
}

async function showReview(ctx: Context, user: User, att: string, page: number, toast: (s?: string) => Promise<void>): Promise<void> {
  let view: Awaited<ReturnType<typeof getAttempt>>;
  try {
    view = await getAttempt(att, user.id);
  } catch (err) {
    if (err instanceof HttpError && err.status === 404) return toast(t('quiz_stale'));
    throw err;
  }
  if (view.status !== 'submitted') return toast(t('quiz_stale'));
  if (view.proLocked) {
    await toast();
    return sendProPitch(ctx.api, ctx.chat!.id, 'quiz_pro_explain');
  }
  const c = reviewContent(view, page);
  if (!c) return toast(t('quiz_no_mistakes'));
  await toast();
  const m = ctx.callbackQuery?.message;
  const old = m && isReviewMessage(m) ? { message_id: m.message_id, text: 'text' in m ? m.text : undefined, photo: 'photo' in m ? m.photo : undefined } : undefined;
  await replaceOrSend(ctx.api, ctx.chat!.id, old, c);
}

export async function showResults(ctx: Context, user: User): Promise<void> {
  const rows = await prisma.attempt.findMany({
    where: { userId: user.id, status: 'submitted' },
    orderBy: { submittedAt: 'desc' },
    take: 5,
    select: { id: true, kind: true, submittedAt: true, startedAt: true, result: true, test: { select: { title: true } } },
  });
  if (!rows.length) {
    const kb = new InlineKeyboard().text(t('btn_menu_test'), encodeCb({ op: 'tm' }));
    return void (await ctx.reply(t('results_empty'), { ...HTML, reply_markup: kb }));
  }
  const kb = new InlineKeyboard();
  const lines = rows.map((r, k) => {
    const res = (r.result ?? {}) as { score?: { total?: number | null; display?: string } };
    const score = r.kind === 'practice' && typeof res.score?.total === 'number' ? `${Math.round(res.score.total)}%` : res.score?.display ?? '—';
    kb.text(clip(`${k + 1}. ${r.test.title}`, 40), encodeCb({ op: 'qr', att: r.id })).row();
    return t('results_item', { title: escapeHtml(r.test.title), score: escapeHtml(score), date: shortDate(r.submittedAt ?? r.startedAt) });
  });
  addAppButton(kb, t('btn_stats'), '/stats').text(t('btn_menu_test'), encodeCb({ op: 'tm' }));
  await ctx.reply(`${t('results_head')}\n\n${lines.join('\n')}\n\n<i>${t('results_hint')}</i>`, { ...HTML, reply_markup: kb });
}

/** /reja: bugungi vazifalar; mashq va daraja testlari uchun «Botda yechish». */
export async function showPlan(ctx: Context, user: User): Promise<void> {
  const today = await todayView(user.id);
  if (!today.goals.length) return void (await ctx.reply(t('plan_no_goal'), { reply_markup: openAppKeyboard('/onboarding') }));
  const items = today.goals.flatMap((g) => g.items.filter((i) => i.status === 'todo' && !i.locked).map((i) => ({ ...i, subject: g.goal.subjectTitle })));
  const kb = new InlineKeyboard();
  if (!items.length) {
    kb.text(t('btn_menu_test'), encodeCb({ op: 'tm' }));
    addAppButton(kb, t('btn_open'), '/');
    return void (await ctx.reply(t('plan_empty'), { reply_markup: kb }));
  }
  let inBot = 0;
  for (const i of items) {
    if (!i.testId || (i.kind !== 'practice' && i.kind !== 'diagnostic') || inBot >= 5) continue;
    const test = await cachedTest(i.testId);
    if (!test || !isBotTest(test)) continue;
    kb.text(clip(`${t('btn_solve_in_bot')}: ${i.title}`, 56), encodeCb({ op: 'ti', id: i.testId, item: i.id })).row();
    inBot++;
  }
  addAppButton(kb, t('btn_open'), '/');
  const list = items.map((i) => t('plan_item', { title: escapeHtml(`${i.subject}: ${i.title}`), minutes: i.minutes })).join('\n');
  await ctx.reply(`${t('plan_head')}\n\n${list}${inBot ? `\n\n<i>${t('plan_bot_hint')}</i>` : ''}`, { ...HTML, reply_markup: kb });
}

/** /start parametri: test_<id>, result_<id>, tests, plan, results. Ishlangan bo'lsa true. */
export async function handleStartPayload(ctx: Context, user: User, payload: string): Promise<boolean> {
  const m = /^(test|result)_([A-Za-z0-9_-]{1,40})$/.exec(payload);
  if (m?.[1] === 'test') {
    await showIntro(ctx, m[2]);
    return true;
  }
  if (m?.[1] === 'result') {
    await showResult(ctx, user, m[2], async () => undefined);
    return true;
  }
  if (payload === 'tests') {
    await showTestMenu(ctx, user);
    return true;
  }
  if (payload === 'plan') {
    await showPlan(ctx, user);
    return true;
  }
  if (payload === 'results') {
    await showResults(ctx, user);
    return true;
  }
  return false;
}

// ── Ro'yxatdan o'tkazish ──

export function setupQuiz(b: Bot): void {
  const priv = b.chatType('private');

  priv.on('callback_query:data', async (ctx, next) => {
    const cb = decodeCb(ctx.callbackQuery.data);
    if (!cb) return next();
    const toast = toaster(ctx);
    try {
      const user = await userOf(ctx.from);
      if (user.isBanned) return void (await toast(t('banned'), true));
      switch (cb.op) {
        case 'tm':
          await toast();
          return await showTestMenu(ctx, user);
        case 'tg':
        case 'tb':
          await toast();
          return await showTests(ctx, user, cb);
        case 'tx':
          await toast();
          return await (cb.id === 'all' ? showExams(ctx) : showTests(ctx, user, cb));
        case 'ti':
          await toast();
          return await showIntro(ctx, cb.id, cb.item);
        case 'qr':
          return await showResult(ctx, user, cb.att, toast);
        case 'qe':
          return await showReview(ctx, user, cb.att, cb.p, toast);
        case 'ts': {
          const r = await withLock(user.telegramId, async () => {
            await toast();
            await startQuiz(ctx, user, cb.id, cb.item);
          });
          if (!r.ok) await toast(t('quiz_busy'));
          return;
        }
        default: {
          const r = await withLock(user.telegramId, () => onQuizAction(ctx, user, cb, toast));
          if (!r.ok) await toast(t('quiz_busy'));
        }
      }
    } finally {
      await toast();
    }
  });
}

/**
 * Ilovada yakunlangan (yoki muddati o'tib yopilgan) bot testi — natija botga ham yuboriladi.
 * Bot o'zi yakunlagan urinishlar bu yerda o'tkazib yuboriladi (natijani o'zi yuboradi).
 */
let hooked = false;
export function registerQuizHooks(getApi: () => Api | null): void {
  if (hooked) return;
  hooked = true;
  onAttemptSubmitted(async (attempt) => {
    if (submittingFromBot.has(attempt.id)) return;
    void (async () => {
      const user = await prisma.user.findUnique({ where: { id: attempt.userId }, select: { telegramId: true, botBlocked: true } });
      if (!user || user.botBlocked) return;
      const st = await loadState(user.telegramId);
      if (st?.att !== attempt.id) return;
      await clearState(user.telegramId, attempt.id);
      const api = getApi();
      if (!api || !(await claimResultDelivery(attempt.id))) return;
      await stripKeyboard(api, Number(user.telegramId), st.msg);
      const view = await getAttempt(attempt.id, attempt.userId);
      if (view.status === 'submitted') {
        const timedOut = !!attempt.submittedAt && expired(attempt.deadlineAt, attempt.submittedAt.getTime());
        await sendResult(api, Number(user.telegramId), view, { timedOut });
      }
    })().catch((err) => log.warn({ err, attempt: attempt.id }, 'bot quiz result delivery failed'));
  });
}
