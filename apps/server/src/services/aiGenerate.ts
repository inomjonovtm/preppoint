import { z } from 'zod';
import { isExamCode, type AiGenerateReq, type AiGenerateRes, type ExamCode } from '@marra/shared';
import type { Prisma } from '@prisma/client';
import { prisma } from '../db';
import { HttpError, badRequest, conflict, notFound } from '../lib/errors';
import { settings } from './settings';
import { questionProblem } from './content';
import { anthropicClient, askJson, claudeCost, type AiClient } from './ai/anthropic';
import { monthSpend } from './ai/budget';
import { EXAM_NAMES, TYPE_NAMES, clip } from './ai/prompts';

/**
 * Admin: Claude bilan savollar yaratish. Natija tekshiriladi (zod + questionProblem), yaroqlilari bo'lim oxiriga
 * qo'shiladi. Test qoralama bo'lib qoladi — admin ko'rib chiqib o'zi nashr qiladi (nashrdagi testga qo'shilmaydi).
 * Xarajat ai_usage jadvaliga yoziladi (user_id = admin:<id>, review_id = gen:<sectionId>).
 */

export const aiGenerateZ = z.object({
  sectionId: z.string().min(1).max(40),
  topicId: z.string().min(1).max(40).nullable().optional(),
  count: z.number().int().min(1).max(30),
  type: z.enum(['single', 'multi', 'tfng', 'ynng', 'short']),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  language: z.enum(['uz', 'en']),
  instructions: z.string().trim().max(2000).optional(),
});

const str = { type: 'string' };
const obj = (props: Record<string, unknown>) => ({ type: 'object', properties: props, required: Object.keys(props), additionalProperties: false });
export const GEN_SCHEMA = obj({ questions: { type: 'array', items: obj({ prompt: str, options: { type: 'array', items: str }, correct: str, explanation: str }) } });
export const genOutZ = z.object({ questions: z.array(z.object({ prompt: z.string(), options: z.array(z.string()), correct: z.string(), explanation: z.string() })) });

export const GEN_SYSTEM = `You are a senior item writer for PrepPoint, an exam-prep platform for the Digital SAT, IELTS and Uzbekistan's National Certificate (Milliy sertifikat). You write original, exam-authentic practice questions. Return only the JSON object required by the schema.

Quality bar:
- Match the real exam's style, scope and difficulty for the given section and topic. Every question must have exactly one defensible answer key (or, for multiple choice, an unambiguous set). Double-check every calculation and fact before answering.
- Distractors must be plausible and based on real student mistakes (sign errors, partial solutions, misread conditions, near-synonyms), never silly. Options of similar length and structure; no "all of the above"/"none of the above".
- Questions must be original (not copied from official materials) and must not duplicate the existing questions you are shown.
- "explanation": a concise worked solution that also says why the most tempting wrong option is wrong. Write explanations in Uzbek (Latin script) unless told otherwise.

Text format ("prompt", "options", "explanation"): plain text with Markdown bold (**…**) and line breaks; a simple Markdown table (| a | b |) is allowed in "prompt" when data is needed. No HTML, headings, images or code blocks. All mathematics in LaTeX between dollar signs: $\\frac{2}{3}$, $\\sqrt{x+1}$, $x^2$; display math between $$…$$. Write a literal dollar sign as \\$.

Answer format:
- single: 4 options (no letter prefixes); "correct" is the letter of the right option: "a", "b", "c" or "d". Vary the position of the right answer.
- multi: 4–6 options; "correct" is the comma-separated letters of all right options, e.g. "a,d".
- tfng / ynng: "options" is []; each "prompt" is one statement about the passage; "correct" is "true", "false" or "not_given" ("yes", "no", "not_given" for ynng). If there is no passage, start each prompt with its own short 3–5 sentence text.
- short: "options" is []; "correct" is the exact answer (for numbers use the simplest form, e.g. "12" or "3/4"); list accepted alternatives separated by "|".`;

const LANG: Record<'uz' | 'en', string> = { uz: 'Uzbek (Latin script)', en: 'English' };
const DIFF: Record<'easy' | 'medium' | 'hard', string> = { easy: 'easy (below exam average)', medium: 'medium (typical exam level)', hard: 'hard (top-score level)' };

/** Model javobini bazadagi formatga keltirish (jadval importi bilan bir xil qoidalar). */
export function toStored(type: AiGenerateReq['type'], raw: { options: string[]; correct: string }): { options: string[]; correct: unknown } {
  const c = raw.correct.trim();
  const options = type === 'single' || type === 'multi' ? raw.options.map((o) => o.trim()).filter(Boolean) : [];
  if (type === 'multi') return { options, correct: c.toLowerCase().split(/[\s,;]+/).filter(Boolean) };
  if (type === 'single') return { options, correct: c.toLowerCase() };
  if (type === 'tfng' || type === 'ynng') return { options, correct: c.toLowerCase().replace(/\s+/g, '_') };
  return { options, correct: c.includes('|') ? c.split('|').map((x) => x.trim()).filter(Boolean) : c };
}

export async function generateQuestions(raw: AiGenerateReq, actor: { id: string }, client?: AiClient): Promise<AiGenerateRes> {
  const req = aiGenerateZ.parse(raw);
  const section = await prisma.testSection.findUnique({
    where: { id: req.sectionId },
    include: { passage: true, test: { include: { subject: true } }, questions: { orderBy: { sort: 'asc' }, select: { prompt: true, sort: true } } },
  });
  if (!section) throw notFound("Bo'lim topilmadi");
  if (section.test.status === 'published') throw conflict("Nashrdagi testga savol qo'shilmaydi — avval nashrdan oling yoki qoralama test yarating");
  const topicId = req.topicId ?? section.test.topicId ?? null;
  const topic = topicId ? await prisma.topic.findFirst({ where: { id: topicId, subjectId: section.test.subjectId } }) : null;
  if (topicId && !topic) throw badRequest('Mavzu bu fanga tegishli emas');

  if (!settings.bool('ai.enabled')) throw new HttpError(503, 'ai_unavailable', "AI o'chirilgan (Sozlamalar → AI)", { reason: 'off' });
  const apiKey = settings.str('ai.anthropicKey');
  if (!apiKey) throw new HttpError(503, 'ai_unavailable', "Anthropic API kaliti kiritilmagan (Sozlamalar → AI)", { reason: 'no_key' });
  if ((await monthSpend()) >= settings.num('ai.monthlyBudgetUsd')) throw new HttpError(503, 'ai_unavailable', 'Oylik AI budjeti tugagan', { reason: 'budget' });

  const exam: ExamCode = isExamCode(section.test.subject.examCode) ? section.test.subject.examCode : 'milliy';
  const existing = section.questions.slice(-30).map((q, i) => `${i + 1}. ${clip(q.prompt.replace(/\s+/g, ' '), 200)}`);
  const prompt = `Write ${req.count} new question(s).

Exam: ${EXAM_NAMES[exam]}${exam === 'ielts' && section.test.variant ? ` (${section.test.variant === 'general' ? 'General Training' : 'Academic'})` : ''}
Subject: ${section.test.subject.title}
Test: ${section.test.title} (${section.test.kind}); section: ${section.title}${section.scoreKey ? ` [${section.scoreKey}]` : ''}
Topic: ${topic?.title ?? '(any topic of this subject)'}
Question type: ${req.type} — ${TYPE_NAMES[req.type]}
Difficulty: ${DIFF[req.difficulty]}
Language of the questions and options: ${LANG[req.language]}. Explanations: Uzbek (Latin script).
${section.passage ? `\nAll questions must be answerable from this passage:\n<passage>\n${clip(`${section.passage.title}\n\n${section.passage.body}`, 12_000)}\n</passage>\n` : ''}${existing.length ? `\nExisting questions in this section (do not duplicate):\n${existing.join('\n')}\n` : ''}${req.instructions ? `\nAdditional instructions from the content editor:\n${req.instructions}\n` : ''}`;

  const model = settings.str('ai.model') || 'claude-opus-5-5';
  const out = await askJson(client ?? anthropicClient(apiKey), model, { system: GEN_SYSTEM, schema: GEN_SCHEMA, parser: genOutZ, prompt, timeoutMs: 300_000 }).catch((err) => {
    throw new HttpError(502, 'ai_failed', `AI javob bera olmadi: ${(err as Error).message}`);
  });
  const cost = claudeCost(out.model, out.usage);
  await prisma.aiUsage.create({ data: { userId: `admin:${actor.id}`, reviewId: `gen:${section.id}`, model: out.model, inputTokens: out.usage.input, outputTokens: out.usage.output, costUsd: cost } });

  const start = section.questions.length ? Math.max(...section.questions.map((q) => q.sort)) + 1 : 0;
  const data: Prisma.QuestionUncheckedCreateInput[] = [];
  for (const q of out.result.questions.slice(0, req.count)) {
    const p = q.prompt.trim();
    if (!p) continue;
    const s = toStored(req.type, q);
    if (questionProblem({ type: req.type, options: s.options, correct: s.correct })) continue;
    data.push({ sectionId: section.id, sort: start + data.length, type: req.type, prompt: p, options: s.options, correct: s.correct as Prisma.InputJsonValue, explanation: q.explanation.trim(), topicId: topic?.id ?? null });
  }
  const created = data.length ? await prisma.$transaction(data.map((d) => prisma.question.create({ data: d, select: { id: true } }))) : [];
  return { created: created.length, costUsd: Math.round(cost * 10_000) / 10_000, questionIds: created.map((c) => c.id) };
}
