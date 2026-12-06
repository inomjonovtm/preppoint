import { addDaysStr, tashkentToday, type ReviewAnswerRes, type ReviewItem, type ReviewNextRes, type ReviewSummary, type ReferralRes, type ReportReq } from '@marra/shared';

/**
 * Bot testlari uchun: services/{review,referral,reports}.ts hali «not implemented» bo'lsa — shu soddalashtirilgan,
 * lekin haqiqiy bazadan foydalanadigan o'rinbosarlar ishlatiladi. Haqiqiy funksiyalar yozilgach (ular «not implemented»
 * tashlamaydi) testlar avtomatik ravishda haqiqiylariga o'tadi — `pick()`.
 */

export async function pick<T extends object>(real: T, probe: (m: T) => Promise<unknown>, fake: T): Promise<T> {
  try {
    await probe(real);
    return real;
  } catch (err) {
    return /not implemented/i.test((err as Error).message ?? '') ? fake : real;
  }
}

const db = async () => (await import('../../src/db')).prisma;
const INTERVALS = [1, 3, 7, 14, 30];

export const fakeReview = {
  async reviewSummary(userId: string): Promise<ReviewSummary> {
    const prisma = await db();
    const today = tashkentToday();
    const [due, total, mastered] = await Promise.all([
      prisma.reviewCard.count({ where: { userId, dueOn: { lte: today }, box: { lt: 5 } } }),
      prisma.reviewCard.count({ where: { userId } }),
      prisma.reviewCard.count({ where: { userId, box: { gte: 5 } } }),
    ]);
    return { due, total, mastered, byExam: [] };
  },
  async nextReview(userId: string, opts: { limit?: number } = {}): Promise<ReviewNextRes> {
    const prisma = await db();
    const today = tashkentToday();
    const where = { userId, dueOn: { lte: today }, box: { lt: 5 } };
    const [cards, due] = await Promise.all([
      prisma.reviewCard.findMany({ where, orderBy: [{ dueOn: 'asc' }, { createdAt: 'asc' }], take: opts.limit ?? 10, include: { question: { include: { topic: true, section: { include: { passage: true, test: { include: { subject: true } } } } } } } }),
      prisma.reviewCard.count({ where }),
    ]);
    const items: ReviewItem[] = cards.map((c, k) => ({
      cardId: c.id,
      examCode: c.examCode as ReviewItem['examCode'],
      subjectTitle: c.question.section.test.subject.title,
      topicTitle: c.question.topic?.title ?? null,
      box: c.box,
      lapses: c.lapses,
      question: { id: c.question.id, n: k + 1, type: c.question.type as ReviewItem['question']['type'], prompt: c.question.prompt, options: c.question.options, imageUrl: c.question.mediaId ? `/api/media/${c.question.mediaId}` : null, points: c.question.points },
      passage: c.question.section.passage ? { title: c.question.section.passage.title, body: c.question.section.passage.body } : null,
      audioUrl: c.question.section.audioMediaId ? `/api/media/${c.question.section.audioMediaId}` : null,
    }));
    return { items, due };
  },
  async answerReview(userId: string, cardId: string, answer: unknown): Promise<ReviewAnswerRes> {
    const prisma = await db();
    const card = await prisma.reviewCard.findFirst({ where: { id: cardId, userId }, include: { question: true, user: true } });
    if (!card) throw Object.assign(new Error('Karta topilmadi'), { status: 404 });
    const right = card.question.correct as unknown;
    const norm = (v: unknown) => (Array.isArray(v) ? [...v].map(String).sort().join(',') : String(v ?? '').trim().toLowerCase());
    const correct = Array.isArray(right) && card.question.type === 'short' ? right.some((r) => norm(r) === norm(answer)) : norm(right) === norm(answer);
    const box = correct ? Math.min(5, card.box + 1) : 0;
    const mastered = box >= 5;
    const nextDue = mastered ? null : addDaysStr(tashkentToday(), correct ? INTERVALS[Math.min(card.box, 4)] : 1);
    await prisma.reviewCard.update({ where: { id: card.id }, data: { box, dueOn: nextDue ?? '9999-12-31', lapses: correct ? card.lapses : card.lapses + 1, reviews: card.reviews + 1, lastAt: new Date() } });
    const pro = !!card.user.proUntil && card.user.proUntil.getTime() > Date.now();
    return { correct, right: pro ? right : null, explanation: pro ? card.question.explanation : null, proLocked: !pro, box, nextDue, mastered };
  },
};

export const fakeReferral = {
  async attachReferrer(userId: string, code: string): Promise<boolean> {
    const prisma = await db();
    const ref = await prisma.user.findUnique({ where: { refCode: code } });
    if (!ref || ref.id === userId) return false;
    const r = await prisma.user.updateMany({ where: { id: userId, referredById: null }, data: { referredById: ref.id } });
    return r.count > 0;
  },
  async referralInfo(userId: string): Promise<ReferralRes> {
    const prisma = await db();
    let u = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (!u.refCode) u = await prisma.user.update({ where: { id: userId }, data: { refCode: `c${u.id.slice(-7)}` } });
    const [invited, rewarded] = await Promise.all([prisma.user.count({ where: { referredById: userId } }), prisma.user.count({ where: { referredById: userId, referralRewardedAt: { not: null } } })]);
    return { link: `https://t.me/marrauzbot?start=ref_${u.refCode}`, code: u.refCode!, invited, rewarded, rewardDays: 3, enabled: true };
  },
  async maybeRewardReferral(): Promise<void> {},
};

export const fakeReports = {
  async reportQuestion(userId: string, questionId: string, req: ReportReq): Promise<void> {
    const prisma = await db();
    await prisma.questionReport.upsert({
      where: { questionId_userId: { questionId, userId } },
      create: { questionId, userId, reason: req.reason, text: req.text ?? '' },
      update: { reason: req.reason, text: req.text ?? '', status: 'open' },
    });
  },
};
