import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../../src/api/app';
import { prisma } from '../../src/db';
import { loadSettings } from '../../src/services/settings';
import { api, makeTest, makeUser, resetDb } from './helpers';

/** GET /tests: mavzular bo'yicha guruhlash uchun qo'shimcha maydonlar (topicId, topicTitle, level) — additiv. */

let app: FastifyInstance;
beforeAll(async () => {
  app = await buildApp();
});
afterAll(async () => {
  await app.close();
});
beforeEach(async () => {
  await resetDb();
  await loadSettings(true);
});

describe('GET /tests — mavzu va daraja', () => {
  it("mashq: mavzu nomi va daraja (sarlavhadan, bo'lmasa savollar o'rtachasidan); mock — null", async () => {
    const u = await makeUser();
    const easy = await makeTest({ exam: 'sat', subject: 'math', kind: 'practice' });
    await prisma.test.update({ where: { id: easy.id }, data: { title: "Mashq: Algebra · O'rta 1" } });
    const byAvg = await makeTest({ exam: 'sat', subject: 'math', kind: 'practice' });
    await prisma.question.updateMany({ where: { section: { testId: byAvg.id } }, data: { difficulty: 3 } });
    const mock = await makeTest({ exam: 'sat', subject: 'math', kind: 'mock' });
    const topic = await prisma.topic.findUniqueOrThrow({ where: { id: easy.topicId! } });

    const r = await api(app, 'GET', '/api/tests?exam=sat', u.auth);
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    const get = (id: string) => r.body.find((t: { id: string }) => t.id === id);
    expect(get(easy.id)).toMatchObject({ kind: 'practice', topicId: topic.id, topicTitle: topic.title, level: 2 });
    expect(get(byAvg.id)).toMatchObject({ topicTitle: topic.title, level: 3 });
    expect(get(mock.id)).toMatchObject({ kind: 'mock', topicId: null, topicTitle: null, level: null });
    // eski maydonlar o'zgarmagan
    expect(get(easy.id)).toMatchObject({ questionCount: 3, locked: false, best: null, lastAttemptId: null, inProgressAttemptId: null });
  });
});
