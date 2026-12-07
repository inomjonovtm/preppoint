import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { addDaysStr, tashkentToday } from '@marra/shared';
import { buildApp } from '../../src/api/app';
import { prisma } from '../../src/db';
import { redis } from '../../src/redis';
import { OPEN_ROUTES, userRouteTable } from '../../src/api/paywall';
import { api, makeTest, makeUser, resetDb, softPaywall } from './helpers';

let app: FastifyInstance;
beforeAll(async () => {
  app = await buildApp();
});
afterAll(async () => {
  await app.close();
});
beforeEach(async () => {
  await resetDb();
  await redis().flushall();
  const { loadSettings } = await import('../../src/services/settings');
  await loadSettings(true);
});

const today = () => tashkentToday();
const goalBody = { examCode: 'sat', target: 1400, examDate: addDaysStr(today(), 60), minutesPerDay: 40, studyDays: [1, 2, 3, 4, 5, 6], reminderAt: '19:00', baseline: { type: 'unknown' } };
const fill = (url: string) => url.replace(/^\/api/, '').replace(/:[A-Za-z]+/g, 'x');

describe('qattiq paywall — server darvozasi', () => {
  it("ochiq ro'yxatdan tashqari har bir foydalanuvchi yo'li tekin foydalanuvchiga 402 pro_required", async () => {
    const free = await makeUser();
    const closed = userRouteTable.filter((r) => !OPEN_ROUTES.has(`${r.method} ${r.url}`));
    expect(closed.length).toBeGreaterThan(15);
    for (const r of closed) {
      await redis().flushall();
      const res = await api(app, r.method as 'GET', `/api${fill(r.url)}`, free.auth, r.method === 'GET' ? undefined : {});
      expect({ route: `${r.method} ${r.url}`, status: res.status, code: res.body?.code ?? res.body?.error }).toEqual({ route: `${r.method} ${r.url}`, status: 402, code: 'pro_required' });
    }
  });

  it("ochiq yo'llar ro'yxatdagi har biri haqiqatan mavjud (eskirgan yozuv yo'q)", () => {
    const all = new Set(userRouteTable.map((r) => `${r.method} ${r.url}`));
    for (const k of OPEN_ROUTES) expect(all.has(k), k).toBe(true);
  });

  it("Pro foydalanuvchiga darvoza to'sqinlik qilmaydi", async () => {
    const pro = await makeUser({ pro: true });
    expect((await api(app, 'GET', '/api/vocab/summary', pro.auth)).status).toBe(200);
    expect((await api(app, 'GET', '/api/review/summary', pro.auth)).status).toBe(200);
  });

  it("paywall.hard o'chiq — eski xatti-harakat (lug'at tekin)", async () => {
    await softPaywall();
    const free = await makeUser();
    expect((await api(app, 'GET', '/api/vocab/summary', free.auth)).status).toBe(200);
  });

  it("qattiq rejimda tekin mashq — admin limit qo'ygan bo'lsa ham 402 pro_required; daraja testi ochiq", async () => {
    await prisma.setting.create({ data: { key: 'free.practicePerDay', value: 5 } });
    const { loadSettings } = await import('../../src/services/settings');
    await loadSettings(true);
    const free = await makeUser();
    const practice = await makeTest({ exam: 'sat', subject: 'math', kind: 'practice' });
    const diag = await makeTest({ exam: 'sat', subject: 'math', kind: 'diagnostic' });
    await api(app, 'POST', '/api/goals', free.auth, goalBody);
    const p = await api(app, 'POST', `/api/tests/${practice.id}/start`, free.auth, {});
    expect(p.status).toBe(402);
    expect(p.body.code ?? p.body.error).toBe('pro_required');
    expect((await api(app, 'POST', `/api/tests/${diag.id}/start`, free.auth, {})).status).toBe(200);
  });
});

describe("to'lov oynasi ma'lumoti", () => {
  it("daraja testidan keyin: kuchli mavzu va «eng ko'p ball» mavzulari, birinchi hafta hajmi — ball va foizlar yo'q", async () => {
    const free = await makeUser();
    const diag = await makeTest({ exam: 'sat', subject: 'math', kind: 'diagnostic', n: 4 });
    await makeTest({ exam: 'sat', subject: 'math', kind: 'practice' });
    // ikki mavzu: 1–2-savol birinchi mavzu, 3–4-savol ikkinchi mavzu
    const second = await prisma.topic.findFirstOrThrow({ where: { subject: { examCode: 'sat', slug: 'math' } }, orderBy: { sort: 'asc' }, skip: 1 });
    await prisma.question.updateMany({ where: { id: { in: diag.sections[0].questions.slice(2).map((q) => q.id) } }, data: { topicId: second.id } });
    const goalId = (await api(app, 'POST', '/api/goals', free.auth, goalBody)).body.goals[0].id;
    const a = (await api(app, 'POST', `/api/tests/${diag.id}/start`, free.auth, {})).body;
    const qs = diag.sections[0].questions;
    await api(app, 'PUT', `/api/attempts/${a.id}/answers`, free.auth, { answers: { [qs[0].id]: 'a', [qs[1].id]: 'a', [qs[2].id]: 'b' } });
    await api(app, 'POST', `/api/attempts/${a.id}/submit`, free.auth, {});

    const r = await api(app, 'GET', `/api/paywall/${goalId}`, free.auth);
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ examCode: 'sat', target: 1400, daysLeft: 60, diagnosticDone: true });
    expect(typeof r.body.teaser.strong).toBe('string');
    expect(r.body.teaser.gain.length).toBeGreaterThan(0);
    expect(r.body.firstWeek.count).toBeGreaterThan(0);
    expect(r.body.firstWeek.minutes).toBeGreaterThan(0);
    const raw = JSON.stringify(r.body);
    expect(raw).not.toMatch(/"(score|pct|accuracy|lastScore|predicted)"/);
  });

  it("boshqa foydalanuvchining maqsadi — 404", async () => {
    const a = await makeUser();
    const b = await makeUser();
    const goalId = (await api(app, 'POST', '/api/goals', a.auth, goalBody)).body.goals[0].id;
    expect((await api(app, 'GET', `/api/paywall/${goalId}`, b.auth)).status).toBe(404);
  });
});
