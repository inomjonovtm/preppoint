import type { ReportReq } from '@marra/shared';
import { prisma } from '../db';
import { notFound } from '../lib/errors';
import { track } from './events';

/** Savol shikoyati: bir foydalanuvchi bir savolga bir marta (qayta yuborsa yangilanadi va yana «ochiq» bo'ladi). */
export async function reportQuestion(userId: string, questionId: string, req: ReportReq): Promise<void> {
  const q = await prisma.question.findUnique({ where: { id: questionId }, select: { id: true, section: { select: { test: { select: { status: true } } } } } });
  if (!q || q.section.test.status !== 'published') throw notFound('Savol topilmadi');
  const text = (req.text ?? '').trim().slice(0, 1000);
  await prisma.questionReport.upsert({
    where: { questionId_userId: { questionId, userId } },
    create: { questionId, userId, reason: req.reason, text },
    update: { reason: req.reason, text, status: 'open', resolvedAt: null, resolvedBy: null, createdAt: new Date() },
  });
  track(userId, 'question_reported', { reason: req.reason });
}
