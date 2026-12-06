import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { EXAM_CODES, TEST_FORMATS, isDayStr, type AdminTtsRes, type ExamCode, type AdminExam, type AdminExamDate, type AdminTestFull, type AdminTestRow, type ImportParseRes, type ImportReport } from '@marra/shared';
import { prisma } from '../../../db';
import { conflict, notFound } from '../../../lib/errors';
import { decodeBase64, storeMedia } from '../../../services/media';
import { importRows, loadTree, publishTest, saveTree, toFull } from '../../../services/content';
import { sectionTts } from '../../../services/ai/tts';
import { parseImportFile } from '../../../services/docImport';
import { audit, idParam, mapPrismaError, perm } from './helpers';

const guard = { preHandler: perm('content.write') };
const examZ = z.enum(EXAM_CODES as [ExamCode, ...ExamCode[]]);
const slugZ = z.string().trim().regex(/^[a-z0-9-]{2,40}$/, "Slug: kichik lotin harflari, raqam va -");

export async function adminContentRoutes(app: FastifyInstance) {
  app.get('/exams', guard, async (): Promise<AdminExam[]> => {
    const exams = await prisma.exam.findMany({ orderBy: { sort: 'asc' }, include: { subjects: { orderBy: { sort: 'asc' }, include: { topics: { orderBy: { sort: 'asc' } } } } } });
    const counts = await prisma.test.groupBy({ by: ['subjectId', 'status'], _count: { _all: true } });
    const c = (sid: string, st: string) => counts.find((x) => x.subjectId === sid && x.status === st)?._count._all ?? 0;
    return exams.map((e) => ({
      code: e.code,
      title: e.title,
      subjects: e.subjects.map((s) => ({ id: s.id, examCode: s.examCode, slug: s.slug, title: s.title, sort: s.sort, active: s.active, hidden: s.hidden, topics: s.topics.map((t) => ({ id: t.id, title: t.title, sort: t.sort })), tests: { published: c(s.id, 'published'), draft: c(s.id, 'draft') } })),
    }));
  });

  app.post('/subjects', guard, async (req) => {
    const b = z.object({ examCode: examZ, slug: slugZ, title: z.string().trim().min(1).max(100) }).parse(req.body);
    const sort = await prisma.subject.count({ where: { examCode: b.examCode } });
    const s = await prisma.subject.create({ data: { ...b, sort } }).catch((e) => mapPrismaError(e, { unique: 'Bu slug band' }));
    await audit(req, 'create', 'subject', s.id, b);
    return s;
  });
  app.patch('/subjects/:id', guard, async (req) => {
    const { id } = idParam.parse(req.params);
    const b = z.object({ title: z.string().trim().min(1).max(100).optional(), active: z.boolean().optional(), hidden: z.boolean().optional(), sort: z.number().int().min(0).max(1000).optional() }).parse(req.body);
    const s = await prisma.subject.update({ where: { id }, data: b }).catch((e) => mapPrismaError(e));
    await audit(req, 'update', 'subject', id, b);
    return s;
  });

  app.post('/topics', guard, async (req) => {
    const b = z.object({ subjectId: z.string().min(1).max(40), title: z.string().trim().min(1).max(200) }).parse(req.body);
    const sort = await prisma.topic.count({ where: { subjectId: b.subjectId } });
    const t = await prisma.topic.create({ data: { ...b, sort } }).catch((e) => mapPrismaError(e, { fk: 'Fan topilmadi' }));
    await audit(req, 'create', 'topic', t.id, b);
    return t;
  });
  app.patch('/topics/:id', guard, async (req) => {
    const { id } = idParam.parse(req.params);
    const b = z.object({ title: z.string().trim().min(1).max(200).optional(), sort: z.number().int().min(0).max(1000).optional() }).parse(req.body);
    const t = await prisma.topic.update({ where: { id }, data: b }).catch((e) => mapPrismaError(e));
    await audit(req, 'update', 'topic', id, b);
    return t;
  });
  app.delete('/topics/:id', guard, async (req) => {
    const { id } = idParam.parse(req.params);
    await prisma.topic.delete({ where: { id } }).catch((e) => mapPrismaError(e));
    await audit(req, 'delete', 'topic', id);
    return { ok: true };
  });

  app.get('/tests', guard, async (req): Promise<AdminTestRow[]> => {
    const q = z.object({ exam: examZ.optional(), subjectId: z.string().max(40).optional(), kind: z.enum(['diagnostic', 'mock', 'practice']).optional(), status: z.enum(['draft', 'published']).optional() }).parse(req.query);
    const where: Prisma.TestWhereInput = { ...(q.subjectId ? { subjectId: q.subjectId } : {}), ...(q.exam ? { subject: { examCode: q.exam } } : {}), ...(q.kind ? { kind: q.kind } : {}), ...(q.status ? { status: q.status } : {}) };
    const tests = await prisma.test.findMany({ where, orderBy: [{ updatedAt: 'desc' }], take: 500, include: { subject: true, _count: { select: { attempts: true } }, sections: { select: { _count: { select: { questions: true } } } } } });
    return tests.map((t) => ({ id: t.id, subjectId: t.subjectId, subjectTitle: t.subject.title, examCode: t.subject.examCode, kind: t.kind, title: t.title, minutes: t.minutes, pro: t.pro, status: t.status, variant: t.variant, format: t.format, questionCount: t.sections.reduce((s, x) => s + x._count.questions, 0), attempts: t._count.attempts, updatedAt: t.updatedAt.toISOString() }));
  });

  app.post('/tests', guard, async (req): Promise<AdminTestFull> => {
    const b = z.object({ subjectId: z.string().min(1).max(40), kind: z.enum(['diagnostic', 'mock', 'practice']), title: z.string().trim().min(1).max(200), minutes: z.number().int().min(1).max(600), pro: z.boolean().default(false), variant: z.enum(['academic', 'general']).nullable().default(null), topicId: z.string().max(40).nullable().default(null), format: z.enum(TEST_FORMATS as [string, ...string[]]).default('standard') }).parse(req.body);
    const sub = await prisma.subject.findUnique({ where: { id: b.subjectId } });
    if (!sub) throw notFound('Fan topilmadi');
    const t = await prisma.test.create({ data: { ...b, sections: { create: [{ title: "1-bo'lim", scoreKey: sub.examCode === 'milliy' || sub.examCode === 'cefr' ? null : sub.slug }] } } });
    await audit(req, 'create', 'test', t.id, b);
    return toFull((await loadTree(t.id))!);
  });

  app.get('/tests/:id', guard, async (req): Promise<AdminTestFull> => {
    const t = await loadTree(idParam.parse(req.params).id);
    if (!t) throw notFound('Test topilmadi');
    return toFull(t);
  });

  app.put('/tests/:id', { ...guard, bodyLimit: 4 * 1024 * 1024 }, async (req): Promise<AdminTestFull> => {
    const { id } = idParam.parse(req.params);
    const full = await saveTree(id, req.body);
    await audit(req, 'update', 'test', id, { title: full.title, sections: full.sections.length, questions: full.sections.reduce((s, x) => s + x.questions.length, 0) });
    return full;
  });

  app.post('/tests/:id/publish', guard, async (req) => {
    const { id } = idParam.parse(req.params);
    await publishTest(id);
    await audit(req, 'publish', 'test', id);
    return { ok: true };
  });
  app.post('/tests/:id/unpublish', guard, async (req) => {
    const { id } = idParam.parse(req.params);
    await prisma.test.update({ where: { id }, data: { status: 'draft' } }).catch((e) => mapPrismaError(e));
    await audit(req, 'unpublish', 'test', id);
    return { ok: true };
  });
  app.delete('/tests/:id', guard, async (req) => {
    const { id } = idParam.parse(req.params);
    if (await prisma.attempt.count({ where: { testId: id } })) throw conflict("Bu testni yechganlar bor — o'chirish o'rniga nashrdan oling");
    await prisma.test.delete({ where: { id } }).catch((e) => mapPrismaError(e));
    await audit(req, 'delete', 'test', id);
    return { ok: true };
  });

  app.post('/media', { ...guard, bodyLimit: 12 * 1024 * 1024 }, async (req) => {
    const b = z.object({ mime: z.string().max(80), data: z.string().max(11_500_000) }).parse(req.body);
    const m = await storeMedia(b.mime, decodeBase64(b.data));
    await audit(req, 'upload', 'media', m.id, { mime: m.mime, kind: m.kind });
    return { id: m.id, kind: m.kind, url: `/api/media/${m.id}` };
  });

  /**
   * Listening audiosi TTS bilan: bo'lim matni (passage) — transkript («A: …», «B: …», «NARRATOR: …» qatorlari).
   * OpenAI matn → ovoz (`ai.sttKey`, `ai.ttsModel`, `ai.ttsVoices`); MP3 bo'laklari ulanadi va bo'lim audiosi qilib
   * saqlanadi (transkript o'quvchidan yashiriladi). Kalit yo'q — 503 ai_unavailable.
   */
  app.post('/sections/:id/tts', guard, async (req): Promise<AdminTtsRes> => {
    const { id } = idParam.parse(req.params);
    const b = z.object({ voices: z.record(z.string().trim().min(1).max(30), z.string().trim().min(1).max(30)).optional(), instructions: z.string().max(1000).optional() }).parse(req.body ?? {});
    const r = await sectionTts(id, b);
    await audit(req, 'tts', 'section', id, { mediaId: r.mediaId, bytes: r.bytes, segments: r.segments, speakers: r.speakers });
    return r;
  });

  app.post('/import', { ...guard, bodyLimit: 3 * 1024 * 1024 }, async (req): Promise<ImportReport> => {
    const b = z.object({ sectionId: z.string().min(1).max(40), rows: z.array(z.object({ type: z.string().max(20), prompt: z.string().max(20_000), options: z.array(z.string().max(2000)).max(10).default([]), correct: z.string().max(2000).default(''), explanation: z.string().max(10_000).default(''), topic: z.string().max(200).default('') })).min(1).max(500) }).parse(req.body);
    const r = await importRows(b.sectionId, b.rows);
    await audit(req, 'import', 'questions', b.sectionId, { created: r.created, errors: r.errors.length });
    return r;
  });

  /** Word (.docx) / Excel (.xlsx) → savol qatorlari (ko'rib chiqish uchun; saqlash — POST /import). Rasmlar media sifatida saqlanadi. */
  app.post('/import/parse', { ...guard, bodyLimit: 16 * 1024 * 1024 }, async (req): Promise<ImportParseRes> => {
    const b = z.object({ filename: z.string().trim().min(1).max(255), mime: z.string().max(200).default(''), data: z.string().min(1).max(16 * 1024 * 1024) }).parse(req.body);
    const r = await parseImportFile(b.filename, b.mime, decodeBase64(b.data));
    await audit(req, 'parse', 'import', null, { filename: b.filename, rows: r.rows.length, images: r.images });
    return r;
  });

  app.get('/exam-dates', guard, async (): Promise<AdminExamDate[]> => {
    const rows = await prisma.examDate.findMany({ orderBy: [{ examCode: 'asc' }, { date: 'asc' }] });
    return rows.map((r) => ({ id: r.id, examCode: r.examCode, subjectSlug: r.subjectSlug, date: r.date, note: r.note }));
  });
  app.post('/exam-dates', guard, async (req) => {
    const b = z.object({ examCode: examZ, subjectSlug: z.string().max(40).nullable().default(null), date: z.string().refine(isDayStr, "Sana YYYY-MM-DD"), note: z.string().max(200).default('') }).parse(req.body);
    const r = await prisma.examDate.create({ data: b });
    await audit(req, 'create', 'exam_date', r.id, b);
    return r;
  });
  app.delete('/exam-dates/:id', guard, async (req) => {
    const { id } = idParam.parse(req.params);
    await prisma.examDate.delete({ where: { id } }).catch((e) => mapPrismaError(e));
    await audit(req, 'delete', 'exam_date', id);
    return { ok: true };
  });
}
