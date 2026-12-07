import { markSpeakingDone } from '../planDone';
import type { Prisma, SpeakingSession } from '@prisma/client';
import {
  tashkentDayStartOf,
  tashkentToday,
  type SpeakingAnswerReq,
  type SpeakingAnswerRes,
  type SpeakingDoneTurn,
  type SpeakingExam,
  type SpeakingHistoryRes,
  type SpeakingImprovement,
  type SpeakingResult,
  type SpeakingSessionView,
  type SpeakingStartRes,
  type SpeakingStatus,
  type SpeakingTurnView,
} from '@marra/shared';
import { prisma } from '../../db';
import { redis } from '../../redis';
import { HttpError, badRequest, notFound } from '../../lib/errors';
import { log } from '../../lib/log';
import { settings } from '../settings';
import { hasExamPro } from '../subscription';
import { track } from '../events';
import { notify } from '../notifications';
import { decodeBase64, storeMedia } from '../media';
import { claudeCost } from './anthropic';
import { monthSpend } from './budget';
import { sttCost } from './stt';
import { aggregateCefrSpeaking, aggregateIeltsSpeaking, gradeCefrSpeaking, gradeIeltsSpeakingSection, type SpeakingItem } from './rubrics';
import {
  EXAMINERS,
  SPEAKING_PARTS,
  buildTurn,
  candidateTurns,
  examinerDeps,
  examinerModel,
  examinerTurns,
  fenceSpeech,
  graderModel,
  makePlan,
  nextSlot,
  part3Move,
  pendingTurn,
  planOf,
  quoteIn,
  sttModelName,
  totalAnswers,
  ttsCost,
  ttsModel,
  wordCount,
  writeReport,
  type CandidateTurn,
  type ExaminerTurn,
  type PlanTurn,
  type ReportRaw,
  type StoredTurn,
} from './examiner';

/**
 * AI Speaking sessiyalari (speaking_sessions): boshlash, javob, baholash, tarix.
 *  - Faqat Pro; Anthropic va OpenAI kalitlari shart; `ai.speakingPerDay` (kuniga) va oylik AI budjeti.
 *  - Bir vaqtda bitta faol sessiya; 2 soat harakatsiz faol sessiya «abandoned».
 *  - Har AI so'rovi xarajati `ai_usage` ga (reviewId = «speaking:<id>») va `costUsd` ga qo'shiladi.
 *  - Javob idempotent: tarmoq xatosidan keyin bir xil `turnId` qayta yuborilsa — joriy holat qaytadi.
 *  - Oxirgi javobdan keyin holat «grading», baho fonda (`gradeSession`); tayyor bo'lgach — bot xabari.
 */

/** Bitta sessiyaning xarajat chegarasi (cheksiz aylanishdan himoya). */
export const SESSION_CAP_USD = 3;
const STALE_ACTIVE_MS = 2 * 3600_000;
const STALE_GRADING_MS = 3 * 60_000;
const USER_AUDIO_MAX = 3 * 1024 * 1024;

const unavailable = (reason: string) => new HttpError(503, 'ai_unavailable', "AI imtihonchi hozircha ishlamayapti. Keyinroq urinib ko'ring", { reason });
const usageId = (sessionId: string) => `speaking:${sessionId}`;

type Usage = { input: number; output: number };
type StoredResult = SpeakingResult & { corrections: { quote: string; fix: string }[] };

// ───────────────────────────── Ko'rinishlar ─────────────────────────────

const audioUrl = (id: string | null) => (id ? `/api/media/${id}` : null);

export function turnView(t: ExaminerTurn): SpeakingTurnView {
  return {
    id: t.id,
    part: t.part,
    n: t.n,
    text: t.text,
    audioUrl: audioUrl(t.audioMediaId),
    prepSec: t.prepSec,
    speakSec: t.speakSec,
    ...(t.images ? { images: t.images } : {}),
    ...(t.questions ? { questions: t.questions } : {}),
    ...(t.table ? { table: t.table } : {}),
    ...(t.cue ? { cue: t.cue } : {}),
    ...(t.notes ? { notes: true } : {}),
    done: false,
  };
}
const closingView = (t: ExaminerTurn): SpeakingDoneTurn => ({ id: t.id, part: t.part, text: t.text, audioUrl: audioUrl(t.audioMediaId), done: true });

/** Transkriptda ko'rsatiladigan savol (salomlashuv va ko'rsatmalarsiz). */
function questionLabel(t: ExaminerTurn): string {
  if (t.cue) return `${t.cue.topic}. You should say: ${t.cue.bullets.join('; ')}`;
  if (t.questions) return t.questions.join(' ');
  if (t.table) return t.table.statement;
  return t.prompt.split('\n')[0];
}

function pairs(turns: StoredTurn[]): { e: ExaminerTurn; c: CandidateTurn }[] {
  const byId = new Map(examinerTurns(turns).map((t) => [t.id, t]));
  return candidateTurns(turns).flatMap((c) => {
    const e = byId.get(c.forTurn);
    return e ? [{ e, c }] : [];
  });
}

export function sessionView(s: SpeakingSession): SpeakingSessionView {
  const turns = (s.turns ?? []) as unknown as StoredTurn[];
  const exam = s.examCode as SpeakingExam;
  const plan = planOf(turns);
  const stored = (s.result ?? null) as StoredResult | null;
  const corrections = stored?.corrections ?? [];
  const closing = examinerTurns(turns).find((t) => t.closing) ?? null;
  const pending = s.status === 'active' ? pendingTurn(turns) : null;
  const answered = candidateTurns(turns).length;
  const followups = examinerTurns(turns).filter((t) => t.slot === 'p1:fu').length;
  let result: SpeakingResult | null = null;
  if (stored) {
    const { corrections: _c, ...rest } = stored;
    result = rest;
  }
  return {
    id: s.id,
    exam,
    status: s.status as SpeakingStatus,
    topic: plan?.topic ?? null,
    createdAt: s.createdAt.toISOString(),
    updatedAt: s.updatedAt.toISOString(),
    parts: SPEAKING_PARTS[exam] ?? SPEAKING_PARTS.ielts,
    progress: { answered, total: Math.max(answered, totalAnswers(exam) + followups) },
    current: pending ? turnView(pending) : null,
    closing: closing ? closingView(closing) : null,
    transcript: pairs(turns).map(({ e, c }) => ({
      part: e.part,
      n: c.n,
      question: questionLabel(e),
      answer: c.text,
      seconds: c.seconds,
      speakSec: e.speakSec,
      marks: c.text ? corrections.filter((m) => quoteIn(m.quote, [c.text])) : [],
    })),
    result,
  };
}

// ───────────────────────────── Yordamchilar ─────────────────────────────

async function own(userId: string, id: string): Promise<SpeakingSession> {
  const s = await prisma.speakingSession.findFirst({ where: { id, userId } });
  if (!s) throw notFound('Imtihon topilmadi');
  return s;
}

/** Kalitlar va AI yoqilganligi (Claude + OpenAI STT/TTS shart). */
function requireAi(): void {
  if (!settings.bool('ai.enabled')) throw unavailable('off');
  if (!settings.str('ai.anthropicKey') || !settings.str('ai.sttKey')) throw unavailable('no_key');
}

async function usedToday(userId: string): Promise<number> {
  return prisma.speakingSession.count({ where: { userId, createdAt: { gte: tashkentDayStartOf(tashkentToday()) } } });
}

async function expireStale(userId: string): Promise<void> {
  await prisma.speakingSession.updateMany({ where: { userId, status: 'active', updatedAt: { lt: new Date(Date.now() - STALE_ACTIVE_MS) } }, data: { status: 'abandoned' } });
}

async function withLock<T>(key: string, ttlSec: number, fn: () => Promise<T>): Promise<T> {
  const ok = await redis().set(key, '1', 'EX', ttlSec, 'NX');
  if (ok !== 'OK') throw new HttpError(409, 'busy', "Oldingi so'rov hali bajarilmoqda");
  try {
    return await fn();
  } finally {
    await redis().del(key);
  }
}

async function recordUsage(userId: string, sessionId: string, o: { model: string; usage?: Usage; sttSeconds?: number; cost: number }): Promise<void> {
  if (o.cost <= 0 && !o.usage) return;
  await prisma.aiUsage.create({
    data: { userId, reviewId: usageId(sessionId), model: o.model, inputTokens: o.usage?.input ?? 0, outputTokens: o.usage?.output ?? 0, sttSeconds: o.sttSeconds ?? 0, costUsd: o.cost },
  });
}

/** Imtihonchi ovozi (TTS) → ochiq media (savol matni, sir emas). Xato bo'lsa — ovozsiz (klient matnni ko'rsatadi). */
async function voice(turn: ExaminerTurn, plan: PlanTurn): Promise<number> {
  try {
    const audio = await examinerDeps().speak(turn.spoken, plan.examiner.voice, plan.exam);
    const m = await storeMedia('audio/mpeg', audio);
    turn.audioMediaId = m.id;
    return ttsCost(ttsModel(), turn.spoken.length);
  } catch (err) {
    log.warn({ err, slot: turn.slot }, 'speaking tts failed');
    return 0;
  }
}

// ───────────────────────────── Boshlash ─────────────────────────────

export async function startSession(userId: string, b: { exam: SpeakingExam; topic?: string }): Promise<SpeakingStartRes> {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  if (!(await hasExamPro(user, b.exam))) throw new HttpError(402, 'pro_required', 'AI Speaking imtihoni — Pro imkoniyati', { exam: b.exam });
  requireAi();
  await expireStale(userId);
  const active = await prisma.speakingSession.findFirst({ where: { userId, status: 'active' }, select: { id: true } });
  if (active) throw new HttpError(409, 'active_session', 'Tugallanmagan imtihoningiz bor', { id: active.id });
  const perDay = settings.num('ai.speakingPerDay');
  if ((await usedToday(userId)) >= perDay) throw new HttpError(429, 'daily_limit', `Bugun ${perDay} ta AI Speaking imtihoni topshirdingiz. Ertaga yana urinib ko'ring`, { perDay });
  if ((await monthSpend()) >= settings.num('ai.monthlyBudgetUsd')) throw unavailable('budget');

  return withLock(`spk:start:${userId}`, 120, async () => {
    // qulf ichida qayta tekshiruv (ikki marta bosilgan «Boshlash»)
    if (await prisma.speakingSession.count({ where: { userId, status: 'active' } })) throw new HttpError(409, 'busy', "Oldingi so'rov hali bajarilmoqda");
    const topic = b.topic?.replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) || null;
    const model = examinerModel();
    let planned: Awaited<ReturnType<typeof makePlan>>;
    try {
      planned = await makePlan(examinerDeps().client(), model, b.exam, topic);
    } catch (err) {
      log.warn({ err }, 'speaking plan failed');
      throw new HttpError(502, 'ai_failed', "AI imtihonchi javob bermadi. Birozdan keyin qayta urinib ko'ring");
    }
    const examiner = EXAMINERS[Math.floor(Math.random() * EXAMINERS.length)];
    const plan: PlanTurn = { id: 'plan', role: 'plan', exam: b.exam, topic, examiner, ...planned.plan, at: new Date().toISOString() };
    const first = buildTurn(plan, b.exam === 'cefr' ? 'c:1' : 'p1:f0:q0', 1);
    const tts = await voice(first, plan);
    const cost = claudeCost(planned.out.model, planned.out.usage) + tts;
    const s = await prisma.speakingSession.create({ data: { userId, examCode: b.exam, turns: [plan, first] as unknown as Prisma.InputJsonValue, costUsd: cost } });
    await recordUsage(userId, s.id, { model: planned.out.model, usage: planned.out.usage, cost });
    track(userId, 'speaking_start', { exam: b.exam, topic: !!topic, cost });
    return { session: sessionView(s), turn: turnView(first) };
  });
}

// ───────────────────────────── Javob ─────────────────────────────

/** Allaqachon qabul qilingan javob (qayta yuborish) — joriy holat. */
function replay(s: SpeakingSession, turnId: string): SpeakingAnswerRes | null {
  const turns = (s.turns ?? []) as unknown as StoredTurn[];
  if (!candidateTurns(turns).some((c) => c.forTurn === turnId)) return null;
  const view = sessionView(s);
  const turn = view.current ?? view.closing;
  if (!turn) throw new HttpError(409, 'not_active', 'Imtihon yakunlangan');
  return { session: view, turn };
}

export async function answerTurn(userId: string, id: string, b: SpeakingAnswerReq): Promise<SpeakingAnswerRes> {
  const first = await own(userId, id);
  const again = replay(first, b.turnId);
  if (again) return again;
  if (first.status !== 'active') throw new HttpError(409, 'not_active', 'Imtihon yakunlangan');

  return withLock(`spk:lock:${id}`, 180, async () => {
    const s = await own(userId, id);
    const again2 = replay(s, b.turnId);
    if (again2) return again2;
    if (s.status !== 'active') throw new HttpError(409, 'not_active', 'Imtihon yakunlangan');
    const turns = (s.turns ?? []) as unknown as StoredTurn[];
    const plan = planOf(turns);
    const pending = pendingTurn(turns);
    if (!plan || !pending || pending.id !== b.turnId) throw new HttpError(409, 'stale_turn', 'Bu savolga javob kutilmayapti', { current: pending?.id ?? null });
    if (s.costUsd >= SESSION_CAP_USD) throw unavailable('session_cap');

    const bytes = decodeBase64(b.data);
    const media = await storeMedia(b.mime, bytes, userId, USER_AUDIO_MAX);
    if (media.kind !== 'audio') throw badRequest('Audio kerak');
    const seconds = Math.round(Math.min(pending.speakSec + 15, Math.max(0, b.seconds)) * 10) / 10;
    const deps = examinerDeps();
    let text: string;
    try {
      text = (await deps.transcribe(bytes, media.mime)).text.trim();
    } catch (err) {
      log.warn({ err, sessionId: id }, 'speaking stt failed');
      throw new HttpError(502, 'stt_failed', "Ovozni matnga o'girib bo'lmadi. Qayta yuboring");
    }
    const sttSeconds = Math.max(1, seconds);
    let cost = sttCost(sttModelName(), sttSeconds);
    const answered = candidateTurns(turns).length;
    const cand: CandidateTurn = { id: `c${answered + 1}`, role: 'candidate', forTurn: pending.id, part: pending.part, n: pending.n, text, audioMediaId: media.id, seconds, at: new Date().toISOString() };
    const next: StoredTurn[] = [...turns, cand];
    const exam = plan.exam;
    const slot = nextSlot(exam, examinerTurns(turns).map((t) => t.slot), wordCount(text));

    // IELTS 3-qism: nomzod aytganiga tayangan savol (xato bo'lsa — rejadagi zaxira savol)
    let move: { ack: string; question: string } | undefined;
    let claude: { model: string; usage: Usage } | null = null;
    if (exam === 'ielts' && slot.startsWith('p3:')) {
      const history = pairs(next)
        .filter(({ e }) => e.part !== '1')
        .map(({ e, c }) => ({ part: e.part, question: e.prompt, answer: c.text }));
      try {
        const out = await part3Move(deps.client(), examinerModel(), plan.ielts!, history, Number(slot.slice(4)));
        claude = { model: out.model, usage: out.usage };
        move = out.result ?? undefined;
        if (!out.result) log.warn({ sessionId: id }, 'speaking part3 move rejected — planned question used');
      } catch (err) {
        log.warn({ err, sessionId: id }, 'speaking part3 move failed — planned question used');
      }
    }
    const turn = buildTurn(plan, slot, answered + 2, move);
    cost += await voice(turn, plan);
    if (claude) cost += claudeCost(claude.model, claude.usage);
    next.push(turn);
    const done = !!turn.closing;
    const updated = await prisma.speakingSession.update({
      where: { id },
      data: { turns: next as unknown as Prisma.InputJsonValue, costUsd: { increment: cost }, status: done ? 'grading' : 'active' },
    });
    await recordUsage(userId, id, { model: claude?.model ?? sttModelName(), usage: claude?.usage, sttSeconds, cost });
    if (done) {
      track(userId, 'speaking_finish', { exam, answers: answered + 1 });
      startGrading(id);
    }
    return { session: sessionView(updated), turn: done ? closingView(turn) : turnView(turn) };
  });
}

// ───────────────────────────── Baholash ─────────────────────────────

/** Fonda ketayotgan baholashlar (testlar kutishi uchun). */
export const gradingJobs = new Map<string, Promise<void>>();

export function startGrading(id: string): Promise<void> {
  const cur = gradingJobs.get(id);
  if (cur) return cur;
  const p = gradeSession(id).finally(() => gradingJobs.delete(id));
  gradingJobs.set(id, p);
  return p;
}

/** Uchta ustuvor yaxshilash: hisobotdan (iqtiboslar transkriptda tekshiriladi), yetmasa rubrika maslahatlaridan. */
function improvementsOf(rep: ReportRaw | null, tips: string[], texts: string[]): SpeakingImprovement[] {
  const out: SpeakingImprovement[] = (rep?.improvements ?? []).slice(0, 3).map((i) => ({
    title: i.title.trim(),
    why: i.why.trim(),
    examples: i.examples.filter((x) => quoteIn(x.quote, texts) && x.fix.trim()).slice(0, 2).map((x) => ({ quote: x.quote.trim(), fix: x.fix.trim() })),
  }));
  for (const t of tips) {
    if (out.length >= 3) break;
    out.push({ title: t.trim(), why: '', examples: [] });
  }
  return out;
}

export function buildResult(exam: SpeakingExam, agg: ReturnType<typeof aggregateIeltsSpeaking> | ReturnType<typeof aggregateCefrSpeaking>, rep: ReportRaw | null, texts: string[]): StoredResult {
  const cefr = exam === 'cefr';
  const score = cefr ? Number(agg.scaled ?? agg.band ?? 0) : Number(agg.band ?? 0);
  const errors = (agg.errors ?? []).filter((e) => quoteIn(e.quote, texts) && e.fix.trim());
  const improvements = improvementsOf(rep, agg.tips ?? [], texts);
  const corrections = [...errors, ...improvements.flatMap((i) => i.examples)].filter((m, i, a) => a.findIndex((x) => x.quote.toLowerCase() === m.quote.toLowerCase()) === i);
  return {
    exam,
    score,
    display: cefr ? `${Math.round(score)} / 75` : score.toFixed(1),
    level: cefr ? (agg.level ?? null) : null,
    raw: cefr ? (agg.raw ?? null) : null,
    max: cefr ? (agg.max ?? null) : null,
    criteria: agg.parts.map((p) => ({ key: p.key, label: p.label, score: p.score, max: p.max, feedback: p.feedback })),
    summary: agg.summary,
    strengths: (rep?.strengths ?? []).map((s) => s.trim()).filter(Boolean).slice(0, 4),
    improvements,
    vocabulary: (rep?.vocabulary ?? []).filter((v) => v.phrase.trim()).slice(0, 8),
    pronunciation: (rep?.pronunciation ?? []).map((s) => s.trim()).filter(Boolean).slice(0, 3),
    pronunciationEstimated: true,
    tips: (agg.tips ?? []).slice(0, 3),
    gradedAt: new Date().toISOString(),
    corrections,
  };
}

/** Nomzod umuman gapirmagan bo'lsa — Claude'siz 0. */
function emptyResult(exam: SpeakingExam, parts: string[]): StoredResult {
  const none = { score: 0, feedback: '' };
  const summary = "Javoblaringizda nutq aniqlanmadi, shuning uchun baho 0. Mikrofon ishlayotganini tekshirib, qayta topshiring.";
  const tips = ['Mikrofonni tekshiring', 'Savolga kamida 20–30 soniya javob bering', "Fikringizni misol bilan kengaytiring"];
  const agg =
    exam === 'cefr'
      ? aggregateCefrSpeaking({ blocks: { p11: none, p12: none, p2: none, p3: none }, summary, tips, errors: [] }, parts)
      : aggregateIeltsSpeaking({ criteria: { fluency: none, lexical: none, grammar: none, pronunciationEstimate: none }, summary, tips, errors: [] });
  return buildResult(exam, agg, null, []);
}

export async function gradeSession(id: string): Promise<void> {
  const s = await prisma.speakingSession.findUnique({ where: { id } });
  if (!s || s.status !== 'grading') return;
  const exam = s.examCode as SpeakingExam;
  const turns = (s.turns ?? []) as unknown as StoredTurn[];
  const answered = pairs(turns);
  const texts = answered.map(({ c }) => c.text);
  try {
    let result: StoredResult;
    let cost = 0;
    let model = graderModel();
    const usage = { input: 0, output: 0 };
    if (texts.every((t) => !t.trim())) result = emptyResult(exam, answered.map(({ e }) => e.part));
    else {
      // nomzod nutqi va savollar teg ichida — teglardan «chiqib» ko'rsatma bera olmasin
      const items: SpeakingItem[] = answered.map(({ e, c }) => ({ part: e.part, prompt: fenceSpeech(e.prompt, 2000), transcript: fenceSpeech(c.text), seconds: c.seconds, speakSec: e.speakSec }));
      const client = examinerDeps().client();
      const reportItems = answered.map(({ e, c }) => ({ part: e.part, question: questionLabel(e), answer: c.text, seconds: c.seconds }));
      const [rub, rep] = await Promise.all([
        exam === 'cefr' ? gradeCefrSpeaking(client, model, { items }) : gradeIeltsSpeakingSection(client, model, { items }),
        writeReport(client, model, exam, reportItems).catch((err) => {
          log.warn({ err, sessionId: id }, 'speaking report failed');
          return null;
        }),
      ]);
      model = rub.model;
      usage.input = rub.usage.input + (rep?.usage.input ?? 0);
      usage.output = rub.usage.output + (rep?.usage.output ?? 0);
      cost = claudeCost(rub.model, rub.usage) + (rep ? claudeCost(rep.model, rep.usage) : 0);
      const agg = exam === 'cefr' ? aggregateCefrSpeaking(rub.result as Parameters<typeof aggregateCefrSpeaking>[0], items.map((i) => i.part)) : aggregateIeltsSpeaking(rub.result as Parameters<typeof aggregateIeltsSpeaking>[0]);
      result = buildResult(exam, agg, rep?.result ?? null, texts);
    }
    const upd = await prisma.speakingSession.updateMany({ where: { id, status: 'grading' }, data: { status: 'done', result: result as unknown as Prisma.InputJsonValue, costUsd: { increment: cost } } });
    if (!upd.count) return;
    // rejadagi bugungi speaking topshirig'i bajarildi
    await markSpeakingDone(s.userId, exam).catch(() => undefined);
    await recordUsage(s.userId, id, { model, usage, cost });
    track(s.userId, 'speaking_graded', { exam, score: result.score, cost });
    await notify({
      userId: s.userId,
      kind: 'ai_review',
      text: 'ai_ready',
      params: { title: exam === 'cefr' ? 'CEFR Speaking (AI imtihonchi)' : 'IELTS Speaking (AI imtihonchi)', band: result.display },
      openApp: { label: 'btn_result', startParam: `speaking_${id}` },
    }).catch(() => undefined);
  } catch (err) {
    log.warn({ err, sessionId: id }, 'speaking grading failed');
    await prisma.speakingSession.updateMany({ where: { id, status: 'grading' }, data: { status: 'failed' } });
  }
}

/** Baholash xato bo'lgan yoki osilib qolgan (jarayon qayta ishga tushgan) sessiyani qayta baholash. */
export async function regradeSession(userId: string, id: string): Promise<SpeakingSessionView> {
  const s = await own(userId, id);
  const stuck = s.status === 'grading' && !gradingJobs.has(id) && s.updatedAt.getTime() < Date.now() - STALE_GRADING_MS;
  if (s.status !== 'failed' && !stuck) throw new HttpError(409, 'not_failed', s.status === 'grading' ? 'Baholanmoqda — biroz kuting' : 'Qayta baholash shart emas');
  requireAi();
  await prisma.speakingSession.update({ where: { id }, data: { status: 'grading' } });
  void startGrading(id);
  return sessionView(await own(userId, id));
}

// ───────────────────────────── Ko'rish, tarix, tashlab ketish ─────────────────────────────

export async function getSession(userId: string, id: string): Promise<SpeakingSessionView> {
  const s = await own(userId, id);
  if (s.status === 'active' && s.updatedAt.getTime() < Date.now() - STALE_ACTIVE_MS) return sessionView(await prisma.speakingSession.update({ where: { id }, data: { status: 'abandoned' } }));
  return sessionView(s);
}

export async function listSessions(userId: string): Promise<SpeakingHistoryRes> {
  await expireStale(userId);
  const rows = await prisma.speakingSession.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 30, select: { id: true, examCode: true, status: true, createdAt: true, result: true } });
  return {
    items: rows.map((r) => {
      const res = r.result as StoredResult | null;
      return { id: r.id, exam: r.examCode as SpeakingExam, status: r.status as SpeakingStatus, createdAt: r.createdAt.toISOString(), display: res?.display ?? null, level: res?.level ?? null };
    }),
    perDay: settings.num('ai.speakingPerDay'),
    usedToday: await usedToday(userId),
    activeId: rows.find((r) => r.status === 'active')?.id ?? null,
  };
}

export async function abandonSession(userId: string, id: string): Promise<SpeakingSessionView> {
  const s = await own(userId, id);
  if (s.status === 'abandoned') return sessionView(s);
  if (s.status !== 'active') throw new HttpError(409, 'not_active', 'Imtihon yakunlangan');
  const upd = await prisma.speakingSession.update({ where: { id }, data: { status: 'abandoned' } });
  track(userId, 'speaking_abandon', { exam: s.examCode, answers: candidateTurns((s.turns ?? []) as unknown as StoredTurn[]).length });
  return sessionView(upd);
}
