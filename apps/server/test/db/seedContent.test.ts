import { beforeAll, describe, expect, it } from 'vitest';
import { prisma } from '../../src/db';
import { allSeedTests, seedContent } from '../../prisma/content';
import { loadTree, publishProblems } from '../../src/services/content';
import { resetDb } from './helpers';

describe("boshlang'ich kontent", () => {
  beforeAll(async () => {
    await resetDb();
    await seedContent(prisma, allSeedTests());
  }, 120_000);

  it('har bir nashr qilingan test admin «nashr qilish» tekshiruvidan o\'tadi', async () => {
    const tests = await prisma.test.findMany({ where: { status: 'published' }, select: { id: true, title: true } });
    expect(tests.length).toBeGreaterThan(40);
    for (const t of tests) expect({ title: t.title, problems: publishProblems((await loadTree(t.id))!) }).toEqual({ title: t.title, problems: [] });
  }, 120_000);

  it('SAT mock: Reading & Writing va Math bitta testda, 98 savol', async () => {
    const t = await prisma.test.findFirstOrThrow({ where: { title: 'SAT mock #1 (qisqa)' }, include: { sections: { orderBy: { sort: 'asc' }, include: { _count: { select: { questions: true } } } } } });
    expect(t.sections.map((s) => s.scoreKey)).toEqual(['rw', 'math']);
    expect(t.sections.reduce((n, s) => n + s._count.questions, 0)).toBe(98);
  });

  it("har bir fan uchun daraja testi, kamida bitta mock va mashqlar bor (Listening — audio kutadi)", async () => {
    for (const [exam, slug] of [['sat', 'math'], ['ielts', 'reading']] as const) {
      const kinds = (await prisma.test.findMany({ where: { status: 'published', subject: { examCode: exam, slug } }, select: { kind: true } })).map((x) => x.kind);
      expect({ exam, slug, diag: kinds.includes('diagnostic'), mock: kinds.includes('mock'), practice: kinds.includes('practice') }).toEqual({ exam, slug, diag: true, mock: true, practice: true });
    }
    expect(await prisma.test.count({ where: { subject: { slug: 'listening' }, status: 'draft' } })).toBeGreaterThan(0);
    // CEFR: daraja testi va mashqlar nashrda; mocklar audio va rasmlar yuklanguncha qoralama
    const cefr = await prisma.test.findMany({ where: { subject: { examCode: 'cefr' } }, select: { kind: true, status: true } });
    expect(cefr.some((t) => t.kind === 'diagnostic' && t.status === 'published')).toBe(true);
    expect(cefr.some((t) => t.kind === 'practice' && t.status === 'published')).toBe(true);
    expect(cefr.some((t) => t.kind === 'mock')).toBe(true);
  });

  it('qayta ishga tushirish dublikat yaratmaydi', async () => {
    const before = await prisma.test.count();
    const r = await seedContent(prisma, allSeedTests());
    expect(r.created).toBe(0);
    expect(await prisma.test.count()).toBe(before);
  }, 120_000);
});
