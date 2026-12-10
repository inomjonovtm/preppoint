/**
 * Smart mashq savollar havzasi: qaysi testlardan savol olinadi va mavzuda nechta savol bor.
 * Alohida (yengil) modul: `plans.ts` ham shundan foydalanadi — `drills.ts` ga bog'lansa import halqasi hosil bo'ladi
 * (attempts → plans → drills → review → attempts).
 */
import type { QuestionType } from '@marra/shared';
import type { Goal, Prisma } from '@prisma/client';
import { prisma } from '../db';
import { testScope } from './plans';

export const DRILL_AUTO_TYPES: QuestionType[] = ['single', 'multi', 'tfng', 'ynng', 'short', 'matching'];
/** Mavzu smart mashqqa yaroqli bo'lishi uchun kamida shuncha avtomatik tekshiriladigan savol kerak. */
export const DRILL_MIN_TOPIC_QUESTIONS = 4;

export type GoalScope = Pick<Goal, 'examCode' | 'subjectSlug' | 'variant'>;

/** AI yozgan savollar bazasi: fan bo'yicha bitta yashirin (nashr qilinmaydigan) mashq testi, `meta.aiBank = true`. */
export const aiBankWhere = (goal: GoalScope): Prisma.TestWhereInput => ({
  status: 'draft',
  kind: 'practice',
  meta: { path: ['aiBank'], equals: true },
  subject: { examCode: goal.examCode, ...(goal.subjectSlug ? { slug: goal.subjectSlug } : {}) },
});
export const isAiBank = (t: { meta: unknown }): boolean => !!t.meta && typeof t.meta === 'object' && (t.meta as { aiBank?: unknown }).aiBank === true;

/** Smart mashq savollari olinadigan testlar: nashr qilingan mashqlar + AI bazasi (mock / daraja testi — yo'q). */
export const drillTestWhere = (goal: GoalScope): Prisma.TestWhereInput => ({ OR: [{ ...testScope(goal), kind: 'practice' }, aiBankWhere(goal)] });

/** Mavzu → avtomatik tekshiriladigan savollar soni. */
export async function drillTopicCounts(goal: GoalScope, topicIds?: string[]): Promise<Map<string, number>> {
  if (topicIds && !topicIds.length) return new Map();
  const rows = await prisma.question.groupBy({
    by: ['topicId'],
    where: { topicId: topicIds ? { in: topicIds } : { not: null }, type: { in: DRILL_AUTO_TYPES }, section: { test: drillTestWhere(goal) } },
    _count: { _all: true },
  });
  return new Map(rows.filter((r) => r.topicId).map((r) => [r.topicId!, r._count._all]));
}
