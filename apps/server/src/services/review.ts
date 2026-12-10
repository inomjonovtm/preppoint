import { addDaysStr, gradeAnswer, isExamCode, tashkentToday, type ExamCode, type QuestionType, type ReviewAnswerRes, type ReviewItem, type ReviewNextRes, type ReviewSummary } from '@marra/shared';
import type { Prisma } from '@prisma/client';
import { prisma } from '../db';
import { notFound } from '../lib/errors';
import { log } from '../lib/log';
import { mediaUrl, onAttemptSubmitted, questionPublic, transcriptHidden } from './attempts';
import { hasExamPro } from './subscription';

/**
 * Xatolar daftari (oraliqli takrorlash). Bot va API shu funksiyalardan foydalanadi.
 *  - Urinish yakunlanganda (onAttemptSubmitted) avtomatik tekshiriladigan savollardagi xato javoblar daftarga
 *    tushadi: 0-quti, ertaga. Javobsiz qoldirilganlar tushmaydi.
 *  - To'g'ri javob kartani bir quti yuqoriga ko'taradi: keyingi takrorlash 1, 3, 7, 14, 30 kundan keyin
 *    (0..4-qutilar), 5-quti — o'zlashtirilgan. Xato — 0-quti, ertaga, lapses+1.
 *  - Sanalar Toshkent kuni (`YYYY-MM-DD`).
 * Modul yuklanganda hook ro'yxatdan o'tadi — API (routes/learn.ts) va worker (worker/jobs.ts) uni import qiladi.
 */

/** Quti → keyingi takrorlashgacha kunlar (0..4). 5-quti — o'zlashtirilgan. */
export const REVIEW_INTERVALS = [1, 3, 7, 14, 30] as const;
export const MASTERED_BOX = 5;

const AUTO_TYPES = new Set<QuestionType>(['single', 'multi', 'tfng', 'ynng', 'short', 'matching']);

/** Javob berilganmi (bo'sh satr, bo'sh massiv/obyekt — yo'q). */
export const isAnswered = (v: unknown): boolean =>
  v !== null &&
  v !== undefined &&
  !(typeof v === 'string' && v.trim() === '') &&
  !(Array.isArray(v) && v.length === 0) &&
  !(typeof v === 'object' && !Array.isArray(v) && Object.keys(v as object).length === 0);

/** Keyingi holat: to'g'ri — +1 quti, xato — 0-quti (ertaga). */
export function scheduleReview(box: number, correct: boolean, today: string): { box: number; dueOn: string | null; mastered: boolean } {
  if (!correct) return { box: 0, dueOn: addDaysStr(today, REVIEW_INTERVALS[0]), mastered: false };
  const next = Math.min(MASTERED_BOX, Math.max(0, box) + 1);
  if (next >= MASTERED_BOX) return { box: MASTERED_BOX, dueOn: null, mastered: true };
  return { box: next, dueOn: addDaysStr(today, REVIEW_INTERVALS[next]), mastered: false };
}

onAttemptSubmitted(async (attempt, test, isPro) => {
  // tekin foydalanuvchining daraja testi natijasi yopiq — xatolari ham daftar orqali bilinmasin
  if (test.kind === 'diagnostic' && !isPro) return;
  try {
    const answers = (attempt.answers ?? {}) as Record<string, unknown>;
    const examCode = isExamCode(test.subject.examCode) ? test.subject.examCode : 'milliy';
    const dueOn = addDaysStr(tashkentToday(), REVIEW_INTERVALS[0]);
    const wrong = test.sections
      .flatMap((s) => s.questions)
      .filter((q) => AUTO_TYPES.has(q.type as QuestionType) && isAnswered(answers[q.id]) && !gradeAnswer(q.type as QuestionType, q.correct, answers[q.id]));
    if (!wrong.length) return;
    await prisma.$transaction(
      wrong.map((q) =>
        prisma.reviewCard.upsert({
          where: { userId_questionId: { userId: attempt.userId, questionId: q.id } },
          create: { userId: attempt.userId, questionId: q.id, examCode, box: 0, dueOn },
          update: { box: 0, dueOn, lapses: { increment: 1 } },
        }),
      ),
    );
  } catch (err) {
    // daftar — qo'shimcha imkoniyat: xatosi natijani yozishni to'xtatmasin
    log.warn({ err, attempt: attempt.id }, 'review cards failed');
  }
});

/** Karta hali amalda: savol nashr qilingan testda yoki AI savollar bazasida (nashrdan olingan test kartalari yashiriladi). */
const LIVE = { question: { section: { test: { OR: [{ status: 'published' }, { status: 'draft', meta: { path: ['aiBank'], equals: true } }] } } } } satisfies Prisma.ReviewCardWhereInput;

/** Muddati kelgan, o'zlashtirilmagan kartalar. */
function dueWhere(userId: string, today: string, exam?: ExamCode): Prisma.ReviewCardWhereInput {
  return { userId, box: { lt: MASTERED_BOX }, dueOn: { lte: today }, ...(exam ? { examCode: exam } : {}), ...LIVE };
}

export async function reviewSummary(userId: string): Promise<ReviewSummary> {
  const today = tashkentToday();
  const [total, mastered, byExam] = await Promise.all([
    prisma.reviewCard.count({ where: { userId, ...LIVE } }),
    prisma.reviewCard.count({ where: { userId, box: { gte: MASTERED_BOX }, ...LIVE } }),
    prisma.reviewCard.groupBy({ by: ['examCode'], where: dueWhere(userId, today), _count: { _all: true } }),
  ]);
  const list = byExam.filter((x) => isExamCode(x.examCode)).map((x) => ({ examCode: x.examCode as ExamCode, due: x._count._all }));
  return { due: list.reduce((s, x) => s + x.due, 0), total, mastered, byExam: list };
}

export async function nextReview(userId: string, opts: { exam?: ExamCode; limit?: number } = {}): Promise<ReviewNextRes> {
  const today = tashkentToday();
  const limit = Number.isFinite(opts.limit) ? Math.min(20, Math.max(1, Math.floor(opts.limit!))) : 10;
  const where = dueWhere(userId, today, opts.exam);
  const [cards, due] = await Promise.all([
    prisma.reviewCard.findMany({
      where,
      orderBy: [{ dueOn: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }],
      take: limit,
      include: { question: { include: { topic: { select: { title: true } }, section: { include: { passage: true, test: { select: { subject: { select: { title: true } } } } } } } } },
    }),
    prisma.reviewCard.count({ where }),
  ]);
  const items: ReviewItem[] = cards.map((c, i) => {
    const q = c.question;
    return {
      cardId: c.id,
      examCode: isExamCode(c.examCode) ? c.examCode : 'milliy',
      subjectTitle: q.section.test.subject.title,
      topicTitle: q.topic?.title ?? null,
      box: c.box,
      lapses: c.lapses,
      question: questionPublic(q, i + 1),
      passage: q.section.passage && !transcriptHidden(q.section) ? { title: q.section.passage.title, body: q.section.passage.body } : null,
      audioUrl: mediaUrl(q.section.audioMediaId),
    };
  });
  return { items, due };
}

export async function answerReview(userId: string, cardId: string, answer: unknown): Promise<ReviewAnswerRes> {
  const card = await prisma.reviewCard.findFirst({ where: { id: cardId, userId }, include: { question: true } });
  if (!card) throw notFound('Karta topilmadi');
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  const q = card.question;
  const correct = gradeAnswer(q.type as QuestionType, q.correct, answer);
  const today = tashkentToday();

  let box = card.box;
  let nextDue: string | null = box >= MASTERED_BOX ? null : card.dueOn;
  // muddati kelmagan (yoki o'zlashtirilgan) karta: jadval o'zgarmaydi — ikki marta bosish qutini ikki pog'ona ko'tarmasin
  if (card.box < MASTERED_BOX && card.dueOn <= today) {
    const s = scheduleReview(card.box, correct, today);
    // shartli yangilash: parallel ikki javobdan faqat bittasi hisoblanadi
    const upd = await prisma.reviewCard.updateMany({
      where: { id: card.id, box: card.box, dueOn: card.dueOn },
      data: {
        box: s.box,
        // o'zlashtirilgan karta navbatga qaytmaydi (box < 5 sharti); sana faqat ma'lumot uchun
        dueOn: s.dueOn ?? addDaysStr(today, REVIEW_INTERVALS[REVIEW_INTERVALS.length - 1]),
        reviews: { increment: 1 },
        lastAt: new Date(),
        ...(correct ? {} : { lapses: { increment: 1 } }),
      },
    });
    if (upd.count) {
      box = s.box;
      nextDue = s.dueOn;
    }
  }
  // faollik (ketma-ketlik uchun) — kutib yoziladi, /stats darhol ko'rsin
  await prisma.event.create({ data: { userId, name: 'review_answer', props: { correct, box } } }).catch((err) => log.warn({ err }, 'review event failed'));

  // karta imtihoni uchun Pro (umumiy Pro yoki shu imtihon Pro'si)
  const pro = await hasExamPro(user, card.examCode);
  return {
    correct,
    right: pro ? (q.correct as unknown) : null,
    explanation: pro ? q.explanation : null,
    proLocked: !pro,
    box,
    nextDue,
    mastered: box >= MASTERED_BOX,
  };
}
