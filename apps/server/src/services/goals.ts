import { z } from 'zod';
import { EXAM_CODES, addDaysStr, cefrLevelTarget, isDayStr, tashkentToday, validTarget, type CreateGoalsRes, type ExamCode, type GoalSummary } from '@marra/shared';
import { prisma } from '../db';
import { HttpError, badRequest, notFound } from '../lib/errors';
import { track } from './events';
import { ensureProStart, regeneratePlan } from './plans';
import { toGoalSummary } from './goalSummary';
import { hasExamPro } from './subscription';
import { maybeRewardReferral } from './referral';
import { log } from '../lib/log';

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Soat HH:MM ko\'rinishida');
const studyDays = z
  .array(z.number().int().min(1).max(7))
  .min(1, 'Kamida bitta o\'qish kuni')
  .max(7)
  .transform((d) => [...new Set(d)].sort());
const minutes = z.union([z.literal(20), z.literal(40), z.literal(60), z.literal(90)]);

/** Yashirin fan o'rniga taklif qilinadigan imtihon: chet tili milliy sertifikati — CEFR Multilevel. */
const STEER: Record<string, ExamCode> = { 'milliy/ingliz-tili': 'cefr' };
export const steerOf = (exam: string, slug: string): ExamCode | null => STEER[`${exam}/${slug}`] ?? null;

/** CEFR maqsadi daraja bilan berilishi mumkin: B1 → 38, B2 → 51, C1 → 65. */
const targetZ = z.union([z.number(), z.enum(['B1', 'B2', 'C1']).transform((l) => cefrLevelTarget(l))]);

export const createGoalsZ = z.object({
  examCode: z.enum(EXAM_CODES as [ExamCode, ...ExamCode[]]),
  subjectSlugs: z.array(z.string().min(1).max(40)).min(1).max(10).optional(),
  variant: z.enum(['academic', 'general']).optional(),
  target: targetZ,
  examDate: z.string(),
  minutesPerDay: minutes,
  studyDays,
  reminderAt: hhmm,
  baseline: z.union([z.object({ type: z.literal('unknown') }), z.object({ type: z.literal('beginner') }), z.object({ type: z.literal('score'), value: z.number() })]),
});

export const updateGoalZ = z.object({
  target: targetZ.optional(),
  examDate: z.string().optional(),
  minutesPerDay: minutes.optional(),
  studyDays: studyDays.optional(),
  reminderAt: hhmm.optional(),
});

function checkDate(examDate: string, today = tashkentToday()) {
  if (!isDayStr(examDate)) throw badRequest("Sana noto'g'ri");
  if (examDate <= today) throw badRequest("Imtihon sanasi ertadan boshlab bo'lishi kerak");
  if (examDate > addDaysStr(today, 400)) throw badRequest('Imtihon sanasi 400 kundan uzoq bo\'lmasin');
}

export async function createGoals(userId: string, raw: unknown): Promise<CreateGoalsRes> {
  const b = createGoalsZ.parse(raw);
  checkDate(b.examDate);
  if (!validTarget(b.examCode, b.target)) throw badRequest("Maqsad ball imtihon shkalasida emas");
  if (b.baseline.type === 'score' && !validTarget(b.examCode, b.baseline.value)) throw badRequest("Oldingi ball imtihon shkalasida emas");
  let slugs: (string | null)[] = [null];
  if (b.examCode === 'milliy' || (b.examCode === 'cefr' && b.subjectSlugs?.length)) {
    if (!b.subjectSlugs?.length) throw badRequest('Kamida bitta fan tanlang');
    const found = await prisma.subject.findMany({ where: { examCode: b.examCode, slug: { in: b.subjectSlugs }, active: true }, select: { slug: true, hidden: true } });
    if (found.length !== new Set(b.subjectSlugs).size) throw badRequest('Fan topilmadi');
    // yashirin fan (Milliy «Ingliz tili») — yangi maqsad yo'q: CEFR Multilevel tanlansin
    const hidden = found.find((f) => f.hidden);
    if (hidden) {
      const steer = steerOf(b.examCode, hidden.slug);
      throw new HttpError(400, 'subject_hidden', steer === 'cefr' ? "Chet tili milliy sertifikati — CEFR Multilevel imtihoni. «CEFR Multilevel» ni tanlang" : 'Bu fan uchun yangi maqsad yaratilmaydi', { slug: hidden.slug, steerTo: steer });
    }
    slugs = [...new Set(b.subjectSlugs)];
  } else if (b.examCode === 'cefr') slugs = ['ingliz-tili'];
  if (b.examCode === 'ielts' && !b.variant) throw badRequest('IELTS turi: Academic yoki General');
  // ikkinchi yo'nalish (har qanday qo'shimcha maqsad) — shu imtihon uchun Pro (umumiy Pro yoki shu imtihon Pro'si).
  // Shu yo'nalishni qayta yaratish (eski maqsad yopiladi) — mumkin. Pro bor imtihonda ikkinchi maqsad — mumkin.
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { id: true, premiumUntil: true, proUntil: true } });
  const pro = await hasExamPro(user, b.examCode);
  if (!pro) {
    const active = await prisma.goal.findMany({ where: { userId, active: true }, select: { examCode: true, subjectSlug: true } });
    const replaced = (g: { examCode: string; subjectSlug: string | null }) => g.examCode === b.examCode && slugs.includes(g.subjectSlug);
    // `exam` — klient /pro?exam=<kod> ga yo'naltiradi
    if (slugs.length > 1 || active.some((g) => !replaced(g))) throw new HttpError(402, 'direction_pro', "Ikkinchi yo'nalish — shu imtihon uchun Pro kerak", { exam: b.examCode });
  }
  const created = [];
  for (const slug of slugs) {
    // shu imtihon/fan bo'yicha eski faol maqsad yopiladi (bitta fan — bitta reja)
    await prisma.goal.updateMany({ where: { userId, active: true, examCode: b.examCode, subjectSlug: slug }, data: { active: false } });
    const goal = await prisma.goal.create({
      data: { userId, examCode: b.examCode, subjectSlug: slug, variant: b.examCode === 'ielts' ? b.variant! : null, target: b.target, examDate: b.examDate, minutesPerDay: b.minutesPerDay, studyDays: b.studyDays, reminderAt: b.reminderAt, baseline: b.baseline },
    });
    // reja faqat Pro bilan: Pro bo'lsa proSince = bugun va reja shu kundan
    await ensureProStart(goal.id);
    created.push(goal);
  }
  await prisma.user.updateMany({ where: { id: userId, onboardedAt: null }, data: { onboardedAt: new Date() } });
  track(userId, 'goal_created', { exam: b.examCode, subjects: slugs.length });
  // taklif mukofoti: birinchi maqsad (idempotent; xatosi maqsad yaratishni buzmasin)
  await maybeRewardReferral(userId).catch((err) => log.warn({ err, userId }, 'referral reward failed'));
  return { goals: await Promise.all(created.map((g) => toGoalSummary(g, tashkentToday(), pro))) };
}

export async function updateGoal(userId: string, goalId: string, raw: unknown): Promise<GoalSummary> {
  const b = updateGoalZ.parse(raw);
  const goal = await prisma.goal.findFirst({ where: { id: goalId, userId, active: true } });
  if (!goal) throw notFound('Maqsad topilmadi');
  if (b.examDate) checkDate(b.examDate);
  if (b.target !== undefined && !validTarget(goal.examCode as 'sat', b.target)) throw badRequest("Maqsad ball imtihon shkalasida emas");
  const updated = await prisma.goal.update({ where: { id: goalId }, data: b });
  if (b.examDate || b.minutesPerDay || b.studyDays) await regeneratePlan(goalId);
  return toGoalSummary(updated);
}

export async function deleteGoal(userId: string, goalId: string): Promise<void> {
  const r = await prisma.goal.updateMany({ where: { id: goalId, userId, active: true }, data: { active: false } });
  if (!r.count) throw notFound('Maqsad topilmadi');
}
