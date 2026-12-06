import type { Prisma } from '@prisma/client';
import { prisma } from '../../db';
import { log } from '../../lib/log';
import { settings } from '../settings';
import { computeResult, loadTest, onAttemptSubmitted, type AiSkillScore, type FullTest } from '../attempts';
import { formatOf, takenSectionIds, type ExamProgress } from '../examFlow';
import { notify } from '../notifications';
import { track } from '../events';
import { anthropicClient, claudeCost, gradeSpeaking, gradeWriting } from './anthropic';
import {
  aggregateCefrSpeaking,
  aggregateCefrWriting,
  aggregateIeltsSpeaking,
  cefrSpeakingPart,
  cefrTaskOf,
  gradeCefrSpeaking,
  gradeCefrWriting,
  gradeIeltsSpeakingSection,
  gradeMilliyEssay,
  gradeMilliyWritten,
  aggregateMilliyEssay,
  aggregateMilliyWritten,
  milliyRubricOf,
  type CefrSpeakingRaw,
  type CefrWritingRaw,
  type IeltsSpeakingRaw,
  type MilliyEssayInput,
  type MilliyEssayRaw,
  type MilliyRubric,
  type MilliyWrittenInput,
  type MilliyWrittenRaw,
  type SpeakingItem,
  type WritingItem,
} from './rubrics';
import { canSpend } from './budget';
import { sttCost, transcribe } from './stt';

/**
 * Writing / Speaking AI baholash navbati.
 *  Yakunlashda (onAttemptSubmitted) — `ai_reviews` qatorlari, ruxsat bo'lsa `queued`, aks holda `unavailable` + sabab
 *  (free | off | no_key | daily | budget):
 *   - scope «question» — bitta savol (IELTS Writing har vazifa; standard IELTS Speaking har savol — avvalgidek);
 *   - scope «skill» — ko'nikma bo'yicha yaxlit, bitta imtihonchi kabi (questionId = «skill:writing» / «skill:speaking»):
 *     CEFR Writing (cefr_writing), CEFR Speaking (cefr_speaking), ketma-ket IELTS Speaking (ielts_speaking).
 *  Milliy sertifikat yozma savollari (scope «question») IELTS baholovchisiga emas, Milliy rubrikalariga boradi:
 *  ona tili / rus tili inshosi — milliy_essay, qolganlari (kimyo, biologiya masalalari) — milliy_written
 *  (qoida: rubrics.ts → milliyRubricOf). Rubrika navbatga qo'yilganda `ai_reviews.rubric` ga yoziladi.
 *  Worker (`processQueuedReviews`) navbatni oladi, baholaydi, xarajatni `ai_usage` ga yozadi, urinish natijasini qayta
 *  hisoblaydi va botda xabar beradi.
 */

type Usage = { input: number; output: number };
type Out<T = unknown> = { result: T; usage: Usage; model: string };
export interface Graders {
  writing: (i: { task: 1 | 2; prompt: string; text: string; variant: string | null }) => Promise<Out>;
  speaking: (i: { prompts: string[]; transcript: string; seconds: number }) => Promise<Out>;
  transcribe: (audio: Buffer, mime: string) => Promise<{ text: string; seconds?: number }>;
  /** Yaxlit baholovchilar (ko'nikma bo'yicha). Yo'q bo'lsa — shu turdagi baho «failed». */
  ieltsSpeakingSection?: (i: { items: SpeakingItem[] }) => Promise<Out<IeltsSpeakingRaw>>;
  cefrSpeaking?: (i: { items: SpeakingItem[] }) => Promise<Out<CefrSpeakingRaw>>;
  cefrWriting?: (i: { items: WritingItem[] }) => Promise<Out<CefrWritingRaw>>;
  /** Milliy sertifikat yozma topshiriqlari (savol bo'yicha). */
  milliyWritten?: (i: MilliyWrittenInput) => Promise<Out<MilliyWrittenRaw>>;
  milliyEssay?: (i: MilliyEssayInput) => Promise<Out<MilliyEssayRaw>>;
}

const sttModel = () => settings.str('ai.sttModel') || 'gpt-4o-mini-transcribe';

export function defaultGraders(): Graders {
  const model = () => settings.str('ai.model') || 'claude-opus-5-5';
  const client = () => anthropicClient(settings.str('ai.anthropicKey'));
  return {
    writing: (i) => gradeWriting(client(), model(), i),
    speaking: (i) => gradeSpeaking(client(), model(), i),
    transcribe: (audio, mime) => transcribe(settings.str('ai.sttKey'), sttModel(), audio, mime),
    ieltsSpeakingSection: (i) => gradeIeltsSpeakingSection(client(), model(), i),
    cefrSpeaking: (i) => gradeCefrSpeaking(client(), model(), i),
    cefrWriting: (i) => gradeCefrWriting(client(), model(), i),
    milliyWritten: (i) => gradeMilliyWritten(client(), model(), i),
    milliyEssay: (i) => gradeMilliyEssay(client(), model(), i),
  };
}

/** Speaking javobi: yozilgan audio (media id) va davomiyligi. */
export interface SpeakingAnswer {
  mediaId: string;
  seconds: number;
}
const isSpeakingAnswer = (v: unknown): v is SpeakingAnswer => !!v && typeof v === 'object' && typeof (v as SpeakingAnswer).mediaId === 'string';
const isWritten = (v: unknown) => typeof v === 'string' && v.trim().length > 0;

type Rubric = 'ielts_speaking' | 'cefr_speaking' | 'cefr_writing';
type FullQuestion = FullTest['sections'][number]['questions'][number];

/** Qaysi savollar alohida, qaysilari ko'nikma bo'yicha yaxlit baholanadi (adaptiv testda — faqat tanlangan yo'l). */
export function reviewPlan(test: FullTest, progress: unknown): { perQuestion: FullQuestion[]; skills: { skill: 'writing' | 'speaking'; rubric: Rubric; questions: FullQuestion[] }[] } {
  const exam = test.subject.examCode;
  const format = formatOf(test);
  const taken = takenSectionIds(format === 'standard' ? null : ((progress ?? null) as ExamProgress | null));
  const qs = test.sections.filter((s) => !taken || taken.has(s.id)).flatMap((s) => s.questions);
  const writing = qs.filter((q) => q.type === 'writing');
  const speaking = qs.filter((q) => q.type === 'speaking');
  const skills: { skill: 'writing' | 'speaking'; rubric: Rubric; questions: FullQuestion[] }[] = [];
  const perQuestion: FullQuestion[] = [];
  if (exam === 'cefr' && writing.length) skills.push({ skill: 'writing', rubric: 'cefr_writing', questions: writing });
  else perQuestion.push(...writing);
  if (exam === 'cefr' && speaking.length) skills.push({ skill: 'speaking', rubric: 'cefr_speaking', questions: speaking });
  else if (exam === 'ielts' && format !== 'standard' && speaking.length) skills.push({ skill: 'speaking', rubric: 'ielts_speaking', questions: speaking });
  else perQuestion.push(...speaking);
  return { perQuestion, skills };
}

export const skillQuestionId = (skill: 'writing' | 'speaking') => `skill:${skill}`;

/** Milliy yozma savoli rubrikasi (boshqa imtihon yoki tur — null). */
const milliyRubric = (test: { subject: { examCode: string; slug: string } }, q: { type: string; options: unknown }): MilliyRubric | null =>
  test.subject.examCode === 'milliy' && q.type === 'writing' ? milliyRubricOf(test.subject.slug, q.options) : null;

onAttemptSubmitted(async (attempt, test, isPro) => {
  const answers = (attempt.answers ?? {}) as Record<string, unknown>;
  const plan = reviewPlan(test, attempt.progress);
  for (const q of plan.perQuestion) {
    const a = answers[q.id];
    const given = q.type === 'writing' ? isWritten(a) : isSpeakingAnswer(a);
    if (!given) continue;
    const check = await canSpend(attempt.userId, isPro, q.type as 'writing' | 'speaking');
    await prisma.aiReview.upsert({
      where: { attemptId_questionId: { attemptId: attempt.id, questionId: q.id } },
      create: { attemptId: attempt.id, questionId: q.id, kind: q.type, rubric: milliyRubric(test, q), status: check === 'ok' ? 'queued' : 'unavailable', reason: check === 'ok' ? null : check, audioMediaId: isSpeakingAnswer(a) ? a.mediaId : null },
      update: {},
    });
  }
  for (const g of plan.skills) {
    const given = g.questions.some((q) => (g.skill === 'writing' ? isWritten(answers[q.id]) : isSpeakingAnswer(answers[q.id])));
    if (!given) continue;
    const check = await canSpend(attempt.userId, isPro, g.skill);
    await prisma.aiReview.upsert({
      where: { attemptId_questionId: { attemptId: attempt.id, questionId: skillQuestionId(g.skill) } },
      create: { attemptId: attempt.id, questionId: skillQuestionId(g.skill), kind: g.skill, scope: 'skill', rubric: g.rubric, status: check === 'ok' ? 'queued' : 'unavailable', reason: check === 'ok' ? null : check },
      update: {},
    });
  }
});

/** Bajarilgan AI baholarini urinish natijasiga qo'shadi (savol bandlari va ko'nikma ballari). */
async function refreshAttemptResult(attemptId: string): Promise<void> {
  const a = await prisma.attempt.findUnique({ where: { id: attemptId } });
  if (!a || a.status !== 'submitted') return;
  const t = await loadTest(a.testId);
  if (!t) return;
  const done = await prisma.aiReview.findMany({ where: { attemptId, status: 'done' } });
  const bands = Object.fromEntries(done.filter((r) => r.scope !== 'skill').map((r) => [r.questionId, Number((r.result as { band?: number } | null)?.band ?? 0)]));
  const aiSkills: Partial<Record<'writing' | 'speaking', AiSkillScore>> = {};
  for (const r of done.filter((x) => x.scope === 'skill')) {
    const res = (r.result ?? {}) as { band?: number; raw?: number | null; max?: number | null };
    if (typeof res.band === 'number') aiSkills[r.kind as 'writing' | 'speaking'] = { score: res.band, raw: res.raw ?? null, max: res.max ?? null };
  }
  const result = computeResult(t, (a.answers ?? {}) as Record<string, unknown>, bands, { progress: a.progress, aiSkills });
  await prisma.attempt.update({ where: { id: attemptId }, data: { result: result as unknown as Prisma.InputJsonValue } });
}

/** Milliy yozma savoli: rubrika bo'yicha baholash, server qoidalari (clamp, insho qoidalari) — rubrics.ts. */
async function gradeMilliy(rubric: MilliyRubric, q: { prompt: string; explanation: string | null; points: number }, subject: { slug: string; title: string }, text: string, graders: Graders): Promise<{ out: Out; result: Record<string, unknown> }> {
  if (rubric === 'milliy_essay') {
    if (!graders.milliyEssay) throw new Error('milliyEssay grader missing');
    const out = await graders.milliyEssay({ language: subject.slug === 'rus-tili' ? 'ru' : 'uz', prompt: q.prompt, text });
    return { out, result: aggregateMilliyEssay(out.result, { subject: subject.slug, text, points: q.points }) };
  }
  if (!graders.milliyWritten) throw new Error('milliyWritten grader missing');
  const out = await graders.milliyWritten({ subject: subject.title, prompt: q.prompt, solution: q.explanation, maxPoints: q.points, text });
  const result = aggregateMilliyWritten(out.result, q.points);
  if (result.adjusted) log.info({ points: result.points, model: out.result.points }, 'milliy_written: AI javobi serverda tuzatildi');
  return { out, result };
}

type QueuedRow = { id: string; kind: string; rubric: string | null; attemptId: string; attempt: { testId: string; userId: string; answers: Prisma.JsonValue; progress: Prisma.JsonValue } };

/** Ko'nikma bo'yicha yaxlit baholash: savollar tartibida (Speaking — har audio matnga o'giriladi), bitta so'rov. */
async function gradeSkill(r: QueuedRow, graders: Graders): Promise<{ out: Out; result: Record<string, unknown>; transcript: string | null; stt: number; sttSeconds: number }> {
  const t = await loadTest(r.attempt.testId);
  if (!t) throw new Error('test missing');
  const answers = (r.attempt.answers ?? {}) as Record<string, unknown>;
  const group = reviewPlan(t, r.attempt.progress).skills.find((g) => g.skill === r.kind);
  if (!group) throw new Error('skill group missing');
  if (r.rubric === 'cefr_writing') {
    if (!graders.cefrWriting) throw new Error('cefrWriting grader missing');
    const items: WritingItem[] = group.questions.map((q, i) => ({ task: cefrTaskOf((q.options as { task?: unknown } | null)?.task, i), prompt: q.prompt, text: isWritten(answers[q.id]) ? String(answers[q.id]) : '' }));
    const out = await graders.cefrWriting({ items });
    return { out, result: aggregateCefrWriting(out.result, items), transcript: null, stt: 0, sttSeconds: 0 };
  }
  // Speaking: har javob audiosi matnga
  const items: SpeakingItem[] = [];
  let stt = 0;
  let sttSeconds = 0;
  for (const [i, q] of group.questions.entries()) {
    const o = (q.options ?? {}) as { part?: unknown; speakSec?: unknown };
    const part = r.rubric === 'cefr_speaking' ? cefrSpeakingPart(o.part, i) : typeof o.part === 'string' && o.part.trim() ? o.part.trim() : (/^\s*part\s*([123])/i.exec(q.prompt)?.[1] ?? '1');
    const a = answers[q.id];
    let text = '';
    let seconds = 0;
    if (isSpeakingAnswer(a)) {
      const media = await prisma.media.findUniqueOrThrow({ where: { id: a.mediaId } });
      // faqat foydalanuvchining o'zi yozgan audio (begona yoki savol audiosini baholatib bo'lmaydi)
      if (media.ownerId !== r.attempt.userId) throw new Error('speaking media is not owned by the user');
      const tr = await graders.transcribe(Buffer.from(media.bytes), media.mime);
      seconds = Math.min(900, Math.max(1, tr.seconds ?? a.seconds));
      text = tr.text;
      sttSeconds += seconds;
      stt += sttCost(sttModel(), seconds);
    }
    items.push({ part, prompt: q.prompt, transcript: text, seconds, speakSec: typeof o.speakSec === 'number' ? o.speakSec : undefined });
  }
  const transcript = items.map((it, i) => `${i + 1}. [${it.part}] ${it.transcript.trim() || '—'}`).join('\n');
  if (r.rubric === 'cefr_speaking') {
    if (!graders.cefrSpeaking) throw new Error('cefrSpeaking grader missing');
    const out = await graders.cefrSpeaking({ items });
    return { out, result: aggregateCefrSpeaking(out.result, items.map((x) => x.part)), transcript, stt, sttSeconds };
  }
  if (!graders.ieltsSpeakingSection) throw new Error('ieltsSpeakingSection grader missing');
  const out = await graders.ieltsSpeakingSection({ items });
  return { out, result: aggregateIeltsSpeaking(out.result), transcript, stt, sttSeconds };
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
      let out: Out;
      let result: unknown;
      let transcript: string | null = null;
      let stt = 0;
      let sttSeconds = 0;
      let rubric: string | null = r.rubric;
      if (r.scope === 'skill') {
        const g = await gradeSkill(r, graders);
        out = g.out;
        result = g.result;
        transcript = g.transcript;
        stt = g.stt;
        sttSeconds = g.sttSeconds;
      } else {
        const q = await prisma.question.findUniqueOrThrow({ where: { id: r.questionId }, include: { section: { include: { test: { include: { subject: true } } } } } });
        const answer = ((r.attempt.answers ?? {}) as Record<string, unknown>)[q.id];
        const milliy = r.kind === 'writing' ? milliyRubric(q.section.test, q) : null;
        if (milliy) {
          const m = await gradeMilliy(milliy, q, q.section.test.subject, String(answer ?? ''), graders);
          rubric = milliy;
          out = m.out;
          result = m.result;
        } else if (r.kind === 'writing') {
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
          stt = sttCost(sttModel(), tr.seconds ?? sttSeconds);
          out = await graders.speaking({ prompts: [q.prompt], transcript: tr.text || '(no speech detected)', seconds: tr.seconds ?? sttSeconds });
        }
        if (!milliy) result = out.result;
      }
      const cost = claudeCost(out.model, out.usage) + stt;
      await prisma.$transaction([
        prisma.aiReview.update({ where: { id: r.id }, data: { status: 'done', result: result as Prisma.InputJsonValue, transcript, costUsd: cost, rubric } }),
        prisma.aiUsage.create({ data: { userId: r.attempt.userId, reviewId: r.id, model: out.model, inputTokens: out.usage.input, outputTokens: out.usage.output, sttSeconds, costUsd: cost } }),
      ]);
      await refreshAttemptResult(r.attemptId);
      const res = result as { band?: number; scaled?: number | null; raw?: number | null; max?: number | null };
      let label: string;
      let band: string;
      if (rubric === 'milliy_written' || rubric === 'milliy_essay') {
        label = rubric === 'milliy_essay' ? 'Milliy sertifikat · insho' : 'Milliy sertifikat · yozma ish';
        band = `${Math.round(Number(res.raw ?? 0) * 10) / 10}/${res.max ?? 0}`;
      } else {
        const exam = rubric?.startsWith('cefr') ? 'CEFR' : 'IELTS';
        label = `${exam} ${r.kind === 'writing' ? 'Writing' : 'Speaking'}`;
        band = exam === 'CEFR' ? `${Math.round(Number(res.scaled ?? res.band ?? 0))}/75` : Number(res.band ?? 0).toFixed(1);
      }
      track(r.attempt.userId, 'ai_review', { kind: r.kind, rubric, band, cost });
      await notify({ userId: r.attempt.userId, kind: 'ai_review', text: 'ai_ready', params: { title: label, band }, openApp: { label: 'btn_result', startParam: `result_${r.attemptId}` } }).catch(() => undefined);
    } catch (err) {
      log.warn({ err, reviewId: r.id }, 'ai review failed');
      await prisma.aiReview.update({ where: { id: r.id }, data: { status: 'failed' } });
    }
  }
  return handled;
}
