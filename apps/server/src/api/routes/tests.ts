import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { EXAM_CODES, addDaysStr, drillTopicTotals, formatScore, isExamCode, tashkentToday, type AttemptAnalysis, type DrillItem, type AttemptRes, type RecentAttempt, type ExamCode, type ResultView, type StatsRes, type SubjectView, type TestCard } from '@marra/shared';
import { prisma } from '../../db';
import { badRequest, notFound, rateLimited } from '../../lib/errors';
import { hit } from '../../lib/rateLimit';
import { getAttempt, nextSection, saveAnswers, startAttempt, submitAttempt } from '../../services/attempts';
import { steerOf } from '../../services/goals';
import { saveSpeaking } from '../../services/media';
import '../../services/ai/review';
// AI tahlil: yakunlash hook'i review'dan keyin ro'yxatdan o'tadi (Writing/Speaking navbati ko'rinsin)
import { attemptAnalysis } from '../../services/testAnalysis';
import { activeExamPasses, examProOf, hasExamPro } from '../../services/subscription';
import { scoreOf } from '../../services/goalSummary';
import { testDifficulties, testScope } from '../../services/plans';
import { levelOf } from '../../services/testLevel';
import { resultLocked } from '../../services/access';
import { settings } from '../../services/settings';
import { computeStreak } from '../../services/streak';

const idZ = z.object({ id: z.string().min(1).max(40) });
const examZ = z.enum(EXAM_CODES as [ExamCode, ...ExamCode[]]);
const ANSWERS_MAX = 200 * 1024;

export async function testRoutes(app: FastifyInstance) {
  app.get('/subjects', async (req): Promise<SubjectView[]> => {
    const { exam } = z.object({ exam: examZ }).parse(req.query);
    const rows = await prisma.subject.findMany({ where: { examCode: exam, active: true }, orderBy: { sort: 'asc' }, include: { _count: { select: { tests: { where: { status: 'published' } } } } } });
    // yashirin fanlar ham qaytadi (mavjud maqsadlar uchun) — onboarding `hidden` ni o'tkazib yuboradi
    return rows.map((s) => ({ id: s.id, examCode: exam, slug: s.slug, title: s.title, testCount: s._count.tests, hidden: s.hidden, steerTo: s.hidden ? steerOf(exam, s.slug) : null }));
  });

  app.get('/tests', async (req): Promise<TestCard[]> => {
    const q = z.object({ exam: examZ, subject: z.string().max(40).optional(), variant: z.enum(['academic', 'general']).optional() }).parse(req.query);
    const user = await prisma.user.findUniqueOrThrow({ where: { id: req.userId } });
    // ro'yxat bitta imtihonniki — shu imtihon uchun Pro
    const pro = await hasExamPro(user, q.exam);
    const tests = await prisma.test.findMany({
      where: testScope({ examCode: q.exam, subjectSlug: q.subject ?? null, variant: q.variant ?? null }),
      orderBy: [{ kind: 'asc' }, { sort: 'asc' }, { createdAt: 'asc' }],
      include: { sections: { select: { _count: { select: { questions: true } } } } },
    });
    // mashqlar: mavzu nomi va daraja (Mavzular ekrani guruhlashi uchun)
    const topicIds = [...new Set(tests.map((t) => t.topicId).filter((x): x is string => !!x))];
    const [difficulty, topics] = await Promise.all([
      testDifficulties(tests.filter((t) => t.kind === 'practice').map((t) => t.id)),
      topicIds.length ? prisma.topic.findMany({ where: { id: { in: topicIds } }, select: { id: true, title: true } }) : Promise.resolve([]),
    ]);
    const topicTitle = new Map(topics.map((x) => [x.id, x.title]));
    const attempts = await prisma.attempt.findMany({ where: { userId: req.userId, testId: { in: tests.map((t) => t.id) } }, orderBy: { startedAt: 'desc' }, select: { id: true, testId: true, status: true, result: true } });
    const exam = q.exam;
    const mocksFree = settings.num('free.mocksPerMonth') > 0;
    return tests.map((t) => {
      const mine = attempts.filter((a) => a.testId === t.id);
      // tekin: daraja testi natijasi (balli) ham yopiq
      const scores = resultLocked(t.kind, pro) ? [] : mine.map((a) => scoreOf(a.result)).filter((v): v is number => v !== null);
      const best = scores.length ? Math.max(...scores) : null;
      return {
        id: t.id,
        subjectId: t.subjectId,
        title: t.title,
        kind: t.kind as TestCard['kind'],
        minutes: t.minutes,
        questionCount: t.sections.reduce((s, x) => s + x._count.questions, 0),
        pro: t.pro,
        // tekin: Pro test va (tekin mock limiti 0 bo'lsa) mocklar qulf; daraja testi doim boshlanadi
        locked: !pro && t.kind !== 'diagnostic' && (t.pro || (t.kind === 'mock' && !mocksFree)),
        best: best === null ? null : t.kind === 'practice' ? `${Math.round(best)}%` : formatScore(exam, best),
        lastAttemptId: mine.find((a) => a.status === 'submitted')?.id ?? null,
        inProgressAttemptId: mine.find((a) => a.status === 'in_progress')?.id ?? null,
        topicId: t.topicId && topicTitle.has(t.topicId) ? t.topicId : null,
        topicTitle: (t.topicId && topicTitle.get(t.topicId)) || null,
        level: t.kind === 'practice' ? levelOf(t.title, difficulty.get(t.id)) : null,
      };
    });
  });

  app.post('/tests/:id/start', async (req) => {
    const { id } = idZ.parse(req.params);
    const { planItemId } = z.object({ planItemId: z.string().min(1).max(40).optional() }).parse(req.body ?? {});
    return startAttempt(req.userId, id, planItemId);
  });

  /** So'nggi 5 ta yakunlangan test (AI bo'limi: oxirgi test tahliliga havola). */
  app.get('/attempts/recent', async (req): Promise<RecentAttempt[]> => {
    const rows = await prisma.attempt.findMany({
      where: { userId: req.userId, status: 'submitted' },
      orderBy: { submittedAt: 'desc' },
      take: 5,
      select: { id: true, kind: true, startedAt: true, submittedAt: true, aiAnalysis: true, test: { select: { title: true } } },
    });
    return rows.map((r) => ({ id: r.id, title: r.test.title, kind: r.kind as RecentAttempt['kind'], submittedAt: (r.submittedAt ?? r.startedAt).toISOString(), analysis: r.aiAnalysis !== null }));
  });

  app.get('/attempts/:id', async (req): Promise<AttemptRes> => getAttempt(idZ.parse(req.params).id, req.userId));

  app.put('/attempts/:id/answers', async (req) => {
    const { id } = idZ.parse(req.params);
    if (!(await hit(req.userId, 'answers'))) throw rateLimited();
    const { answers } = z.object({ answers: z.record(z.string().max(40), z.unknown()) }).parse(req.body);
    if (JSON.stringify(answers).length > ANSWERS_MAX) throw badRequest('Javoblar juda katta');
    return saveAnswers(id, req.userId, answers);
  });

  /** Speaking: yozilgan ovoz (base64, ≤ 3 MB). Javob sifatida { mediaId, seconds } saqlanadi. */
  app.post('/attempts/:id/speaking/:questionId', { bodyLimit: 5 * 1024 * 1024 }, async (req) => {
    const { id, questionId } = z.object({ id: z.string().min(1).max(40), questionId: z.string().min(1).max(40) }).parse(req.params);
    if (!(await hit(req.userId, 'upload'))) throw rateLimited();
    const b = z.object({ mime: z.string().max(80), data: z.string().max(4_500_000), seconds: z.number().min(1).max(900) }).parse(req.body);
    return saveSpeaking(req.userId, id, questionId, b);
  });

  /**
   * Ketma-ket test (format ≠ standard): joriy bosqichni yopish / tanaffusni o'tkazib yuborish. Body: SectionNextReq.
   * Javob: keyingi bosqich AttemptView yoki (oxirgi bosqich bo'lsa) ResultView.
   */
  app.post('/attempts/:id/section/next', async (req): Promise<AttemptRes> => {
    const { id } = idZ.parse(req.params);
    if (!(await hit(req.userId, 'answers'))) throw rateLimited();
    const b = z.object({ step: z.number().int().min(0).max(100).optional(), answers: z.record(z.string().max(40), z.unknown()).optional() }).parse(req.body ?? {});
    if (b.answers && JSON.stringify(b.answers).length > ANSWERS_MAX) throw badRequest('Javoblar juda katta');
    return nextSection(id, req.userId, b);
  });

  app.post('/attempts/:id/submit', async (req): Promise<ResultView> => submitAttempt(idZ.parse(req.params).id, req.userId));

  /** AI tahlil (Pro): keshdagisi yoki yangi — AttemptAnalysis. 402 Pro yo'q / qulf natija, 409 Writing/Speaking baholanmoqda, 503 AI o'chiq. */
  app.post('/attempts/:id/analysis', async (req): Promise<AttemptAnalysis> => {
    const { id } = idZ.parse(req.params);
    if (!(await hit(req.userId, 'tutor'))) throw rateLimited();
    return attemptAnalysis(id, req.userId);
  });

  app.get('/stats', async (req): Promise<StatsRes> => {
    const { goalId } = z.object({ goalId: z.string().min(1).max(40).optional() }).parse(req.query);
    const user = await prisma.user.findUniqueOrThrow({ where: { id: req.userId } });
    const goal = goalId ? await prisma.goal.findFirst({ where: { id: goalId, userId: req.userId } }) : null;
    if (goalId && !goal) throw notFound('Maqsad topilmadi');
    const attempts = await prisma.attempt.findMany({
      where: { userId: req.userId, status: 'submitted', ...(goal ? { goalId: goal.id } : {}) },
      orderBy: { submittedAt: 'asc' },
      select: { kind: true, submittedAt: true, result: true, test: { select: { subject: { select: { examCode: true } } } } },
    });
    // ball tarixi (daraja testi, mock) va mavzular — Pro (har urinish o'z imtihoni bo'yicha); tekin foydalanuvchida bo'sh / null
    const passes = await activeExamPasses(req.userId);
    const proFor = (a: (typeof attempts)[number]) => examProOf(user, passes, a.test.subject.examCode);
    const pro = goal ? examProOf(user, passes, goal.examCode) : examProOf(user, passes, null) || passes.length > 0;
    const scores = attempts
      .filter((a) => proFor(a) && a.kind !== 'practice' && scoreOf(a.result) !== null)
      .map((a) => {
        const v = scoreOf(a.result)!;
        const exam = isExamCode(a.test.subject.examCode) ? a.test.subject.examCode : 'milliy';
        return { date: tashkentToday(a.submittedAt!), value: v, display: formatScore(exam, v), kind: a.kind };
      });
    let topics: StatsRes['topics'] = null;
    if (pro) {
      const agg = new Map<string, { title: string; correct: number; total: number }>();
      for (const a of attempts.filter(proFor)) for (const t of ((a.result as { topics?: { topicId: string; title: string; correct: number; total: number }[] } | null)?.topics ?? [])) {
        const x = agg.get(t.topicId) ?? { title: t.title, correct: 0, total: 0 };
        x.correct += t.correct;
        x.total += t.total;
        agg.set(t.topicId, x);
      }
      // smart mashq javoblari ham mavzu statistikasiga kiradi (qayta urinishlarsiz)
      const drills = await prisma.drill.findMany({ where: { userId: req.userId, ...(goal ? { goalId: goal.id } : {}) }, orderBy: { startedAt: 'desc' }, take: 300, select: { items: true, examCode: true } });
      const dAgg = new Map<string, { correct: number; total: number }>();
      for (const d of drills.filter((d) => examProOf(user, passes, d.examCode)))
        for (const t of drillTopicTotals((d.items as unknown as DrillItem[]) ?? [])) {
          const x = dAgg.get(t.topicId) ?? { correct: 0, total: 0 };
          dAgg.set(t.topicId, { correct: x.correct + t.correct, total: x.total + t.total });
        }
      if (dAgg.size) {
        const titles = new Map((await prisma.topic.findMany({ where: { id: { in: [...dAgg.keys()] } }, select: { id: true, title: true } })).map((t) => [t.id, t.title]));
        for (const [id, v] of dAgg) {
          const title = titles.get(id);
          if (!title) continue;
          const x = agg.get(id) ?? { title, correct: 0, total: 0 };
          agg.set(id, { title: x.title, correct: x.correct + v.correct, total: x.total + v.total });
        }
      }
      topics = [...agg.values()].filter((x) => x.total > 0).map((x) => ({ title: x.title, accuracy: Math.round((x.correct / x.total) * 100), total: x.total })).sort((a, b) => a.accuracy - b.accuracy);
    }
    // faol kunlar (Toshkent): test yakunlangan yoki xatolar daftarida javob berilgan — foydalanuvchi bo'yicha (maqsad filtrisiz)
    const today = tashkentToday();
    const days = await prisma.$queryRaw<{ d: string }[]>`
      SELECT DISTINCT to_char(submitted_at + interval '5 hours', 'YYYY-MM-DD') AS d FROM attempts WHERE user_id = ${req.userId} AND status = 'submitted' AND submitted_at IS NOT NULL
      UNION
      SELECT DISTINCT to_char(created_at + interval '5 hours', 'YYYY-MM-DD') AS d FROM events WHERE user_id = ${req.userId} AND name IN ('review_answer', 'drill_answer')`;
    const active = days.map((r) => r.d);
    const s = computeStreak(active, today);
    const from = addDaysStr(today, -27);
    const recent = (d: string) => d >= from && d <= today;
    return { scores, topics, streak: s.streak, testsDone: attempts.length, freezesLeft: s.freezesLeft, activeDays: active.filter(recent).sort(), frozenDays: s.frozenDays.filter(recent) };
  });
}

/** Test rasmlari va audiolari (kirishsiz: <img>/<audio> sarlavha yubora olmaydi; id taxmin qilinmaydi). */
export async function mediaRoutes(app: FastifyInstance) {
  app.get('/media/:id', async (req, reply) => {
    const { id } = idZ.parse(req.params);
    const m = await prisma.media.findUnique({ where: { id } });
    // foydalanuvchi yozgan Speaking audiosi ochiq berilmaydi
    if (!m || m.ownerId) throw notFound();
    return reply.header('content-type', m.mime).header('cache-control', 'public, max-age=31536000, immutable').send(Buffer.from(m.bytes));
  });
}
