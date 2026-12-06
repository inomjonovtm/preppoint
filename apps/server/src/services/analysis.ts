import { gradeAnswer, type AdminQuestionStat, type AdminTestAnalysis, type QuestionType } from '@marra/shared';
import { prisma } from '../db';
import { notFound } from '../lib/errors';
import { loadTree } from './content';
import { isAnswered } from './review';

/**
 * Test savollari tahlili (admin): yakunlangan urinishlarning javoblari va saqlangan baholari (result.marks) bo'yicha.
 *  - correctPct — javob berganlar ichida to'g'ri javoblar ulushi, %;
 *  - choices — tanlangan variant/javob → necha marta;
 *  - discrimination — umumiy natija bo'yicha yuqori va past 27% guruhlarda to'g'ri javob ulushlari farqi
 *    (−1..1); kamida MIN_FOR_DISCRIMINATION urinish bo'lmasa — null.
 */

const AUTO = new Set(['single', 'multi', 'tfng', 'ynng', 'short', 'matching']);
export const MIN_FOR_DISCRIMINATION = 10;
const MAX_ATTEMPTS = 5000;
const MAX_CHOICES = 30;

const norm = (v: unknown) =>
  String(v ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .slice(0, 60);

function choiceKey(type: string, v: unknown): string {
  if (type === 'multi' && Array.isArray(v)) return [...new Set(v.map(norm))].sort().join(',');
  if (type === 'matching' && v && typeof v === 'object' && !Array.isArray(v))
    return Object.entries(v as Record<string, unknown>)
      .sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true }))
      .map(([k, x]) => `${k}:${norm(x)}`)
      .join(',');
  return norm(Array.isArray(v) ? v.join(',') : v);
}

function capChoices(c: Map<string, number>): Record<string, number> {
  const rows = [...c.entries()].sort((a, b) => b[1] - a[1]);
  if (rows.length <= MAX_CHOICES) return Object.fromEntries(rows);
  const head = rows.slice(0, MAX_CHOICES - 1);
  const rest = rows.slice(MAX_CHOICES - 1).reduce((s, [, n]) => s + n, 0);
  return Object.fromEntries([...head, ['…', rest]]);
}

const round1 = (n: number) => Math.round(n * 10) / 10;
const round2 = (n: number) => Math.round(n * 100) / 100;

export async function testAnalysis(testId: string): Promise<AdminTestAnalysis> {
  const t = await loadTree(testId);
  if (!t) throw notFound('Test topilmadi');
  const questions = [...t.sections].sort((a, b) => a.sort - b.sort).flatMap((s) => [...s.questions].sort((a, b) => a.sort - b.sort));
  const rows = await prisma.attempt.findMany({ where: { testId, status: 'submitted' }, orderBy: { submittedAt: 'desc' }, take: MAX_ATTEMPTS, select: { answers: true, result: true } });

  const attempts = rows.map((a) => {
    const answers = (a.answers ?? {}) as Record<string, unknown>;
    const stored = ((a.result as { marks?: Record<string, boolean | null> } | null)?.marks ?? {}) as Record<string, boolean | null>;
    const marks: Record<string, boolean> = {};
    let total = 0;
    for (const q of questions) {
      if (!AUTO.has(q.type)) continue;
      const m = typeof stored[q.id] === 'boolean' ? (stored[q.id] as boolean) : gradeAnswer(q.type as QuestionType, q.correct, answers[q.id]);
      marks[q.id] = m;
      if (m) total++;
    }
    const r = a.result as { correctCount?: number; questionCount?: number } | null;
    const pct = r && typeof r.correctCount === 'number' && r.questionCount ? (100 * r.correctCount) / r.questionCount : null;
    return { answers, marks, total, pct };
  });

  const n = attempts.length;
  const ranked = [...attempts].sort((a, b) => b.total - a.total);
  const g = Math.max(1, Math.round(n * 0.27));
  const top = ranked.slice(0, g);
  const bottom = ranked.slice(n - g);
  const share = (group: typeof attempts, qid: string) => group.filter((a) => a.marks[qid]).length / group.length;

  const reports = await prisma.questionReport.groupBy({ by: ['questionId'], where: { questionId: { in: questions.map((q) => q.id) }, status: 'open' }, _count: { _all: true } });
  const reportsBy = new Map(reports.map((r) => [r.questionId, r._count._all]));

  const stats: AdminQuestionStat[] = questions.map((q, i) => {
    const auto = AUTO.has(q.type);
    const choices = new Map<string, number>();
    let answered = 0;
    let correct = 0;
    for (const a of attempts) {
      const v = a.answers[q.id];
      if (!isAnswered(v)) continue;
      answered++;
      if (a.marks[q.id]) correct++;
      if (auto) {
        const k = choiceKey(q.type, v);
        choices.set(k, (choices.get(k) ?? 0) + 1);
      }
    }
    return {
      questionId: q.id,
      n: i + 1,
      type: q.type,
      prompt: q.prompt.length > 200 ? `${q.prompt.slice(0, 200)}…` : q.prompt,
      answered,
      correctPct: auto && answered ? round1((100 * correct) / answered) : null,
      choices: capChoices(choices),
      discrimination: auto && n >= MIN_FOR_DISCRIMINATION ? round2(share(top, q.id) - share(bottom, q.id)) : null,
      reports: reportsBy.get(q.id) ?? 0,
    };
  });

  const pcts = attempts.map((a) => a.pct).filter((v): v is number => v !== null);
  return { testId, attempts: n, avgPct: pcts.length ? round1(pcts.reduce((s, x) => s + x, 0) / pcts.length) : null, questions: stats };
}
