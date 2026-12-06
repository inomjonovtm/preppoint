import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import type { AdminClientErrorRow, AdminReportRow, AdminTestAnalysis, AiGenerateRes, Paged } from '@marra/shared';
import { prisma } from '../../../db';
import { notFound } from '../../../lib/errors';
import { testAnalysis } from '../../../services/analysis';
import { aiGenerateZ, generateQuestions } from '../../../services/aiGenerate';
import { audit, idParam, paging, perm } from './helpers';

/**
 * Admin: savol shikoyatlari (/reports), test tahlili (/tests/:id/analysis), AI generator (/ai/generate),
 * ilova xatolari (/client-errors).
 * Shartnoma: packages/shared/src/admin.ts («Sifat» bo'limi).
 */

const content = { preHandler: perm('content.write') };
const STATUSES = ['open', 'resolved', 'rejected'] as const;
const short = (s: string, n = 160) => {
  const t = s.replace(/\s+/g, ' ').trim();
  return t.length > n ? `${t.slice(0, n)}…` : t;
};

export async function adminQualityRoutes(app: FastifyInstance): Promise<void> {
  app.get('/reports', content, async (req): Promise<Paged<AdminReportRow>> => {
    const { page, pageSize } = paging(req.query);
    const { status } = z.object({ status: z.enum(STATUSES).optional() }).parse(req.query);
    const where: Prisma.QuestionReportWhereInput = status ? { status } : {};
    const [total, rows] = await Promise.all([
      prisma.questionReport.count({ where }),
      prisma.questionReport.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { question: { select: { prompt: true, section: { select: { test: { select: { id: true, title: true } } } } } } },
      }),
    ]);
    const open = await prisma.questionReport.groupBy({ by: ['questionId'], where: { status: 'open', questionId: { in: [...new Set(rows.map((r) => r.questionId))] } }, _count: { _all: true } });
    const openBy = new Map(open.map((o) => [o.questionId, o._count._all]));
    return {
      items: rows.map((r) => ({
        id: r.id,
        questionId: r.questionId,
        testId: r.question.section.test.id,
        testTitle: r.question.section.test.title,
        prompt: short(r.question.prompt),
        reason: r.reason as AdminReportRow['reason'],
        text: r.text,
        status: r.status as AdminReportRow['status'],
        createdAt: r.createdAt.toISOString(),
        openForQuestion: openBy.get(r.questionId) ?? 0,
      })),
      total,
      page,
      pageSize,
    };
  });

  app.patch('/reports/:id', content, async (req) => {
    const { id } = idParam.parse(req.params);
    const { status } = z.object({ status: z.enum(STATUSES) }).parse(req.body);
    const cur = await prisma.questionReport.findUnique({ where: { id }, select: { status: true, questionId: true } });
    if (!cur) throw notFound('Shikoyat topilmadi');
    await prisma.questionReport.update({
      where: { id },
      data: status === 'open' ? { status, resolvedAt: null, resolvedBy: null } : { status, resolvedAt: new Date(), resolvedBy: req.admin.email },
    });
    await audit(req, 'update', 'question_report', id, { from: cur.status, to: status, questionId: cur.questionId });
    return { ok: true };
  });

  app.get('/tests/:id/analysis', content, async (req): Promise<AdminTestAnalysis> => testAnalysis(idParam.parse(req.params).id));

  app.post('/ai/generate', content, async (req): Promise<AiGenerateRes> => {
    const b = aiGenerateZ.parse(req.body);
    const r = await generateQuestions(b, { id: req.admin.id });
    await audit(req, 'ai_generate', 'questions', b.sectionId, { count: b.count, type: b.type, difficulty: b.difficulty, language: b.language, created: r.created, costUsd: r.costUsd });
    return r;
  });

  app.get('/client-errors', { preHandler: perm('analytics.read') }, async (req): Promise<Paged<AdminClientErrorRow>> => {
    const { page, pageSize } = paging(req.query);
    const where = { name: 'client_error' };
    const [total, rows] = await Promise.all([
      prisma.event.count({ where }),
      prisma.event.findMany({ where, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], skip: (page - 1) * pageSize, take: pageSize }),
    ]);
    return {
      items: rows.map((e) => {
        const p = (e.props ?? {}) as { message?: unknown; stack?: unknown; url?: unknown; ua?: unknown };
        return { id: e.id.toString(), createdAt: e.createdAt.toISOString(), userId: e.userId, message: String(p.message ?? ''), stack: String(p.stack ?? ''), url: String(p.url ?? ''), userAgent: String(p.ua ?? '') };
      }),
      total,
      page,
      pageSize,
    };
  });
}
