import type { FastifyInstance } from 'fastify';
import { prisma } from '../../src/db';
import { signUserToken } from '../../src/auth/jwt';
import { seedCatalog } from '../../prisma/seed';

/** Imtihon jadvallarini tozalaydi (katalog qayta yoziladi). */
export async function resetDb(): Promise<void> {
  await prisma.$executeRawUnsafe(
    'TRUNCATE ai_usage, ai_reviews, attempts, plan_items, goals, questions, test_sections, passages, tests, topics, subjects, exams, exam_dates, media, payment_orders, payments, subscriptions, welcome_grants, users, settings, events RESTART IDENTITY CASCADE',
  );
  await seedCatalog(prisma);
}

/**
 * Yumshoq paywall (2026-12-07 gacha bo'lgan rejim): `paywall.hard = false` va tekin mashqlar kuniga `practicePerDay` ta.
 * Tekin limitlar va botdagi tekin test oqimini sinovchi eski testlar uchun.
 */
export async function softPaywall(practicePerDay = 3): Promise<void> {
  const { loadSettings } = await import('../../src/services/settings');
  for (const [key, value] of [['paywall.hard', false], ['free.practicePerDay', practicePerDay]] as const)
    await prisma.setting.upsert({ where: { key }, create: { key, value }, update: { value } });
  await loadSettings(true);
}

/**
 * Eski (2026-12-06 gacha) bazadagi Milliy sertifikat imtihoni — katalogda endi yo'q. Milliy kodi (baholash, AI)
 * va olib tashlash skripti testlari uchun.
 */
export async function legacyMilliy(): Promise<void> {
  if (await prisma.exam.findUnique({ where: { code: 'milliy' } })) return;
  const subjects: { slug: string; title: string; hidden?: boolean; topics: string[] }[] = [
    { slug: 'matematika', title: 'Matematika', topics: ['Sonlar va hisoblash', 'Algebraik ifodalar', 'Tenglamalar'] },
    { slug: 'ona-tili', title: 'Ona tili va adabiyot', topics: ['Fonetika va imlo', 'Morfologiya'] },
    { slug: 'tarix', title: 'Tarix', topics: ['Qadimgi davr'] },
    { slug: 'kimyo', title: 'Kimyo', topics: ['Masalalar'] },
    { slug: 'ingliz-tili', title: 'Ingliz tili', hidden: true, topics: ['Reading'] },
  ];
  await prisma.exam.create({ data: { code: 'milliy', title: 'Milliy sertifikat', sort: 3 } });
  for (const [i, s] of subjects.entries()) {
    await prisma.subject.create({
      data: { examCode: 'milliy', slug: s.slug, title: s.title, sort: i, hidden: !!s.hidden, topics: { create: s.topics.map((t, k) => ({ title: t, sort: k })) } },
    });
  }
}

let tg = 5000;
export async function makeUser(opts: { pro?: boolean } = {}) {
  const until = opts.pro ? new Date(Date.now() + 30 * 86400_000) : null;
  const user = await prisma.user.create({ data: { telegramId: BigInt(++tg), firstName: 'Umid', premiumUntil: until, proUntil: until } });
  return { user, auth: { authorization: `Bearer ${signUserToken(user.id, user.telegramId)}` } };
}

export async function subjectId(exam: string, slug: string): Promise<string> {
  return (await prisma.subject.findUniqueOrThrow({ where: { examCode_slug: { examCode: exam, slug } } })).id;
}

/** Bitta bo'limli test: `n` ta bitta javobli savol (to'g'ri javob — "a"). */
export async function makeTest(opts: { exam: string; subject: string; kind: 'diagnostic' | 'mock' | 'practice'; n?: number; pro?: boolean; minutes?: number; topicId?: string | null; scoreKey?: string; scoreTable?: { raw: number; scaled: number }[] }) {
  const sid = await subjectId(opts.exam, opts.subject);
  const topic = opts.topicId === undefined ? (await prisma.topic.findFirst({ where: { subjectId: sid }, orderBy: { sort: 'asc' } }))?.id ?? null : opts.topicId;
  return prisma.test.create({
    data: {
      subjectId: sid,
      kind: opts.kind,
      title: `${opts.kind} ${opts.subject}`,
      minutes: opts.minutes ?? 20,
      pro: opts.pro ?? false,
      status: 'published',
      topicId: opts.kind === 'practice' ? topic : null,
      sections: {
        create: [
          {
            title: '1-bo\'lim',
            scoreKey: opts.scoreKey ?? null,
            scoreTable: opts.scoreTable ?? [],
            questions: { create: Array.from({ length: opts.n ?? 3 }, (_, i) => ({ sort: i, type: 'single', prompt: `Savol ${i + 1}`, options: ['A', 'B', 'C'], correct: 'a', explanation: `Izoh ${i + 1}`, topicId: topic })) },
          },
        ],
      },
    },
    include: { sections: { include: { questions: true } } },
  });
}

export async function api(app: FastifyInstance, method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE', url: string, headers: Record<string, string>, payload?: unknown) {
  const r = await app.inject({ method, url, headers, payload: payload as never });
  return { status: r.statusCode, body: r.body ? (JSON.parse(r.body) as any) : null };
}
