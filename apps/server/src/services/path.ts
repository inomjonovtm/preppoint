/**
 * Yangi tuzilma: Reja yo'li (`/path`), kunlik topshiriq (`/day`) va ko'nikmalar (`/skills`). Hammasi aynan shu
 * imtihon Pro'si bilan (darvoza «kamida bitta Pro» ni tekshiradi).
 */
import { addDaysStr, diffDays, hardPhaseStart, isoWeekday, tashkentToday, type DayRes, type ExamCode, type PathDay, type PathRes, type Section, type SkillsRes } from '@marra/shared';
import type { Goal, PlanItem } from '@prisma/client';
import { prisma } from '../db';
import { HttpError, notFound } from '../lib/errors';
import { goalMastery } from './goalMastery';
import { VOCAB_GOAL, vocabToday } from './planDone';
import { itemViews } from './plans';
import { progressView } from './progress';
import { hasExamPro } from './subscription';

const SECTION_ORDER: Section[] = ['diag', 'vocab', 'listening', 'reading', 'writing', 'test', 'speaking', 'mock', 'review'];
const VOCAB_TARGET = 1000;

async function proGoal(userId: string, goalId: string): Promise<Goal> {
  const goal = await prisma.goal.findFirst({ where: { id: goalId, userId, active: true } });
  if (!goal) throw notFound('Maqsad topilmadi');
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { id: true, premiumUntil: true, proUntil: true } });
  if (!(await hasExamPro(user, goal.examCode))) throw new HttpError(402, 'pro_required', 'Pro kerak', { exam: goal.examCode });
  return goal;
}

const startOf = (g: Goal) => g.proSince ?? g.createdAt.toISOString().slice(0, 10);
const doneMinutes = (items: PlanItem[]) => items.filter((i) => i.status === 'done').reduce((s, i) => s + i.minutes, 0);
const pctOf = (done: number, total: number) => (total > 0 ? Math.round((done / total) * 100) : 0);

function stagesOf(g: Goal): PathRes['stages'] {
  const start = startOf(g);
  const total = Math.max(1, diffDays(start, g.examDate));
  const examWeek = addDaysStr(g.examDate, -7);
  const asosEnd = addDaysStr(start, Math.ceil(total * 0.25));
  const hard = hardPhaseStart(start, g.examDate);
  const clamp = (d: string, lo: string, hi: string) => (d < lo ? lo : d > hi ? hi : d);
  const a = clamp(asosEnd, start, examWeek);
  const h = clamp(hard, a, examWeek);
  return [
    { name: 'Asos', from: start, to: a },
    { name: 'Kuchaytirish', from: a, to: h },
    { name: 'Qiyin bosqich', from: h, to: examWeek },
    { name: 'Imtihon', from: examWeek, to: g.examDate },
  ];
}

export async function pathView(userId: string, goalId: string, today = tashkentToday()): Promise<PathRes> {
  const g = await proGoal(userId, goalId);
  const from = addDaysStr(today, -7);
  const to = addDaysStr(today, 14);
  const items = await prisma.planItem.findMany({ where: { goalId, date: { gte: from, lt: to } } });
  const views = await itemViews(items, g.examCode);
  const byDate = new Map<string, PlanItem[]>();
  for (const i of items) byDate.set(i.date, [...(byDate.get(i.date) ?? []), i]);
  const lockFrom = addDaysStr(today, 7);
  const days: PathDay[] = [];
  for (let d = from; d < to && d < g.examDate; d = addDaysStr(d, 1)) {
    if (!g.studyDays.includes(isoWeekday(d))) continue;
    const its = byDate.get(d) ?? [];
    if (d < today && !its.length) continue;
    const total = its.reduce((s, i) => s + i.minutes, 0);
    const done = doneMinutes(its);
    let state: PathDay['state'];
    if (d < today) state = done === 0 ? 'missed' : its.every((i) => i.status === 'done') ? 'done' : 'partial';
    else if (d === today) state = 'today';
    else if (d >= lockFrom) state = 'locked';
    else state = its.some((i) => i.kind === 'mock') ? 'mock' : 'todo';
    const sections = SECTION_ORDER.filter((s) => its.some((i) => views.get(i.id)?.section === s));
    days.push({ date: d, state, pct: pctOf(done, total), minutes: total, sections });
  }
  const stages = stagesOf(g);
  const start = startOf(g);
  const totalDays = Math.max(1, diffDays(start, g.examDate));
  const dayNo = Math.min(totalDays, Math.max(1, diffDays(start, today) + 1));
  const stage = stages.find((s) => today >= s.from && today < s.to)?.name ?? stages[stages.length - 1].name;
  const mock = await prisma.planItem.findFirst({ where: { goalId, kind: 'mock', status: 'todo', date: { gt: today } }, orderBy: { date: 'asc' }, select: { date: true } });
  const nextStage = stages.find((s) => s.from > today);
  const next = mock && (!nextStage || mock.date <= nextStage.from) ? { kind: 'mock' as const, date: mock.date, label: "To'liq mock" } : nextStage ? { kind: 'stage' as const, date: nextStage.from, label: nextStage.name } : null;
  return { examCode: g.examCode as ExamCode, stages, stage, progressPct: Math.min(100, Math.round((diffDays(start, today) / totalDays) * 100)), dayNo, totalDays, days, next };
}

export async function dayView(userId: string, goalId: string, date: string, today = tashkentToday()): Promise<DayRes> {
  const g = await proGoal(userId, goalId);
  const items = await prisma.planItem.findMany({ where: { goalId, date }, orderBy: [{ kind: 'asc' }, { id: 'asc' }] });
  const views = await itemViews(items, g.examCode);
  const vocabLive = date === today && items.some((i) => i.kind === 'vocab' && i.status !== 'done') ? await vocabToday(userId, today) : null;
  const parts: DayRes['parts'] = [];
  for (const section of SECTION_ORDER) {
    const its = items.filter((i) => views.get(i.id)?.section === section);
    if (!its.length) continue;
    const doneCount = its.filter((i) => i.status === 'done').length;
    const pct = section === 'vocab' && vocabLive !== null ? Math.min(100, Math.round((vocabLive / VOCAB_GOAL) * 100)) : pctOf(doneCount, its.length);
    parts.push({ section, pct, minutes: its.reduce((s, i) => s + i.minutes, 0), items: its.map((i) => views.get(i.id)!) });
  }
  const day = await prisma.goalDay.findUnique({ where: { goalId_date: { goalId, date } }, select: { coachText: true } });
  const total = items.reduce((s, i) => s + i.minutes, 0);
  return { date, dayNo: Math.max(1, diffDays(startOf(g), date) + 1), pct: pctOf(doneMinutes(items), total), parts, coach: day?.coachText ?? null };
}

const SKILL_NAMES: Record<string, string> = { listening: 'Listening', reading: 'Reading', writing: 'Writing', speaking: 'Speaking', math: 'Math', rw: 'Reading & Writing', vocab: "Lug'at" };

export async function skillsView(userId: string, goalId: string, today = tashkentToday()): Promise<SkillsRes> {
  const g = await proGoal(userId, goalId);
  const [{ mastery, topics }, progress, todayItems, learned] = await Promise.all([
    goalMastery(g, today),
    progressView(userId, goalId, today),
    prisma.planItem.findMany({ where: { goalId, date: today }, select: { topicId: true } }),
    prisma.vocabProgress.count({ where: { userId, box: { gte: 3 } } }),
  ]);
  const todayTopics = new Set(todayItems.map((i) => i.topicId).filter(Boolean));
  const keys = g.examCode === 'sat' ? ['math', 'rw'] : ['listening', 'reading', 'writing', 'speaking'];
  const skills: SkillsRes['skills'] = keys.map((key) => {
    const nodes = topics
      .filter((t) => t.skill === key)
      .map((t) => {
        const m = mastery[t.id];
        const pct = m && m.n > 0 ? Math.round(m.m * 100) : null;
        return { topicId: t.id, title: t.title, pct, state: todayTopics.has(t.id) ? ('today' as const) : pct !== null && pct >= 70 ? ('mastered' as const) : ('ahead' as const) };
      });
    const known = nodes.map((n) => n.pct).filter((x): x is number => x !== null);
    return { key, name: SKILL_NAMES[key], pct: known.length ? Math.round(known.reduce((a, b) => a + b, 0) / known.length) : null, nodes };
  });
  skills.push({ key: 'vocab', name: SKILL_NAMES.vocab, pct: Math.min(100, Math.round((learned / VOCAB_TARGET) * 100)), nodes: [] });
  return { skills, changes: progress.changes, week: progress.week };
}
