import { z } from 'zod';
import type { AdminSection, AdminTestFull, ImportReport, ImportRow, QuestionType } from '@marra/shared';
import { QUESTION_TYPES, SKILLS, TEST_FORMATS, speakingOptionsProblem, writingOptionsProblem } from '@marra/shared';
import { buildSteps, formatOf } from './examFlow';
import type { Prisma } from '@prisma/client';
import { prisma } from '../db';
import { badRequest, notFound } from '../lib/errors';

/**
 * Test bazasi: nashr qilishdan oldingi tekshiruv, testni to'liq saqlash (savol id lari saqlanadi —
 * yechilgan urinishlar va AI baholari eski savollarga bog'langan) va jadvaldan import.
 */

const LETTERS = 'abcdefghij';
const letterOk = (v: unknown, n: number) => typeof v === 'string' && v.length === 1 && LETTERS.indexOf(v) >= 0 && LETTERS.indexOf(v) < n;

const isEmptyOpts = (o: unknown) => o === null || o === undefined || (Array.isArray(o) && o.length === 0);

/** Bitta savolning to'g'ri javobi (va Speaking / Writing variantlari) turiga mosmi. Xato bo'lsa — matn. */
export function questionProblem(q: { type: string; options: unknown; correct: unknown }): string | null {
  const opts = Array.isArray(q.options) ? q.options : [];
  switch (q.type as QuestionType) {
    case 'single':
      if (opts.length < 2) return 'kamida 2 ta variant kerak';
      return letterOk(q.correct, opts.length) ? null : "to'g'ri javob yo'q yoki variantlarda emas";
    case 'multi':
      if (opts.length < 2) return 'kamida 2 ta variant kerak';
      return Array.isArray(q.correct) && q.correct.length > 0 && q.correct.every((c) => letterOk(c, opts.length)) ? null : "to'g'ri javoblar yo'q yoki variantlarda emas";
    case 'tfng':
      return ['true', 'false', 'not_given'].includes(String(q.correct)) ? null : "to'g'ri javob True / False / Not Given bo'lsin";
    case 'ynng':
      return ['yes', 'no', 'not_given'].includes(String(q.correct)) ? null : "to'g'ri javob Yes / No / Not Given bo'lsin";
    case 'short':
      return (typeof q.correct === 'string' && q.correct.trim()) || (Array.isArray(q.correct) && q.correct.some((c) => String(c).trim())) ? null : "to'g'ri javob yo'q";
    case 'matching':
      return q.correct && typeof q.correct === 'object' && !Array.isArray(q.correct) && Object.keys(q.correct).length > 0 ? null : "juftliklar yo'q";
    // eski testlarda variantlar bo'sh ([] yoki null) — taymersiz; berilgan bo'lsa shakli tekshiriladi
    case 'writing':
      return isEmptyOpts(q.options) ? null : writingOptionsProblem(q.options);
    case 'speaking':
      return isEmptyOpts(q.options) ? null : speakingOptionsProblem(q.options);
    default:
      return "noma'lum savol turi";
  }
}

type TestTree = Prisma.TestGetPayload<{ include: { subject: true; sections: { include: { questions: true; passage: true } } } }>;

/** Nashr qilish shartlari: savollar, to'g'ri javoblar, SAT/IELTS mock ball jadvali, Listening audiosi, mashq mavzusi. */
export function publishProblems(t: TestTree): string[] {
  const errs: string[] = [];
  let n = 0;
  const total = t.sections.reduce((s, x) => s + x.questions.length, 0);
  if (!total) errs.push("Testda savol yo'q");
  for (const s of [...t.sections].sort((a, b) => a.sort - b.sort)) {
    if ((s.scoreKey === 'listening' || s.skill === 'listening') && !s.audioMediaId) errs.push(`«${s.title}» bo'limida audio yo'q`);
    for (const q of [...s.questions].sort((a, b) => a.sort - b.sort)) {
      n++;
      if (!q.prompt.trim()) errs.push(`${n}-savol: matn bo'sh`);
      const p = questionProblem(q);
      if (p) errs.push(`${n}-savol: ${p}`);
    }
  }
  errs.push(...formatProblems(t));
  // standard SAT/IELTS mocki ball jadvalisiz nashr qilinmaydi; ketma-ket formatlarda o'rnatilgan jadvallar ishlatiladi
  const scaled = t.subject.examCode === 'sat' || t.subject.examCode === 'ielts';
  if (t.kind === 'mock' && scaled && formatOf(t) === 'standard') {
    const auto = t.sections.filter((s) => s.scoreKey !== 'writing' && s.scoreKey !== 'speaking' && s.questions.length);
    const hasTable = (x: unknown) => Array.isArray(x) && x.length > 0;
    if (auto.some((s) => !hasTable(s.scoreTable)) && !hasTable(t.scoreTable)) errs.push("Mock uchun ball jadvali (xom ball → shkala) to'ldirilsin");
  }
  if (t.kind === 'practice' && !t.topicId) errs.push('Mashq testi mavzuga bog\'lansin (reja shu mavzu bo\'yicha tuziladi)');
  return errs;
}

/** Format qoidalari: ketma-ket — bosqich vaqtlari; sat_adaptive — 1-modul va ikkala variant; variant faqat adaptivda. */
export function formatProblems(t: TestTree): string[] {
  const errs: string[] = [];
  const format = formatOf(t);
  if (format === 'standard') return errs;
  const withVariant = t.sections.filter((s) => s.variant);
  if (format === 'sequential' && withVariant.length) errs.push("Variant (easy / hard) faqat sat_adaptive formatida");
  for (const s of withVariant) if (s.variant !== 'easy' && s.variant !== 'hard') errs.push(`«${s.title}»: variant easy yoki hard bo'lsin`);
  if (format === 'sat_adaptive') {
    const stages = new Map<number, Set<string>>();
    for (const s of withVariant) {
      if (s.stage === null) {
        errs.push(`«${s.title}»: adaptiv variantga bosqich (stage) raqami kerak`);
        continue;
      }
      stages.set(s.stage, (stages.get(s.stage) ?? new Set()).add(s.variant!));
    }
    if (!stages.size) errs.push("sat_adaptive: 2-modul variantlari (easy / hard) yo'q");
    for (const [stage, vs] of stages) {
      if (!vs.has('easy') || !vs.has('hard')) errs.push(`${stage}-bosqich: easy va hard variantlarining ikkalasi kerak`);
      const key = t.sections.find((s) => s.stage === stage)?.scoreKey;
      const first = [...t.sections].sort((a, b) => a.sort - b.sort).find((s) => s.scoreKey === key && !s.variant);
      const variantSort = Math.min(...t.sections.filter((s) => s.stage === stage).map((s) => s.sort));
      if (!first || first.sort > variantSort) errs.push(`${stage}-bosqich: undan oldin shu ball kalitli (${key ?? '—'}) 1-modul bo'lsin`);
    }
  }
  for (const s of t.sections) {
    if (s.skill && !(SKILLS as string[]).includes(s.skill)) errs.push(`«${s.title}»: skill noma'lum («${s.skill}»)`);
    if (s.minutes !== null && s.minutes < 0) errs.push(`«${s.title}»: vaqt manfiy`);
  }
  const steps = buildSteps(t);
  steps.forEach((st, i) => {
    const group = t.sections.filter((s) => (st.stage === null ? st.sectionIds.includes(s.id) : s.stage === st.stage));
    if (!group.some((s) => (s.minutes ?? 0) > 0)) errs.push(`${i + 1}-bosqich («${st.title}»): vaqt (daqiqa) berilmagan`);
  });
  return errs;
}

export const loadTree = (id: string) => prisma.test.findUnique({ where: { id }, include: { subject: true, sections: { orderBy: { sort: 'asc' }, include: { passage: true, questions: { orderBy: { sort: 'asc' } } } } } });

export function toFull(t: TestTree): AdminTestFull {
  return {
    id: t.id,
    subjectId: t.subjectId,
    examCode: t.subject.examCode,
    kind: t.kind,
    title: t.title,
    minutes: t.minutes,
    pro: t.pro,
    status: t.status,
    variant: t.variant,
    topicId: t.topicId,
    scoreTable: (t.scoreTable as unknown as AdminTestFull['scoreTable']) ?? [],
    format: formatOf(t),
    meta: t.meta && typeof t.meta === 'object' && !Array.isArray(t.meta) ? (t.meta as Record<string, unknown>) : {},
    sections: t.sections.map((s) => ({
      id: s.id,
      title: s.title,
      minutes: s.minutes,
      scoreKey: s.scoreKey,
      scoreTable: (s.scoreTable as unknown as AdminSection['scoreTable']) ?? [],
      audioMediaId: s.audioMediaId,
      passage: s.passage ? { title: s.passage.title, body: s.passage.body } : null,
      stage: s.stage,
      variant: s.variant === 'easy' || s.variant === 'hard' ? s.variant : null,
      audioPlays: s.audioPlays,
      breakAfter: s.breakAfter,
      skill: (SKILLS as string[]).includes(s.skill ?? '') ? (s.skill as AdminSection['skill']) : null,
      transcriptHidden: s.transcriptHidden,
      questions: s.questions.map((q) => ({ id: q.id, type: q.type, prompt: q.prompt, options: q.options, correct: q.correct, explanation: q.explanation, topicId: q.topicId, mediaId: q.mediaId, points: q.points, scored: q.scored, domain: q.domain, difficulty: asDifficulty(q.difficulty) })),
    })),
  };
}

/** Bazadagi qiyinlik → 1 | 2 | 3 (noma'lum — 2). */
const asDifficulty = (v: number): 1 | 2 | 3 => (v === 1 || v === 3 ? v : 2);

const scoreTableZ = z.array(z.object({ raw: z.number().int().min(0).max(1000), scaled: z.number().min(0).max(1600) })).max(200);
const questionZ = z.object({
  id: z.string().max(40).optional(),
  type: z.enum(QUESTION_TYPES as [QuestionType, ...QuestionType[]]),
  prompt: z.string().max(20_000),
  options: z.unknown().default([]),
  correct: z.unknown().default(null),
  explanation: z.string().max(10_000).default(''),
  topicId: z.string().max(40).nullable().default(null),
  mediaId: z.string().max(40).nullable().default(null),
  points: z.number().int().min(1).max(100).default(1),
  scored: z.boolean().default(true),
  domain: z.string().trim().max(60).nullable().default(null),
  /** Berilmasa — mavjud savolda o'zgarmaydi, yangisida bazadagi standart (2). */
  difficulty: z.number().int().min(1).max(3).optional(),
});
/** Test.meta: marshrut chegaralari, topshirish usuli, bosqich nomlari (boshqa kalitlar ham saqlanadi). */
const metaZ = z
  .object({
    routing: z.record(z.string().max(20), z.number().int().min(0).max(100)).optional(),
    delivery: z.enum(['paper', 'computer']).optional(),
    stageTitles: z.record(z.string().max(10), z.string().max(200)).optional(),
  })
  .passthrough()
  .refine((m) => JSON.stringify(m).length <= 10_000, 'meta juda katta');
export const testTreeZ = z.object({
  title: z.string().trim().min(1).max(200),
  kind: z.enum(['diagnostic', 'mock', 'practice']),
  minutes: z.number().int().min(1).max(600),
  pro: z.boolean(),
  variant: z.enum(['academic', 'general']).nullable().default(null),
  topicId: z.string().max(40).nullable().default(null),
  scoreTable: scoreTableZ.default([]),
  format: z.enum(TEST_FORMATS as [string, ...string[]]).default('standard'),
  meta: metaZ.default({}),
  sections: z
    .array(
      z.object({
        id: z.string().max(40).optional(),
        title: z.string().trim().min(1).max(200),
        minutes: z.number().int().min(1).max(600).nullable().default(null),
        scoreKey: z.string().max(20).nullable().default(null),
        scoreTable: scoreTableZ.default([]),
        audioMediaId: z.string().max(40).nullable().default(null),
        passage: z.object({ title: z.string().max(300), body: z.string().max(60_000) }).nullable().default(null),
        stage: z.number().int().min(0).max(100).nullable().default(null),
        variant: z.enum(['easy', 'hard']).nullable().default(null),
        audioPlays: z.number().int().min(1).max(5).default(1),
        breakAfter: z.number().int().min(0).max(60).default(0),
        skill: z.enum(SKILLS as [string, ...string[]]).nullable().default(null),
        transcriptHidden: z.boolean().default(false),
        questions: z.array(questionZ).max(300),
      }),
    )
    .min(1)
    .max(20),
});

const json = (v: unknown) => (v === undefined || v === null ? undefined : (v as Prisma.InputJsonValue));

/** Testni to'liq saqlaydi: mavjud bo'lim/savollar id bo'yicha yangilanadi, yangilari qo'shiladi, yo'qlari o'chiriladi. */
export async function saveTree(testId: string, raw: unknown): Promise<AdminTestFull> {
  const b = testTreeZ.parse(raw);
  const cur = await loadTree(testId);
  if (!cur) throw notFound('Test topilmadi');
  await prisma.$transaction(async (tx) => {
    await tx.test.update({ where: { id: testId }, data: { title: b.title, kind: b.kind, minutes: b.minutes, pro: b.pro, variant: b.variant, topicId: b.topicId, scoreTable: b.scoreTable, format: b.format, meta: b.meta as Prisma.InputJsonValue } });
    const keepSections = new Set(b.sections.map((s) => s.id).filter(Boolean) as string[]);
    for (const s of cur.sections) if (!keepSections.has(s.id)) await tx.testSection.delete({ where: { id: s.id } });
    for (const [si, s] of b.sections.entries()) {
      const existing = s.id ? cur.sections.find((x) => x.id === s.id) : undefined;
      let passageId: string | null = existing?.passageId ?? null;
      if (s.passage && (s.passage.title || s.passage.body)) {
        if (passageId) await tx.passage.update({ where: { id: passageId }, data: s.passage });
        else passageId = (await tx.passage.create({ data: s.passage })).id;
      } else passageId = null;
      const secData = { title: s.title, sort: si, minutes: s.minutes, scoreKey: s.scoreKey, scoreTable: s.scoreTable, audioMediaId: s.audioMediaId, passageId, stage: s.stage, variant: s.variant, audioPlays: s.audioPlays, breakAfter: s.breakAfter, skill: s.skill, transcriptHidden: s.transcriptHidden };
      const sec = existing ? await tx.testSection.update({ where: { id: existing.id }, data: secData }) : await tx.testSection.create({ data: { ...secData, testId } });
      const keepQ = new Set(s.questions.map((q) => q.id).filter(Boolean) as string[]);
      for (const q of existing?.questions ?? []) if (!keepQ.has(q.id)) await tx.question.delete({ where: { id: q.id } });
      for (const [qi, q] of s.questions.entries()) {
        const data = { sort: qi, type: q.type, prompt: q.prompt, options: json(q.options) ?? [], correct: json(q.correct) ?? 'null', explanation: q.explanation, topicId: q.topicId, mediaId: q.mediaId, points: q.points, scored: q.scored, domain: q.domain, ...(q.difficulty ? { difficulty: q.difficulty } : {}) };
        if (q.id && existing?.questions.some((x) => x.id === q.id)) await tx.question.update({ where: { id: q.id }, data });
        else await tx.question.create({ data: { ...data, sectionId: sec.id } });
      }
    }
  });
  return toFull((await loadTree(testId))!);
}

export async function publishTest(testId: string): Promise<void> {
  const t = await loadTree(testId);
  if (!t) throw notFound('Test topilmadi');
  const errs = publishProblems(t);
  if (errs.length) throw badRequest(errs.slice(0, 8).join('; '), errs);
  await prisma.test.update({ where: { id: testId }, data: { status: 'published' } });
}

const TYPE_ALIASES: Record<string, QuestionType> = { single: 'single', bitta: 'single', multi: 'multi', kop: 'multi', "ko'p": 'multi', tfng: 'tfng', ynng: 'ynng', short: 'short', qisqa: 'short', matching: 'matching', writing: 'writing', speaking: 'speaking' };

/** Jadval qatorlari (CSV/TSV/JSON — klient ajratadi) → savollar. Xato qatorlar o'tkazib yuboriladi va hisobotda ko'rsatiladi. */
export async function importRows(sectionId: string, rows: ImportRow[]): Promise<ImportReport> {
  const sec = await prisma.testSection.findUnique({ where: { id: sectionId }, include: { test: { select: { subjectId: true } }, _count: { select: { questions: true } } } });
  if (!sec) throw notFound("Bo'lim topilmadi");
  const topics = await prisma.topic.findMany({ where: { subjectId: sec.test.subjectId }, select: { id: true, title: true } });
  const byTitle = new Map(topics.map((t) => [t.title.trim().toLowerCase(), t.id]));
  const errors: ImportReport['errors'] = [];
  const data: Prisma.QuestionCreateManyInput[] = [];
  rows.forEach((r, i) => {
    const row = i + 1;
    const type = TYPE_ALIASES[String(r.type ?? '').trim().toLowerCase()];
    if (!type) return void errors.push({ row, message: `Savol turi noma'lum: «${r.type}»` });
    if (!String(r.prompt ?? '').trim()) return void errors.push({ row, message: "Savol matni bo'sh" });
    const options = (Array.isArray(r.options) ? r.options : []).map((o) => String(o).trim()).filter(Boolean);
    const raw = String(r.correct ?? '').trim();
    let correct: unknown = raw;
    if (type === 'multi') correct = raw.toLowerCase().split(/[\s,;]+/).filter(Boolean);
    else if (type === 'single') correct = raw.toLowerCase();
    else if (type === 'tfng' || type === 'ynng') correct = raw.toLowerCase().replace(/\s+/g, '_');
    else if (type === 'short') correct = raw.includes('|') ? raw.split('|').map((x) => x.trim()) : raw;
    else if (type === 'matching') {
      try {
        correct = JSON.parse(raw);
      } catch {
        return void errors.push({ row, message: 'Moslashtirish javobi JSON bo\'lsin: {"1":"B"}' });
      }
    } else correct = null;
    const problem = questionProblem({ type, options, correct });
    if (problem) return void errors.push({ row, message: problem });
    const topic = String(r.topic ?? '').trim();
    const topicId = topic ? byTitle.get(topic.toLowerCase()) ?? null : null;
    if (topic && !topicId) return void errors.push({ row, message: `Mavzu topilmadi: «${topic}»` });
    data.push({ sectionId, sort: sec._count.questions + data.length, type, prompt: String(r.prompt).trim(), options, correct: (correct ?? 'null') as Prisma.InputJsonValue, explanation: String(r.explanation ?? '').trim(), topicId });
  });
  if (data.length) await prisma.question.createMany({ data });
  return { created: data.length, errors };
}
