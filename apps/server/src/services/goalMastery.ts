/**
 * Maqsad bo'yicha mavzular o'zlashtirishi (`@marra/shared` → computeMastery): shu imtihon testlaridagi barcha
 * yakunlangan urinishlar (`result.topics`), Writing / Speaking uchun AI baholari va onboarding bahosi (prior).
 */
import { computeMastery, drillTopicEvidence, priorFromProfile, type AiBand, type DrillItem, type MasteryEvidence, type TopicMastery } from '@marra/shared';
import type { Goal } from '@prisma/client';
import { prisma } from '../db';
import { readProfile } from './profile';
import { testScope } from './plans';

/** Mavzu qaysi ko'nikmaga tegishli: onboarding bahosi kalitlari (math, rw, listening, reading, writing, speaking). */
export function skillOfTopic(examCode: string, subjectSlug: string, title: string): string | null {
  if (examCode === 'sat') return subjectSlug === 'math' || subjectSlug === 'rw' ? subjectSlug : null;
  if (examCode === 'ielts') return subjectSlug;
  const m = /^(listening|reading|writing|speaking)/i.exec(title.trim());
  return m ? m[1].toLowerCase() : null;
}

/** Onboarding «qiyin joylar» kalitlari → ko'nikma (SAT: algebra… → math; IELTS writing1/2 → writing). */
const WEAK_TO_SKILL: Record<string, string> = {
  algebra: 'math', advanced: 'math', data: 'math', geometry: 'math', reading: 'reading', grammar: 'rw', vocab: 'rw',
  listening: 'listening', writing: 'writing', writing1: 'writing', writing2: 'writing', speaking: 'speaking',
};

export const PRODUCTIVE_SKILLS = new Set(['writing', 'speaking']);

export interface GoalTopic {
  id: string;
  title: string;
  skill: string | null;
}

export async function goalTopics(goal: Pick<Goal, 'examCode' | 'subjectSlug'>): Promise<GoalTopic[]> {
  const rows = await prisma.topic.findMany({
    where: { subject: { examCode: goal.examCode, ...(goal.subjectSlug ? { slug: goal.subjectSlug } : {}) } },
    orderBy: [{ subject: { sort: 'asc' } }, { sort: 'asc' }],
    select: { id: true, title: true, subject: { select: { slug: true } } },
  });
  return rows.map((t) => ({ id: t.id, title: t.title, skill: skillOfTopic(goal.examCode, t.subject.slug, t.title) }));
}

export async function goalMastery(goal: Goal, today: string): Promise<{ mastery: Record<string, TopicMastery>; topics: GoalTopic[] }> {
  const topics = await goalTopics(goal);
  const attempts = await prisma.attempt.findMany({
    where: { userId: goal.userId, status: 'submitted', test: testScope(goal) },
    select: { id: true, kind: true, testId: true, submittedAt: true, startedAt: true, result: true },
    orderBy: { submittedAt: 'asc' },
    take: 500,
  });
  const dateOf = (a: { submittedAt: Date | null; startedAt: Date }) => (a.submittedAt ?? a.startedAt).toISOString().slice(0, 10);
  const evidence: MasteryEvidence[] = attempts.map((a) => ({
    date: dateOf(a),
    kind: (['diagnostic', 'mock', 'practice', 'review'].includes(a.kind) ? a.kind : 'practice') as MasteryEvidence['kind'],
    topics: (a.result as { topics?: MasteryEvidence['topics'] } | null)?.topics ?? [],
  }));
  // Smart mashqlar: har javob — dalil (tugallanmagan sessiya javoblari ham; qayta urinishlar sanalmaydi)
  const drills = await prisma.drill.findMany({ where: { userId: goal.userId, examCode: goal.examCode }, select: { items: true, startedAt: true }, orderBy: { startedAt: 'desc' }, take: 300 });
  for (const d of drills) {
    const totals = drillTopicEvidence(Array.isArray(d.items) ? (d.items as unknown as DrillItem[]) : []);
    if (totals.length) evidence.push({ date: d.startedAt.toISOString().slice(0, 10), kind: 'practice', topics: totals });
  }

  // Writing / Speaking: AI bahosi → shu urinish testidagi o'sha turdagi savollar mavzulariga
  const reviews = attempts.length
    ? await prisma.aiReview.findMany({ where: { attemptId: { in: attempts.map((a) => a.id) }, status: 'done' }, select: { attemptId: true, questionId: true, kind: true, scope: true, rubric: true, result: true } })
    : [];
  const bands: AiBand[] = [];
  if (reviews.length) {
    const testIds = [...new Set(attempts.filter((a) => reviews.some((r) => r.attemptId === a.id)).map((a) => a.testId))];
    const qs = await prisma.question.findMany({ where: { section: { testId: { in: testIds } }, type: { in: ['writing', 'speaking'] } }, select: { id: true, type: true, topicId: true, section: { select: { testId: true } } } });
    for (const r of reviews) {
      const a = attempts.find((x) => x.id === r.attemptId)!;
      const res = (r.result ?? {}) as { band?: number; scaled?: number | null };
      const cefr = r.rubric?.startsWith('cefr') ?? false;
      const value = cefr ? Number(res.scaled ?? res.band ?? NaN) / 75 : Number(res.band ?? NaN) / 9;
      if (!Number.isFinite(value)) continue;
      const targets = r.scope === 'skill' ? qs.filter((q) => q.section.testId === a.testId && q.type === r.kind) : qs.filter((q) => q.id === r.questionId);
      for (const tid of new Set(targets.map((q) => q.topicId).filter((x): x is string => !!x))) bands.push({ topicId: tid, date: dateOf(a), value });
    }
  }

  // AI Speaking imtihonchi sessiyalari: baho — shu imtihonning Speaking mavzulariga
  if (goal.examCode === 'ielts' || goal.examCode === 'cefr') {
    const sessions = await prisma.speakingSession.findMany({ where: { userId: goal.userId, examCode: goal.examCode, status: 'done' }, orderBy: { createdAt: 'desc' }, take: 20, select: { result: true, updatedAt: true } });
    const speakingTopics = topics.filter((t) => t.skill === 'speaking').map((t) => t.id);
    for (const ss of sessions) {
      // saqlanadigan shakl (speakingSessions.buildResult): score — IELTS band (0–9) yoki CEFR ball (0–75)
      const r = (ss.result ?? {}) as { score?: number; band?: number; scaled?: number | null };
      const raw = r.score ?? (goal.examCode === 'cefr' ? r.scaled ?? r.band : r.band);
      if (!raw) continue;
      const value = Number(raw) / (goal.examCode === 'cefr' ? 75 : 9);
      if (!Number.isFinite(value)) continue;
      for (const tid of speakingTopics) bands.push({ topicId: tid, date: ss.updatedAt.toISOString().slice(0, 10), value });
    }
  }

  const user = await prisma.user.findUnique({ where: { id: goal.userId }, select: { settings: true } });
  const exam = readProfile(user?.settings)?.exams?.[goal.examCode as 'sat' | 'ielts' | 'cefr'];
  // SAT'da «Matnni tushunish» — Reading & Writing bo'limi
  const weakSkills = (exam?.weak ?? []).map((k) => (goal.examCode === 'sat' && k === 'reading' ? 'rw' : WEAK_TO_SKILL[k])).filter((x): x is string => !!x);
  const skill = new Map(topics.map((t) => [t.id, t.skill]));
  const priors = priorFromProfile(topics.map((t) => t.id), (id) => skill.get(id) ?? null, exam?.selfRating as Record<string, number> | undefined, weakSkills);
  return { mastery: computeMastery(today, evidence, priors, bands), topics };
}
