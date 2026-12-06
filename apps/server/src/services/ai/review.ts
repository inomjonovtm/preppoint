import type { Prisma } from '@prisma/client';
import { prisma } from '../../db';
import { log } from '../../lib/log';
import { settings } from '../settings';
import { computeResult, loadTest, onAttemptSubmitted } from '../attempts';
import { notify } from '../notifications';
import { track } from '../events';
import { anthropicClient, claudeCost, gradeSpeaking, gradeWriting } from './anthropic';
import { canSpend } from './budget';
import { sttCost, transcribe } from './stt';

/**
 * IELTS Writing / Speaking AI baholash navbati.
 *  Yakunlashda (onAttemptSubmitted): har bir javob berilgan writing/speaking savoliga `ai_reviews` qatori —
 *  ruxsat bo'lsa `queued`, aks holda `unavailable` + sabab (free | off | no_key | daily | budget).
 *  Worker (`processQueuedReviews`) navbatni oladi, baholaydi, xarajatni `ai_usage` ga yozadi, urinish natijasini
 *  (IELTS bandlari) qayta hisoblaydi va botda xabar beradi.
 */

type Usage = { input: number; output: number };
export interface Graders {
  writing: (i: { task: 1 | 2; prompt: string; text: string; variant: string | null }) => Promise<{ result: unknown; usage: Usage; model: string }>;
  speaking: (i: { prompts: string[]; transcript: string; seconds: number }) => Promise<{ result: unknown; usage: Usage; model: string }>;
  transcribe: (audio: Buffer, mime: string) => Promise<{ text: string; seconds?: number }>;
}

export function defaultGraders(): Graders {
  const model = () => settings.str('ai.model') || 'claude-opus-5-5';
  return {
    writing: (i) => gradeWriting(anthropicClient(settings.str('ai.anthropicKey')), model(), i),
    speaking: (i) => gradeSpeaking(anthropicClient(settings.str('ai.anthropicKey')), model(), i),
    transcribe: (audio, mime) => transcribe(settings.str('ai.sttKey'), settings.str('ai.sttModel') || 'gpt-4o-mini-transcribe', audio, mime),
  };
}

/** Speaking javobi: yozilgan audio (media id) va davomiyligi. */
export interface SpeakingAnswer {
  mediaId: string;
  seconds: number;
}
const isSpeakingAnswer = (v: unknown): v is SpeakingAnswer => !!v && typeof v === 'object' && typeof (v as SpeakingAnswer).mediaId === 'string';

onAttemptSubmitted(async (attempt, test, isPro) => {
  const answers = (attempt.answers ?? {}) as Record<string, unknown>;
  for (const s of test.sections)
    for (const q of s.questions) {
      if (q.type !== 'writing' && q.type !== 'speaking') continue;
      const a = answers[q.id];
      const given = q.type === 'writing' ? typeof a === 'string' && a.trim().length > 0 : isSpeakingAnswer(a);
      if (!given) continue;
      const check = await canSpend(attempt.userId, isPro, q.type);
      await prisma.aiReview.upsert({
        where: { attemptId_questionId: { attemptId: attempt.id, questionId: q.id } },
        create: { attemptId: attempt.id, questionId: q.id, kind: q.type, status: check === 'ok' ? 'queued' : 'unavailable', reason: check === 'ok' ? null : check, audioMediaId: isSpeakingAnswer(a) ? a.mediaId : null },
        update: {},
      });
    }
});

/** IELTS bandlarini urinish natijasiga qo'shadi (Writing/Speaking bo'limi). */
async function refreshAttemptResult(attemptId: string): Promise<void> {
  const a = await prisma.attempt.findUnique({ where: { id: attemptId } });
  if (!a || a.status !== 'submitted') return;
  const t = await loadTest(a.testId);
  if (!t) return;
  const done = await prisma.aiReview.findMany({ where: { attemptId, status: 'done' } });
  const bands = Object.fromEntries(done.map((r) => [r.questionId, Number((r.result as { band?: number } | null)?.band ?? 0)]));
  const result = computeResult(t, (a.answers ?? {}) as Record<string, unknown>, bands);
  await prisma.attempt.update({ where: { id: attemptId }, data: { result: result as unknown as Prisma.InputJsonValue } });
}

export async function processQueuedReviews(graders: Graders = defaultGraders(), limit = 5): Promise<number> {
  const queue = await prisma.aiReview.findMany({ where: { status: 'queued' }, orderBy: { createdAt: 'asc' }, take: limit, include: { attempt: true } });
  let handled = 0;
  for (const r of queue) {
    // band qilish: parallel worker bir xil baholashni ikki marta to'lamasin
    const claim = await prisma.aiReview.updateMany({ where: { id: r.id, status: 'queued' }, data: { status: 'running' } });
    if (!claim.count) continue;
    handled++;
    try {
      const q = await prisma.question.findUniqueOrThrow({ where: { id: r.questionId }, include: { section: { include: { test: true } } } });
      const answer = ((r.attempt.answers ?? {}) as Record<string, unknown>)[q.id];
      let out: { result: unknown; usage: Usage; model: string };
      let transcript: string | null = null;
      let stt = 0;
      let sttSeconds = 0;
      if (r.kind === 'writing') {
        const task = Number((q.options as { task?: unknown } | null)?.task) === 1 ? 1 : 2;
        out = await graders.writing({ task, prompt: q.prompt, text: String(answer ?? ''), variant: q.section.test.variant });
      } else {
        if (!isSpeakingAnswer(answer)) throw new Error('speaking answer missing');
        const media = await prisma.media.findUniqueOrThrow({ where: { id: answer.mediaId } });
        // faqat foydalanuvchining o'zi yozgan audio (begona yoki savol audiosini baholatib bo'lmaydi)
        if (media.ownerId !== r.attempt.userId) throw new Error('speaking media is not owned by the user');
        sttSeconds = Math.min(900, Math.max(1, answer.seconds));
        const tr = await graders.transcribe(Buffer.from(media.bytes), media.mime);
        transcript = tr.text;
        stt = sttCost(settings.str('ai.sttModel') || 'gpt-4o-mini-transcribe', tr.seconds ?? sttSeconds);
        out = await graders.speaking({ prompts: [q.prompt], transcript: tr.text || '(no speech detected)', seconds: tr.seconds ?? sttSeconds });
      }
      const cost = claudeCost(out.model, out.usage) + stt;
      await prisma.$transaction([
        prisma.aiReview.update({ where: { id: r.id }, data: { status: 'done', result: out.result as Prisma.InputJsonValue, transcript, costUsd: cost } }),
        prisma.aiUsage.create({ data: { userId: r.attempt.userId, reviewId: r.id, model: out.model, inputTokens: out.usage.input, outputTokens: out.usage.output, sttSeconds, costUsd: cost } }),
      ]);
      await refreshAttemptResult(r.attemptId);
      const band = Number((out.result as { band?: number }).band ?? 0).toFixed(1);
      track(r.attempt.userId, 'ai_review', { kind: r.kind, band, cost });
      await notify({ userId: r.attempt.userId, kind: 'ai_review', text: 'ai_ready', params: { title: `IELTS ${r.kind === 'writing' ? 'Writing' : 'Speaking'}`, band }, openApp: { label: 'btn_result', startParam: `result_${r.attemptId}` } }).catch(() => undefined);
    } catch (err) {
      log.warn({ err, reviewId: r.id }, 'ai review failed');
      await prisma.aiReview.update({ where: { id: r.id }, data: { status: 'failed' } });
    }
  }
  return handled;
}
