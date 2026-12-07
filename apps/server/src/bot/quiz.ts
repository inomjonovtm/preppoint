import { InlineKeyboard, InputFile, GrammyError, type Bot, type Context } from 'grammy';
import { EXAMS, isExamCode, type AttemptView, type ResultView } from '@marra/shared';
import type { User } from '@prisma/client';
import { prisma } from '../db';
import { log } from '../lib/log';
import { settings } from '../services/settings';
import { HttpError } from '../lib/errors';
import { GRACE_MS, getAttempt, onAttemptSubmitted, saveAnswers, startAttempt, submitAttempt, transcriptHidden } from '../services/attempts';
import { testScope, todayView } from '../services/plans';
import { subjectTitleOf } from '../services/goalSummary';
import { activeExamPasses, examProOf } from '../services/subscription';
import { resultLocked } from '../services/access';
import {
  LETTERS,
  PAGE_SIZE,
  TRI,
  answerLabel,
  botTestWhere,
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
import type { CardPart } from '../services/mathImage';
import { escapeHtml, needsRender, parseRich, richToHtml } from './rich';
import { isGone, isStaleEdit } from './common';
import { truncateHtml } from './html';
import {
  HTML,
  MAX_TEXT,
  cardSpec,
  isChoice,
  markPrompt,
  optionsOf,
  prewarmCard,
  promptView,
  respond,
  sendAudioCached,
  sendCard,
  sendImages,
  sendLongHtml,
  sendPhotoCached,
  sendPrompt,
  stripKeyboard,
  toaster,
  quiet,
  type Api,
  type CardSpec,
  type PromptView,
  type Toast,
} from './send';
import { clearReviewState, reviewDue } from './reviewState';
import { onReviewCallback, reviewAwaitsText, showReviewStart } from './review';
import { clearSupportMode, onSupportCallback, showSupportHome, startSupportTopic } from './support';
import { handleDailyAnswer } from './daily';
import { addAppButton, addHomeButton, clip, phoneKeyboard, sendMainMenu, shortDate, t, userOf } from './ui';

/**
 * Botda test yechish («Xabar + tugmalar»): har savol — alohida xabar, javoblar inline tugmalarda.
 *  Kirish: /test, «Test ishlash» menyusi, /reja dagi «Botda yechish», ?start=test_<id>.
 *  Urinish, muddat, javoblarni saqlash va natija — services/attempts.ts (ilova bilan bir xil: statistika, reja, limitlar).
 *  To'g'ri javob va izoh faqat yakunlangandan keyin, izoh — faqat Pro (ResultView shuni o'zi ta'minlaydi).
 *
 * Tezlik: callback darhol javoblanadi (soat belgisi kutmaydi), oldingi savolni belgilash va keyingisini yuborish
 * parallel, formula kartasi faqat file_id keshda bo'lmasa chiziladi, keyingi savol kartasi oldindan chizib qo'yiladi.
 */

type Chat = number;
type FullTest = NonNullable<Awaited<ReturnType<typeof cachedTest>>>;

/** Bot o'zi yakunlayotgan urinishlar — onAttemptSubmitted hook'i natijani ikkinchi marta yubormasin. */
const submittingFromBot = new Set<string>();

// ── Yordamchilar ──

const testMinutes = (test: FullTest) => (test.sections.length > 0 && test.sections.every((s) => s.minutes) ? test.sections.reduce((s, x) => s + (x.minutes ?? 0), 0) : test.minutes);
const kindLabel = (kind: string) => t(kind === 'diagnostic' ? 'kind_diagnostic' : kind === 'mock' ? 'kind_mock' : 'kind_practice');
const expired = (deadlineAt: Date, now = Date.now()) => deadlineAt.getTime() + GRACE_MS < now;
/** «📚 Yana test» va «🏠 Menyu» — yakuniy xabarlar ostida. */
const moreKb = () => addHomeButton(new InlineKeyboard().text(t('btn_more'), encodeCb({ op: 'tm' })));

/** «Takrorlash (N)» tugmasi — faqat bugun takrorlanadigan savol bo'lsa. */
export function addReviewButton(kb: InlineKeyboard, due: number): InlineKeyboard {
  return due > 0 ? kb.text(t('btn_review_due', { n: due }), encodeCb({ op: 'rv' })) : kb;
}

/** Bo'lim matni (passage) va audiosi — bo'limning birinchi savolidan oldin bir marta. */
async function sendSectionMaterial(api: Api, chat: Chat, st: QuizState, s: FlatQuestion['section']): Promise<QuizState> {
  if (st.sent.includes(s.id) || (!s.passage && !s.audioMediaId)) return st;
  if (s.audioMediaId) await sendAudioCached(api, chat, s.audioMediaId, s.title);
  // Listening transkripti o'quvchiga yuborilmaydi
  if (s.passage && !transcriptHidden(s)) await sendPassage(api, chat, s.passage);
  return { ...st, sent: [...st.sent, s.id] };
}

/** Matn (passage): formula bo'lsa va qisqa bo'lsa — karta, aks holda matn (bo'laklab). */
export async function sendPassage(api: Api, chat: Chat, p: { title: string; body: string }): Promise<void> {
  const blocks = parseRich(p.body);
  // uzun matn rasm bo'lmaydi (o'qish qiyin) — formulalar Unicode ko'rinishida matnda qoladi
  const card = needsRender(blocks) && p.body.length <= 1500 ? cardSpec([{ text: `**${p.title.replace(/\*/g, '')}**` }, { text: p.body }]) : null;
  const sent = card ? await sendCard(api, chat, card, { caption: `<b>${escapeHtml(p.title)}</b>`, parse_mode: 'HTML' }) : null;
  if (!sent) await sendLongHtml(api, chat, `<b>${escapeHtml(p.title)}</b>\n\n${richToHtml(p.body)}`);
  await sendImages(api, chat, blocks.flatMap((b) => (b.t === 'image' ? [b.id] : [])));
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

export const hintOf = (type: string) => t(type === 'multi' ? 'quiz_hint_multi' : type === 'short' ? 'quiz_hint_short' : 'quiz_hint_single');

/** Savol ko'rinishi: matn (HTML) yoki rasm-karta (formula/jadval bo'lsa) + savoldagi rasmlar. */
export function questionContent(test: FullTest, q: FlatQuestion, i: number, n: number): PromptView {
  return promptView(headerOf(test, q, i, n), q.prompt, q.type, optionsOf(q), q.mediaId);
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
  const st = await sendSectionMaterial(api, chat, st0, q.section);
  const c = questionContent(test, q, st.idx, qs.length);
  const sent = await sendPrompt(api, chat, c, `\n\n<i>${hintOf(q.type)}</i>${timeNote(st)}`, questionKeyboard(st, q));
  // keyingi javobsiz savolning kartasi — foydalanuvchi o'qiyotganda fon rejimida
  const next = qs.findIndex((_x, k) => k > st.idx && !st.done.includes(k));
  if (next >= 0) prewarmCard(questionContent(test, qs[next], next, qs.length).card);
  return { ...st, msg: sent.msg, mk: sent.mk, base: sent.base };
}

// ── Natija ──

function scoreText(view: ResultView): string {
  if (view.kind === 'practice' && view.score.total !== null) return `${Math.round(view.score.total)}%`;
  return view.score.display;
}

/**
 * Qulf natija (tekin foydalanuvchining daraja testi, `view.locked`): aniq ball va tahlil ko'rsatilmaydi. Bepul xulosa
 * (`view.teaser`, sozlama paywall.freeSummary) bo'lsa — taxminiy daraja oralig'i va eng zaif mavzu. Tugmalar: Pro
 * (natija va reja) va ilovada ko'rish — «Yana test» emas (qattiq paywall'da u ham Pro devoriga olib boradi).
 */
async function sendLockedResult(api: Api, chat: Chat, view: ResultView, opts: { timedOut?: boolean }): Promise<void> {
  const kb = addAppButton(new InlineKeyboard(), t('btn_unlock_result'), `/pro?exam=${view.examCode}`, 'pro').row();
  addAppButton(kb, t('btn_open_result_app'), `/result/${view.attemptId}`, `result_${view.attemptId}`).row();
  addHomeButton(kb);
  const head = opts.timedOut ? `<i>${t('quiz_time_up')}</i>\n\n` : '';
  const tz = view.teaser;
  const summary = [
    tz?.range ? t('quiz_teaser_range', { range: escapeHtml(tz.range) }) : '',
    tz?.weakTopic ? t('quiz_teaser_weak', { topic: escapeHtml(tz.weakTopic) }) : '',
  ].filter(Boolean).join('\n');
  const body = summary ? t('quiz_locked_teaser', { title: escapeHtml(view.title), summary }) : t('quiz_locked', { title: escapeHtml(view.title) });
  await api.sendMessage(chat, truncateHtml(`${head}${body}`, MAX_TEXT), { ...HTML, reply_markup: kb });
}

/**
 * Telefon raqami majburiy bo'lmasa: birinchi yakunlangan testdan keyin bir marta so'raladi (botStep 'asked';
 * «Keyinroq» — 'later'). Raqam bor yoki allaqachon so'ralgan — hech narsa.
 */
async function askPhoneOnce(api: Api, chat: Chat, user: User): Promise<void> {
  if (user.phone || user.botStep === 'asked' || user.botStep === 'later' || settings.bool('bot.requirePhone')) return;
  await prisma.user.update({ where: { id: user.id }, data: { botStep: 'asked' } });
  await api.sendMessage(chat, t('ask_phone'), { ...HTML, reply_markup: phoneKeyboard() });
}

export async function sendResult(api: Api, chat: Chat, view: ResultView, opts: { timedOut?: boolean; userId?: string } = {}): Promise<void> {
  if (view.locked) return sendLockedResult(api, chat, view, opts);
  const [a, due] = await Promise.all([
    prisma.attempt.findUnique({ where: { id: view.attemptId }, select: { startedAt: true, submittedAt: true, deadlineAt: true } }),
    opts.userId ? reviewDue(opts.userId) : Promise.resolve(0),
  ]);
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
  if (due > 0) addReviewButton(kb, due).row();
  addAppButton(kb, t('btn_open_result'), `/result/${view.attemptId}`, `result_${view.attemptId}`).row();
  kb.text(t('btn_more'), encodeCb({ op: 'tm' }));
  addHomeButton(kb);
  await api.sendMessage(chat, truncateHtml(lines.join('\n'), MAX_TEXT), { ...HTML, reply_markup: kb });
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
      await api.sendMessage(chat, t('quiz_abandoned'), { reply_markup: moreKb() });
      return;
    }
    throw err;
  } finally {
    submittingFromBot.delete(att);
  }
  await clearState(user.telegramId, att);
  if (await claimResultDelivery(att)) {
    await sendResult(api, chat, view, { ...opts, userId: user.id });
    await askPhoneOnce(api, chat, user).catch((err) => log.warn({ err: (err as Error).message }, 'phone ask after test failed'));
  }
}

/** Pro kerak bo'lganda — qisqa taklif va tugma. */
export async function sendProPitch(api: Api, chat: Chat, key: 'quiz_pro_required' | 'quiz_plan_locked' | 'quiz_pro_explain' = 'quiz_pro_required'): Promise<void> {
  const kb = addHomeButton(addAppButton(new InlineKeyboard(), t('btn_premium'), '/pro', 'pro').row().text(t('btn_more'), encodeCb({ op: 'tm' })));
  await api.sendMessage(chat, key === 'quiz_pro_explain' ? `<b>${t('quiz_pro_explain')}</b>` : t(key), { ...HTML, reply_markup: kb });
}

// ── Xatolar tahlili (faqat Pro: ResultView'da right/explanation bor) ──

/** Matnli ko'rinish har doim bor; formula bo'lsa — karta ham (chizib bo'lmasa matn yuboriladi). */
export interface Content {
  html: string;
  card: CardSpec | null;
  caption: string;
  kb: InlineKeyboard;
}

const plainSafe = (s: string) => s.replace(/[$*|]/g, ' ');

export function reviewContent(view: ResultView, page: number): Content | null {
  const wrong = view.questions.filter((q) => q.correct === false);
  if (!wrong.length || view.proLocked) return null;
  const p = Math.max(0, Math.min(page, wrong.length - 1));
  const q0 = wrong[p];
  // qulf natijada matn yo'q (bu yerga kelmaydi: proLocked) — baribir bo'sh satr bilan xavfsiz
  const q = { ...q0, prompt: q0.prompt ?? '', options: q0.options ?? [] };
  const opts = isChoice(q.type) ? optionsOf(q) : [];
  const given = answerLabel(q.type, q.given) || t('quiz_review_none');
  const right = answerLabel(q.type, q.right);
  const expl = q.explanation?.trim() ?? '';
  const head = t('quiz_review_head', { page: p + 1, pages: wrong.length, n: q.n });
  const kb = new InlineKeyboard();
  if (p > 0) kb.text(t('btn_prev'), encodeCb({ op: 'qe', att: view.attemptId, p: p - 1 }));
  if (p < wrong.length - 1) kb.text(t('btn_next'), encodeCb({ op: 'qe', att: view.attemptId, p: p + 1 }));
  kb.row().text(t('btn_report'), encodeCb({ op: 'rp', id: q.id }));
  kb.row().text(t('btn_to_result'), encodeCb({ op: 'qr', att: view.attemptId }));
  const visual = [q.prompt, expl, ...opts].some((s) => needsRender(parseRich(s)));
  const parts: CardPart[] = [
    { text: q.prompt },
    ...opts.map((o, k) => ({ text: o, label: String.fromCharCode(65 + k) })),
    { text: `${plainSafe(t('quiz_review_given', { answer: given }))}\n**${plainSafe(t('quiz_review_right', { answer: right }))}**`, rule: true },
    ...(expl ? [{ text: expl }] : []),
  ];
  const optsHtml = opts.map((o, k) => `<b>${LETTERS[k].toUpperCase()}.</b> ${richToHtml(o)}`).join('\n');
  const body = [
    head,
    richToHtml(q.prompt) + (optsHtml ? `\n\n${optsHtml}` : ''),
    `${t('quiz_review_given', { answer: escapeHtml(given) })}\n<b>${t('quiz_review_right', { answer: escapeHtml(right) })}</b>`,
    `${t('quiz_review_expl')}\n${expl ? richToHtml(expl) : t('quiz_review_noexpl')}`,
  ].join('\n\n');
  return { html: truncateHtml(body, MAX_TEXT), card: visual ? cardSpec(parts) : null, caption: head, kb };
}

/** Joriy xabarni almashtiradi (matn↔matn, rasm↔rasm tahrir; aks holda o'chirib yangisini yuboradi). */
async function replaceOrSend(api: Api, chat: Chat, oldMsg: { message_id: number; text?: string; photo?: unknown[] } | undefined, c: Content): Promise<void> {
  // karta: avval file_id, bo'lmasa chiziladi; chizib bo'lmasa — matn
  let photo: { fid: string } | { png: Buffer } | null = null;
  if (c.card) {
    const fid = await getFileId(`c:${c.card.key}`);
    const img = fid ? null : c.card.render();
    photo = fid ? { fid } : img ? { png: img.png } : null;
  }
  if (oldMsg && !photo && oldMsg.text !== undefined) {
    try {
      await api.editMessageText(chat, oldMsg.message_id, c.html, { ...HTML, reply_markup: c.kb });
      return;
    } catch (err) {
      if (err instanceof GrammyError && /not modified/i.test(err.description)) return;
      if (!isStaleEdit(err)) throw err;
    }
  }
  if (oldMsg && photo && c.card && oldMsg.photo) {
    try {
      const media = 'fid' in photo ? photo.fid : new InputFile(photo.png, 'marra.png');
      const res = await api.editMessageMedia(chat, oldMsg.message_id, { type: 'photo', media, caption: c.caption, parse_mode: 'HTML' }, { reply_markup: c.kb });
      const big = typeof res === 'object' ? res.photo?.at(-1)?.file_id : undefined;
      if (big && !('fid' in photo)) await setFileId(`c:${c.card.key}`, big);
      return;
    } catch (err) {
      if (err instanceof GrammyError && /not modified/i.test(err.description)) return;
      if (!isStaleEdit(err) && !(err instanceof GrammyError && err.error_code === 400)) throw err;
    }
  }
  if (oldMsg) await api.deleteMessage(chat, oldMsg.message_id).catch(() => undefined);
  if (photo && c.card) {
    const png = 'png' in photo ? photo.png : null;
    const sent = await sendPhotoCached(api, chat, `c:${c.card.key}`, () => png ?? c.card!.render()?.png ?? null, { caption: c.caption, parse_mode: 'HTML', reply_markup: c.kb });
    if (sent) return;
  }
  await api.sendMessage(chat, c.html, { ...HTML, reply_markup: c.kb });
}

/** Tahlil sahifasi xabari (unda «Natijaga qaytish» — qr: tugmasi bor). */
function isReviewMessage(m: object | undefined): boolean {
  const kb = m && 'reply_markup' in m ? (m.reply_markup as { inline_keyboard?: object[][] } | undefined) : undefined;
  return !!kb?.inline_keyboard?.flat().some((b) => 'callback_data' in b && String(b.callback_data).startsWith('qr:'));
}

// ── Menyular ──

export async function resumePrompt(ctx: Context, st: QuizState): Promise<void> {
  const test = await cachedTest(st.test);
  const kb = new InlineKeyboard().text(t('btn_continue'), encodeCb({ op: 'qn', att: st.att })).text(t('btn_finish'), encodeCb({ op: 'qf', att: st.att }));
  await respond(ctx, t('quiz_resume', { title: escapeHtml(test?.title ?? ''), done: st.done.length, count: st.n }), kb);
}

/** Davom etayotgan bot testi bo'lsa — o'sha (muddati o'tgan bo'lsa yakunlab natija yuboriladi). */
export async function activeQuiz(ctx: Context, user: User): Promise<QuizState | null> {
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
  const [goals, due] = await Promise.all([prisma.goal.findMany({ where: { userId: user.id, active: true }, orderBy: { createdAt: 'asc' } }), reviewDue(user.id)]);
  if (goals.length === 1) return showTests(ctx, user, { op: 'tg', id: goals[0].id, p: 0 }, due);
  if (!goals.length) return showExams(ctx, due);
  const titles = await Promise.all(goals.map((g) => subjectTitleOf(g)));
  const kb = new InlineKeyboard();
  goals.forEach((g, k) => kb.text(clip(titles[k]), encodeCb({ op: 'tg', id: g.id, p: 0 })).row());
  kb.text(t('btn_other_subjects'), encodeCb({ op: 'tx', id: 'all', p: 0 }));
  if (due > 0) addReviewButton(kb.row(), due);
  await respond(ctx, t('quiz_pick_subject'), addHomeButton(kb.row()));
}

async function showExams(ctx: Context, due = 0): Promise<void> {
  // SAT · IELTS / Milliy sertifikat · CEFR Multilevel — EXAMS tartibida, ikkitadan
  const kb = new InlineKeyboard();
  EXAMS.forEach((e, k) => {
    kb.text(e.title, encodeCb({ op: 'tx', id: e.code, p: 0 }));
    if (k % 2 === 1 || k === EXAMS.length - 1) kb.row();
  });
  if (due > 0) addReviewButton(kb, due).row();
  await respond(ctx, t('quiz_pick_exam'), addHomeButton(kb));
}

async function showTests(ctx: Context, user: User, cb: Extract<Cb, { op: 'tg' | 'tx' | 'tb' }>, due = 0): Promise<void> {
  let scope: Parameters<typeof listBotTests>[0];
  let title: string;
  // ro'yxat imtihoni (💎 belgisi — shu imtihon uchun Pro bo'lmasa)
  let examCode: string | null = null;
  if (cb.op === 'tg') {
    const goal = await prisma.goal.findFirst({ where: { id: cb.id, userId: user.id } });
    if (!goal) return showTestMenu(ctx, user);
    scope = testScope(goal);
    title = await subjectTitleOf(goal);
    examCode = goal.examCode;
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
      addHomeButton(kb);
      return respond(ctx, t('quiz_pick_test', { subject: escapeHtml(exam.title) }).split('\n\n')[0] + `\n\n${t('quiz_pick_subject').split('\n').pop()}`, kb);
    }
    scope = { subject: { examCode: cb.id } };
    title = exam.title;
    examCode = cb.id;
  } else {
    const s = await prisma.subject.findUnique({ where: { id: cb.id }, select: { id: true, title: true } });
    if (!s) return showExams(ctx);
    scope = { subjectId: s.id };
    title = `Milliy sertifikat · ${s.title}`;
  }
  const { items, total } = await listBotTests(scope, cb.p);
  const kb = new InlineKeyboard();
  const pro = examProOf(user, await activeExamPasses(user.id), examCode);
  for (const it of items) kb.text(clip(`${it.pro && !pro ? '💎 ' : ''}${it.title} · ${it.questions} savol`, 56), encodeCb({ op: 'ti', id: it.id })).row();
  const pages = Math.ceil(total / PAGE_SIZE);
  if (pages > 1) {
    if (cb.p > 0) kb.text(t('btn_prev'), encodeCb({ ...cb, p: cb.p - 1 }));
    if (cb.p < pages - 1) kb.text(t('btn_next'), encodeCb({ ...cb, p: cb.p + 1 }));
    kb.row();
  }
  kb.text(t('btn_other_subjects'), encodeCb({ op: 'tx', id: 'all', p: 0 }));
  addAppButton(kb, t('btn_open_in_app'), '/tests');
  if (due > 0) addReviewButton(kb.row(), due);
  await respond(ctx, t(total ? 'quiz_pick_test' : 'quiz_no_tests', { subject: escapeHtml(title) }), addHomeButton(kb.row()));
}

async function showIntro(ctx: Context, testId: string, item?: string): Promise<void> {
  const test = await cachedTest(testId);
  if (!test || test.status !== 'published') return respond(ctx, t('quiz_not_found'), moreKb());
  if (!isBotTest(test)) {
    const kb = addAppButton(new InlineKeyboard(), t('btn_open_in_app'), '/tests').row().text(t('btn_back'), encodeCb({ op: 'tm' }));
    return respond(ctx, t('quiz_not_in_bot', { title: escapeHtml(test.title) }), addHomeButton(kb));
  }
  const n = flatQuestions(test).length;
  const kb = addHomeButton(new InlineKeyboard().text(t('btn_start_test'), encodeCb({ op: 'ts', id: testId, item })).row().text(t('btn_back'), encodeCb({ op: 'tm' })));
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
    if (err instanceof HttpError && err.status === 404) return respond(ctx, t('quiz_not_found'), moreKb());
    throw err;
  }
  // takrorlash va test bir vaqtda emas: matnli javob qaysi biriga ekanligi aniq bo'lsin
  await clearReviewState(user.telegramId);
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
async function applyEffect(ctx: Context, user: User, st: QuizState, effect: QuizEffect, toast: Toast): Promise<void> {
  const api = ctx.api;
  const chat = ctx.chat!.id;
  switch (effect.t) {
    case 'show': {
      // holat avval saqlanadi: yuborish uzilsa ham keyingi bosish to'g'ri savolga tushadi
      await Promise.all([saveState(user.telegramId, st), toast()]);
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
      await Promise.all([saveState(user.telegramId, st), toast()]);
      const test = await cachedTest(st.test);
      if (test && st.msg) await quiet(api.editMessageReplyMarkup(chat, st.msg, { reply_markup: questionKeyboard(st, flatQuestions(test)[st.idx]) }));
      return;
    }
    case 'end':
    case 'confirm': {
      await Promise.all([saveState(user.telegramId, st), toast()]);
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

/** Javob qabul qilindi: belgilash (oldingi xabar) va keyingi qadam parallel — bir Telegram so'rovi vaqti tejaladi. */
async function answered(ctx: Context, user: User, st: QuizState, r: ReturnType<typeof reduce>, mark: string, toast: Toast): Promise<void> {
  const marking = markPrompt(ctx.api, ctx.chat!.id, st, mark);
  await Promise.all([marking, applyEffect(ctx, user, r.state, r.effect, toast)]);
}

async function onQuizAction(ctx: Context, user: User, cb: Extract<Cb, { att: string }>, toast: Toast): Promise<void> {
  const chat = ctx.chat!.id;
  const [st0, a] = await Promise.all([
    loadState(user.telegramId),
    prisma.attempt.findFirst({ where: { id: cb.att, userId: user.id }, select: { id: true, testId: true, status: true, deadlineAt: true } }),
  ]);
  let st = st0;
  if (!a) return toast(t('quiz_stale'));
  if (a.status !== 'in_progress' || expired(a.deadlineAt)) {
    await toast(t('quiz_finished_toast'));
    if (st?.att === a.id) await finishAndDeliver(ctx.api, chat, user, a.id, { timedOut: a.status === 'in_progress' });
    return;
  }
  if (!st || st.att !== a.id) {
    // eski testning tugmasi, yangi test boshlangan — eskirgan
    if (st) return toast(t('quiz_stale'));
    // holat yo'qolgan (TTL) — urinishdan tiklanadi (javoblar faqat shu holatda o'qiladi)
    const test = await cachedTest(a.testId);
    if (!test || !isBotTest(test)) return toast(t('quiz_stale'));
    const qs = flatQuestions(test);
    const row = await prisma.attempt.findUnique({ where: { id: a.id }, select: { answers: true } });
    const answers = (row?.answers ?? {}) as Record<string, unknown>;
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
      void toast(); // tugma darhol «javob berdi» — saqlash va keyingi savol fonda emas, lekin foydalanuvchi soat belgisini kutmaydi
      if (!(await save(ctx, user, st, q, value))) return;
      return answered(ctx, user, st, r, t('quiz_your_answer', { answer: `<b>${escapeHtml(answerLabel(q.type, value))}</b>` }), toast);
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
      void toast();
      const value = [...st.multi].sort();
      if (!(await save(ctx, user, st, q, value))) return;
      return answered(ctx, user, st, r, t('quiz_your_answer', { answer: `<b>${escapeHtml(answerLabel('multi', value))}</b>` }), toast);
    }
    case 'qs': {
      const r = reduce(st, { type: 'skip', i: cb.i });
      if (r.effect.t === 'stale') return toast(t('quiz_stale'));
      void toast();
      return answered(ctx, user, st, r, `<i>${t('quiz_skipped')}</i>`, toast);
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

/**
 * Faol bot testi joriy savolga MATNLI javob kutyaptimi (short savol, javob berilmagan, muddat o'tmagan).
 * «Bog'lanish» rejimidan ustun turadi (bot.ts ustuvorligi) — faqat shu holatda.
 */
export async function quizAwaitsText(user: Pick<User, 'telegramId'>): Promise<boolean> {
  const st = await loadState(user.telegramId);
  if (!st || st.phase !== 'q' || st.done.includes(st.idx)) return false;
  if (st.dl && expired(new Date(st.dl))) return false;
  const test = await cachedTest(st.test);
  return (test ? flatQuestions(test)[st.idx] : undefined)?.type === 'short';
}

/** Test yoki takrorlash matnli javob kutyapti — keyingi matn o'sha javob. */
export async function awaitsShortAnswer(user: Pick<User, 'telegramId'>): Promise<boolean> {
  return (await quizAwaitsText(user)) || (await reviewAwaitsText(user));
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
    await answered(ctx, user, st, r, t('quiz_your_answer', { answer: `<b>${escapeHtml(value)}</b>` }), async () => undefined);
    return true;
  });
  if (!res.ok) return true; // parallel ishlov — takror xabar
  return res.value;
}

// ── Natijalar, reja ──

async function showResult(ctx: Context, user: User, att: string, toast: Toast): Promise<void> {
  let view: Awaited<ReturnType<typeof getAttempt>>;
  try {
    view = await getAttempt(att, user.id);
  } catch (err) {
    if (err instanceof HttpError && err.status === 404) return toast(t('quiz_stale'));
    if (err instanceof HttpError && err.code === 'abandoned') {
      if (ctx.callbackQuery) return toast(t('quiz_abandoned'), true);
      return void (await ctx.reply(t('quiz_abandoned'), { reply_markup: moreKb() }));
    }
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
  await sendResult(ctx.api, ctx.chat!.id, view, { userId: user.id });
}

async function showReview(ctx: Context, user: User, att: string, page: number, toast: Toast): Promise<void> {
  let view: Awaited<ReturnType<typeof getAttempt>>;
  try {
    view = await getAttempt(att, user.id);
  } catch (err) {
    if (err instanceof HttpError && (err.status === 404 || err.code === 'abandoned')) return toast(t('quiz_stale'));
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
    select: { id: true, kind: true, submittedAt: true, startedAt: true, result: true, test: { select: { title: true, subject: { select: { examCode: true } } } } },
  });
  if (!rows.length) {
    const kb = addHomeButton(new InlineKeyboard().text(t('btn_menu_test'), encodeCb({ op: 'tm' })));
    return void (await ctx.reply(t('results_empty'), { ...HTML, reply_markup: kb }));
  }
  const kb = new InlineKeyboard();
  const passes = await activeExamPasses(user.id);
  const lines = rows.map((r, k) => {
    const res = (r.result ?? {}) as { score?: { total?: number | null; display?: string } };
    // daraja testi natijasi shu imtihon uchun Pro bo'lmasa yopiq (services/access.ts — resultLocked)
    const score = resultLocked(r.kind, examProOf(user, passes, r.test.subject.examCode)) ? t('results_locked') : r.kind === 'practice' && typeof res.score?.total === 'number' ? `${Math.round(res.score.total)}%` : res.score?.display ?? '—';
    kb.text(clip(`${k + 1}. ${r.test.title}`, 40), encodeCb({ op: 'qr', att: r.id })).row();
    return t('results_item', { title: escapeHtml(r.test.title), score: escapeHtml(score), date: shortDate(r.submittedAt ?? r.startedAt) });
  });
  addAppButton(kb, t('btn_stats'), '/stats').text(t('btn_menu_test'), encodeCb({ op: 'tm' })).row();
  addHomeButton(kb);
  await ctx.reply(`${t('results_head')}\n\n${lines.join('\n')}\n\n<i>${t('results_hint')}</i>`, { ...HTML, reply_markup: kb });
}

/** /reja: bugungi vazifalar; mashq va daraja testlari uchun «Botda yechish»; takrorlash bo'lsa — «Takrorlash (N)». */
export async function showPlan(ctx: Context, user: User): Promise<void> {
  const [today, due] = await Promise.all([todayView(user.id), reviewDue(user.id)]);
  if (!today.goals.length) {
    const kb = addAppButton(new InlineKeyboard(), t('btn_choose_goal'), '/onboarding').row();
    if (due > 0) addReviewButton(kb, due).row();
    return void (await ctx.reply(t('plan_no_goal'), { reply_markup: addHomeButton(kb) }));
  }
  const items = today.goals.flatMap((g) => g.items.filter((i) => i.status === 'todo' && !i.locked).map((i) => ({ ...i, subject: g.goal.subjectTitle })));
  const kb = new InlineKeyboard();
  // shaxsiy reja — Pro: tekin foydalanuvchida reja tuzilgan, lekin yopiq — «vazifa yo'q» emas, Pro taklifi
  if (!items.length && today.goals.some((g) => g.locked)) {
    addAppButton(kb, t('btn_premium'), '/pro', 'pro').row();
    if (due > 0) addReviewButton(kb, due).row();
    kb.text(t('btn_more'), encodeCb({ op: 'tm' }));
    return void (await ctx.reply(t('quiz_plan_locked'), { ...HTML, reply_markup: addHomeButton(kb) }));
  }
  if (!items.length) {
    if (due > 0) addReviewButton(kb, due).row();
    kb.text(t('btn_menu_test'), encodeCb({ op: 'tm' }));
    addAppButton(kb, t('btn_open'), '/').row();
    return void (await ctx.reply(t('plan_empty'), { reply_markup: addHomeButton(kb) }));
  }
  // botda yechiladigan testlar — bitta so'rov bilan (har vazifa uchun butun testni o'qimaslik uchun)
  const ids = [...new Set(items.flatMap((i) => (i.testId && (i.kind === 'practice' || i.kind === 'diagnostic') ? [i.testId] : [])))];
  const botable = new Set(ids.length ? (await prisma.test.findMany({ where: botTestWhere({ id: { in: ids } }), select: { id: true } })).map((x) => x.id) : []);
  let inBot = 0;
  for (const i of items) {
    if (!i.testId || !botable.has(i.testId) || (i.kind !== 'practice' && i.kind !== 'diagnostic') || inBot >= 5) continue;
    kb.text(clip(`${t('btn_solve_in_bot')}: ${i.title}`, 56), encodeCb({ op: 'ti', id: i.testId, item: i.id })).row();
    inBot++;
  }
  if (due > 0) addReviewButton(kb, due).row();
  addAppButton(kb, t('btn_open'), '/');
  addHomeButton(kb);
  const list = items.map((i) => t('plan_item', { title: escapeHtml(`${i.subject}: ${i.title}`), minutes: i.minutes })).join('\n');
  await ctx.reply(truncateHtml(`${t('plan_head')}\n\n${list}${inBot ? `\n\n<i>${t('plan_bot_hint')}</i>` : ''}`, MAX_TEXT), { ...HTML, reply_markup: kb });
}

/** /start parametri: test_<id>, result_<id>, dq_<post>_<harf>, tests, plan, results, review, support, markaz. Ishlangan bo'lsa true. */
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
  const dq = /^dq_([A-Za-z0-9]{1,40})_([a-j])$/.exec(payload);
  if (dq) {
    await handleDailyAnswer(ctx, user, dq[1], dq[2]);
    return true;
  }
  switch (payload) {
    case 'tests':
      await showTestMenu(ctx, user);
      return true;
    case 'plan':
      await showPlan(ctx, user);
      return true;
    case 'results':
      await showResults(ctx, user);
      return true;
    case 'review':
      await showReviewStart(ctx, user);
      return true;
    // saytdagi «Qo'llab-quvvatlash» va «Hamkor bo'lish» havolalari
    case 'support':
      await showSupportHome(ctx, user);
      return true;
    case 'markaz':
      await startSupportTopic(ctx, user, 'general', { intro: t('support_center_intro') });
      return true;
  }
  return false;
}

// ── Ro'yxatdan o'tkazish ──

const SUPPORT_OPS = new Set<Cb['op']>(['sh', 'st', 'sl', 'sx', 'sr', 'sc']);

export function setupQuiz(b: Bot): void {
  const priv = b.chatType('private');

  priv.on('callback_query:data', async (ctx, next) => {
    const cb = decodeCb(ctx.callbackQuery.data);
    if (!cb) return next();
    const toast = toaster(ctx);
    try {
      const user = await userOf(ctx.from);
      if (user.isBanned) return void (await toast(t('banned'), true));
      // bog'lanishdan boshqa tugma — foydalanuvchi boshqa bo'limga o'tdi: yozish rejimi o'chadi
      if (!SUPPORT_OPS.has(cb.op)) await clearSupportMode(user.telegramId);
      switch (cb.op) {
        case 'mn':
          await toast();
          return await sendMainMenu(ctx, user);
        case 'sh':
        case 'st':
        case 'sl':
        case 'sx':
        case 'sr':
        case 'sc':
          return await onSupportCallback(ctx, user, cb, toast, () => awaitsShortAnswer(user));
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
        case 'rv':
        case 'rx':
        case 'rq':
        case 'ra':
        case 'rm':
        case 'rr':
        case 'rc':
        case 'rp':
          return await onReviewCallback(ctx, user, cb, toast);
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
      try {
        await stripKeyboard(api, Number(user.telegramId), st.msg);
        const view = await getAttempt(attempt.id, attempt.userId);
        if (view.status === 'submitted') {
          const timedOut = !!attempt.submittedAt && expired(attempt.deadlineAt, attempt.submittedAt.getTime());
          await sendResult(api, Number(user.telegramId), view, { timedOut, userId: attempt.userId });
        }
      } catch (err) {
        if (!isGone(err)) throw err;
        await prisma.user.update({ where: { id: attempt.userId }, data: { botBlocked: true } }).catch(() => undefined);
      }
    })().catch((err) => log.warn({ err, attempt: attempt.id }, 'bot quiz result delivery failed'));
  });
}
