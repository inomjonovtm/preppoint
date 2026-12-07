import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { addDaysStr, tashkentDayStartOf, tashkentMonth, tashkentToday, type AdminAiUsage, type AdminBroadcast, type AdminDashboard, type AdminPlanHealth } from '@marra/shared';
import { prisma } from '../../../db';
import { badRequest, notFound } from '../../../lib/errors';
import { settings } from '../../../services/settings';
import { monthSpend } from '../../../services/ai/budget';
import { planHealth } from '../../../services/planHealth';
import { audienceSize, type Segment } from '../../../services/broadcasts';
import { saveBotText, textDefs } from '../../../services/botContent';
import { configureBot, webhookUrl } from '../../../bot/bot';
import { config } from '../../../config';
import { audit, idParam, perm } from './helpers';

/** Dashboard, AI xarajati, bot matnlari va xabar tarqatish. */
export async function adminInsightRoutes(app: FastifyInstance) {
  app.get('/dashboard', { preHandler: perm('analytics.read') }, async (): Promise<AdminDashboard> => {
    const now = new Date();
    const today = tashkentToday(now);
    const dayStart = tashkentDayStartOf(today);
    const monthStart = tashkentDayStartOf(`${tashkentMonth(now)}-01`);
    const sum = async (from: Date) => {
      const rows = await prisma.payment.groupBy({ by: ['currency'], where: { status: 'paid', createdAt: { gte: from } }, _sum: { amount: true } });
      return { uzs: rows.find((r) => r.currency === 'UZS')?._sum.amount ?? 0, stars: rows.find((r) => r.currency === 'XTR')?._sum.amount ?? 0 };
    };
    const [users, newToday, active7d, activePro, revenueToday, revenueMonth, activeGoals, attemptsToday, aiCostMonth, subjects, published, signupsRaw] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { createdAt: { gte: dayStart } } }),
      prisma.user.count({ where: { lastSeenAt: { gte: new Date(now.getTime() - 7 * 86400_000) } } }),
      prisma.user.count({ where: { OR: [{ proUntil: { gt: now } }, { premiumUntil: { gt: now } }] } }),
      sum(dayStart),
      sum(monthStart),
      prisma.goal.count({ where: { active: true, examDate: { gt: today } } }),
      prisma.attempt.count({ where: { startedAt: { gte: dayStart } } }),
      monthSpend(now),
      prisma.subject.findMany({ where: { active: true }, orderBy: [{ examCode: 'asc' }, { sort: 'asc' }] }),
      prisma.test.groupBy({ by: ['subjectId', 'kind'], where: { status: 'published' }, _count: { _all: true } }),
      prisma.user.findMany({ where: { createdAt: { gte: tashkentDayStartOf(addDaysStr(today, -13)) } }, select: { createdAt: true } }),
    ]);
    const kinds = ['diagnostic', 'mock', 'practice'] as const;
    const contentGaps = subjects
      .map((s) => ({ examCode: s.examCode, subjectSlug: s.slug, subjectTitle: s.title, missing: kinds.filter((k) => !published.some((p) => p.subjectId === s.id && p.kind === k)) }))
      // SAT/IELTS: to'liq testlar bitta bo'limda turishi mumkin — imtihon bo'yicha jamlab tekshiriladi
      .filter((g) => g.missing.length);
    const signups = Array.from({ length: 14 }, (_, i) => addDaysStr(today, i - 13)).map((d) => ({ date: d, count: signupsRaw.filter((u) => tashkentToday(u.createdAt) === d).length }));
    return { users, newToday, active7d, activePro, revenueToday, revenueMonth, activeGoals, attemptsToday, aiCostMonth: Math.round(aiCostMonth * 100) / 100, aiBudget: settings.num('ai.monthlyBudgetUsd'), contentGaps, signups };
  });

  /** «AI reja»: kechki hisobotlar holati, orqada qolganlar (ism bilan — shuning uchun users.read), voronka, AI xarajati. */
  app.get('/plan-health', { preHandler: perm('users.read') }, async (): Promise<AdminPlanHealth> => planHealth());

  app.get('/ai/usage', { preHandler: perm('analytics.read') }, async (req): Promise<AdminAiUsage> => {
    const { month } = z.object({ month: z.string().regex(/^\d{4}-\d{2}$/).optional() }).parse(req.query);
    const m = month ?? tashkentMonth();
    const from = tashkentDayStartOf(`${m}-01`);
    const [y, mo] = m.split('-').map(Number);
    const to = tashkentDayStartOf(`${mo === 12 ? y + 1 : y}-${String(mo === 12 ? 1 : mo + 1).padStart(2, '0')}-01`);
    const [rows, statuses] = await Promise.all([
      prisma.aiUsage.findMany({ where: { createdAt: { gte: from, lt: to } }, orderBy: { createdAt: 'desc' } }),
      prisma.aiReview.groupBy({ by: ['status'], where: { createdAt: { gte: from, lt: to } }, _count: { _all: true } }),
    ]);
    const byDay = new Map<string, { cost: number; count: number }>();
    for (const r of rows) {
      const d = tashkentToday(r.createdAt);
      const x = byDay.get(d) ?? { cost: 0, count: 0 };
      x.cost += r.costUsd;
      x.count++;
      byDay.set(d, x);
    }
    const st = (s: string) => statuses.filter((x) => (s === 'queued' ? x.status === 'queued' || x.status === 'running' : x.status === s)).reduce((a, x) => a + x._count._all, 0);
    return {
      month: m,
      total: Math.round(rows.reduce((s, r) => s + r.costUsd, 0) * 10000) / 10000,
      budget: settings.num('ai.monthlyBudgetUsd'),
      reviews: { done: st('done'), failed: st('failed'), unavailable: st('unavailable'), queued: st('queued') },
      byDay: [...byDay.entries()].sort().map(([date, v]) => ({ date, cost: Math.round(v.cost * 10000) / 10000, count: v.count })),
      rows: rows.slice(0, 100).map((r) => ({ id: r.id, userId: r.userId, model: r.model, inputTokens: r.inputTokens, outputTokens: r.outputTokens, sttSeconds: r.sttSeconds, costUsd: r.costUsd, createdAt: r.createdAt.toISOString() })),
    };
  });

  // ── Bot ──
  const botGuard = { preHandler: perm('bot.manage') };
  app.get('/bot/texts', botGuard, async () => textDefs());
  app.put('/bot/texts', botGuard, async (req) => {
    const b = z.object({ key: z.string().min(2).max(60), value: z.string().max(4000).nullable() }).parse(req.body);
    await saveBotText(b.key, b.value);
    await audit(req, b.value === null ? 'reset' : 'update', 'bot_text', b.key);
    return textDefs();
  });
  /** Buyruqlar menyusi, tavsif va (webhook rejimida) webhook'ni Telegram bilan sinxronlash. */
  app.post('/bot/sync', botGuard, async (req) => {
    await configureBot(config.BOT_MODE === 'webhook' ? webhookUrl() : null);
    await audit(req, 'sync', 'bot', null);
    return { ok: true };
  });

  const segmentZ = z.object({ activeDays: z.number().int().min(1).max(365).optional(), tier: z.enum(['free', 'pro']).optional(), exam: z.enum(['sat', 'ielts', 'milliy', 'cefr']).optional() });
  const toRow = (b: { id: string; text: string; status: string; scheduledAt: Date; total: number; sent: number; failed: number; segment: unknown; createdBy: string; createdAt: Date }): AdminBroadcast => ({ ...b, segment: (b.segment ?? {}) as Segment, scheduledAt: b.scheduledAt.toISOString(), createdAt: b.createdAt.toISOString() });

  app.get('/bot/broadcasts', botGuard, async () => (await prisma.broadcast.findMany({ orderBy: { createdAt: 'desc' }, take: 100 })).map(toRow));
  app.post('/bot/broadcasts/estimate', botGuard, async (req) => ({ count: await audienceSize(segmentZ.parse(req.body ?? {})) }));
  app.post('/bot/broadcasts', botGuard, async (req) => {
    const b = z.object({ text: z.string().trim().min(1).max(3500), segment: segmentZ.default({}), scheduledAt: z.string().datetime().optional() }).parse(req.body);
    const esc = b.text.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!);
    const when = b.scheduledAt ? new Date(b.scheduledAt) : new Date();
    if (when.getTime() < Date.now() - 60_000) throw badRequest("O'tgan vaqtga rejalashtirib bo'lmaydi");
    const row = await prisma.broadcast.create({ data: { text: esc, segment: b.segment, scheduledAt: when, createdBy: req.admin.email } });
    await audit(req, 'create', 'broadcast', row.id, { segment: b.segment, scheduledAt: when });
    return toRow(row);
  });
  app.post('/bot/broadcasts/:id/cancel', botGuard, async (req) => {
    const { id } = idParam.parse(req.params);
    const r = await prisma.broadcast.updateMany({ where: { id, status: { in: ['scheduled', 'sending'] } }, data: { status: 'cancelled', finishedAt: new Date() } });
    if (!r.count) throw notFound("Bekor qilinadigan xabar yo'q");
    await audit(req, 'cancel', 'broadcast', id);
    return { ok: true };
  });
}
